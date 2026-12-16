import test from "node:test";
import assert from "node:assert/strict";
import { CARD_DATA, ENERGY_CARD_TYPE } from "../js/cards.js";
import { GameEngine } from "../js/realtimeEngine.js";

function makeCreature(uid, overrides = {}) {
  return {
    uid,
    owner: "player",
    name: uid,
    type: "Criatura",
    attack: 2,
    defense: 2,
    currentDefense: 2,
    shield: 0,
    abilities: [],
    x: 300,
    y: 250,
    spawnX: 100,
    spawnY: 250,
    targetX: null,
    targetY: null,
    targetCreatureId: null,
    attackCooldown: 0,
    readyAt: 0,
    speed: 42,
    regenerationReady: false,
    ...overrides
  };
}

function advance(engine, milliseconds) {
  for (let elapsed = 0; elapsed < milliseconds; elapsed += 100) {
    engine.tick(Math.min(100, milliseconds - elapsed));
  }
}

test("inicia um duelo contínuo com cinco cartas e fontes de energia", () => {
  const engine = new GameEngine({ random: () => 0.5 });
  engine.startGame();

  const player = engine.getPlayer("player");
  assert.equal(player.hand.length, 5);
  assert.equal(player.sources.amazonia, 1);
  assert.equal(player.energy.amazonia, 1);
  assert.equal(player.hand.some((card) => card.type === ENERGY_CARD_TYPE && card.produces === "amazonia"), true);
  assert.equal(player.hand.some((card) => card.type === "Criatura" && card.group === "invertebrados"), true);
});

test("uma fonte permanente acumula energia do bioma e permite invocar uma criatura", () => {
  const engine = new GameEngine({ random: () => 0.5 });
  engine.startGame();
  const player = engine.getPlayer("player");
  const source = player.hand.find((card) => card.type === ENERGY_CARD_TYPE && card.produces === "amazonia");
  const creatureCard = player.hand.find((card) =>
    card.type === "Criatura"
    && card.group === "invertebrados"
    && card.cost.generic <= 1
    && card.cost.amazonia <= 1
  );

  assert.equal(engine.playCard(source.uid), true);
  assert.equal(player.sources.amazonia, 2);
  assert.equal(player.energy.amazonia, 2);
  assert.equal(engine.playCard(creatureCard.uid), true);
  assert.equal(player.creatures.length, 0);
  assert.ok(engine.state.pendingCast);
  advance(engine, 900);
  assert.equal(player.creatures.length, 1);
  assert.equal(player.energy.amazonia, 0);
  assert.equal(player.creatures[0].readyAt > engine.state.elapsed, true);
});

test("energia gasta volta gradualmente pelas fontes acumuladas", () => {
  const engine = new GameEngine({ random: () => 0.5 });
  engine.startGame();
  const player = engine.getPlayer("player");
  const source = player.hand.find((card) => card.type === ENERGY_CARD_TYPE && card.produces === "amazonia");
  engine.playCard(source.uid);
  player.energy.amazonia = 0;

  engine.updateEnergy(player, 10000);

  assert.equal(player.energy.amazonia, 2);
});

test("Manto da Floresta aplica escudo à criatura aliada escolhida", () => {
  const engine = new GameEngine({ random: () => 0.5 });
  engine.startGame();
  const player = engine.getPlayer("player");
  const template = CARD_DATA.find((card) => card.id === "manto-da-floresta");
  const spell = {
    ...template,
    uid: "player-curupira-test",
    cost: { ...template.cost },
    abilities: [...template.abilities]
  };
  const ally = makeCreature("ally-test", { name: "Aliada", defense: 3, currentDefense: 3 });
  player.hand.push(spell);
  player.creatures.push(ally);
  player.energy.amazonia = 2;

  assert.equal(engine.selectCard(spell.uid), true);
  assert.equal(engine.playCard(spell.uid, "player", ally.uid), true);
  advance(engine, 900);
  assert.equal(ally.shield, 2);
  assert.equal(player.energy.amazonia, 0);
});

test("Acessório se liga à aliada e Efeito imediato fere uma rival após a conjuração", () => {
  const engine = new GameEngine({ random: () => 0.5 });
  engine.startGame();
  const player = engine.getPlayer("player");
  const computer = engine.getPlayer("computer");
  const accessoryTemplate = CARD_DATA.find((card) => card.id === "cipo-de-travessia");
  const accessory = { ...accessoryTemplate, uid: "cipo-realtime-test", cost: { ...accessoryTemplate.cost } };
  const ally = makeCreature("equipped-ally", {
    owner: "player",
    readyAt: 100000,
    accessories: []
  });
  player.energy.amazonia = 1;
  player.creatures = [ally];
  player.hand.push(accessory);

  assert.equal(engine.selectCard(accessory.uid), true);
  assert.equal(engine.playCard(accessory.uid, "player", ally.uid), true);
  advance(engine, 850);
  assert.equal(ally.accessories.length, 1);
  assert.equal(engine.attackPower(ally), 3);

  const effectTemplate = CARD_DATA.find((card) => card.id === "rajada-de-poeira");
  const effect = { ...effectTemplate, uid: "poeira-realtime-test", cost: { ...effectTemplate.cost } };
  const enemy = makeCreature("effect-target", {
    owner: "computer",
    defense: 4,
    currentDefense: 4,
    readyAt: 100000
  });
  player.energy.amazonia = 1;
  player.energy.cerrado = 1;
  computer.creatures = [enemy];
  player.hand.push(effect);

  assert.equal(engine.playCard(effect.uid, "player", enemy.uid), true);
  advance(engine, 850);
  assert.equal(enemy.currentDefense, 2);
  assert.equal(player.discard.includes(effect), true);
});

test("Fenômeno temporário reduz movimento e depois sai do campo", () => {
  const engine = new GameEngine({ random: () => 0.5 });
  engine.startGame();
  const player = engine.getPlayer("player");
  const phenomenonTemplate = CARD_DATA.find((card) => card.id === "neblina-do-cerrado");
  const phenomenon = {
    ...phenomenonTemplate,
    uid: "neblina-realtime-test",
    cost: { ...phenomenonTemplate.cost }
  };
  const enemy = makeCreature("slowed-rival", {
    owner: "computer",
    x: 700,
    y: 250,
    readyAt: 100000
  });
  player.energy.amazonia = 1;
  player.energy.cerrado = 1;
  player.hand.push(phenomenon);

  assert.equal(engine.playCard(phenomenon.uid), true);
  assert.equal(engine.state.activePhenomena.length, 1);
  engine.moveToward(enemy, 1000, 250, 1000);
  assert.equal(enemy.x, 721);

  advance(engine, 8000);
  assert.equal(engine.state.activePhenomena.length, 0);
  assert.equal(player.discard.includes(phenomenon), true);
});

test("dano excedente não atinge o Equilíbrio sem atropelar", () => {
  const engine = new GameEngine({ random: () => 0.5 });
  engine.startGame();
  const player = engine.getPlayer("player");
  const computer = engine.getPlayer("computer");
  const attacker = makeCreature("attacker", {
    attack: 5,
    defense: 5,
    currentDefense: 5,
    x: 400
  });
  const blocker = makeCreature("blocker", {
    owner: "computer",
    attack: 1,
    defense: 4,
    currentDefense: 4,
    x: 430
  });
  attacker.targetCreatureId = blocker.uid;
  player.creatures = [attacker];
  computer.creatures = [blocker];
  engine.state.elapsed = 100;

  engine.tick(16);

  assert.equal(computer.equilibrium, 20);
  assert.equal(computer.creatures.length, 0);
  assert.equal(computer.graveyard.includes(blocker), true);
});

test("uma fonte entra em recarga e libera outra após o temporizador", () => {
  const engine = new GameEngine({ random: () => 0.5 });
  engine.startGame();
  const player = engine.getPlayer("player");
  const source = player.hand.find((card) => card.type === ENERGY_CARD_TYPE && card.produces === "amazonia");

  assert.equal(engine.playCard(source.uid), true);
  player.drawIn = 100000;
  const nextSource = { ...source, uid: "next-source" };
  player.hand.push(nextSource);
  assert.equal(engine.canPlayCard(nextSource.uid), false);

  advance(engine, 4000);

  assert.equal(engine.canPlayCard(nextSource.uid), true);
});

test("jogar uma carta agenda uma compra automática após breve intervalo", () => {
  const engine = new GameEngine({ random: () => 0.5 });
  engine.startGame();
  const player = engine.getPlayer("player");
  const source = player.hand.find((card) => card.type === ENERGY_CARD_TYPE && card.produces === "amazonia");

  assert.equal(engine.playCard(source.uid), true);
  assert.equal(player.hand.length, 4);
  advance(engine, 900);

  assert.equal(player.hand.length, 5);
  assert.equal(player.pendingDrawCard, null);
});

test("a compra com a mão cheia exige descarte antes de receber a carta", () => {
  const engine = new GameEngine({ random: () => 0.5 });
  engine.startGame();
  const player = engine.getPlayer("player");
  const discarded = player.hand[0];
  player.drawIn = 1;

  engine.tick(100);

  assert.ok(player.pendingDrawCard);
  assert.equal(player.hand.length, 5);
  assert.equal(engine.discardForDraw(discarded.uid), true);
  assert.equal(player.hand.length, 5);
  assert.equal(player.graveyard.includes(discarded), true);
});

test("criaturas marcham sozinhas e recuam após atingir o refúgio", () => {
  const engine = new GameEngine({ random: () => 0.5 });
  engine.startGame();
  const player = engine.getPlayer("player");
  const computer = engine.getPlayer("computer");
  const creature = makeCreature("marcher", { x: 100, spawnX: 100 });
  player.creatures = [creature];

  engine.updateCreature(creature, player, computer, 1000);
  assert.equal(creature.x, 142);

  creature.x = 1065;
  creature.y = 250;
  engine.updateCreature(creature, player, computer, 16);
  assert.equal(computer.equilibrium, 18);
  assert.equal(creature.x, 100);
  assert.ok(creature.readyAt > engine.state.elapsed);
});

test("o combate entre criaturas aplica dano simultaneamente", () => {
  const engine = new GameEngine({ random: () => 0.5 });
  engine.startGame();
  const player = engine.getPlayer("player");
  const computer = engine.getPlayer("computer");
  const attacker = makeCreature("attacker", { attack: 2, defense: 2, currentDefense: 2 });
  const defender = makeCreature("defender", {
    owner: "computer",
    attack: 2,
    defense: 2,
    currentDefense: 2
  });
  player.creatures = [attacker];
  computer.creatures = [defender];

  engine.resolveClash(attacker, defender, player, computer);

  assert.equal(player.creatures.length, 0);
  assert.equal(computer.creatures.length, 0);
  assert.equal(player.graveyard.includes(attacker), true);
  assert.equal(computer.graveyard.includes(defender), true);
});

test("Bote primeiro evita o contra-ataque quando elimina o rival", () => {
  const engine = new GameEngine({ random: () => 0.5 });
  engine.startGame();
  const player = engine.getPlayer("player");
  const computer = engine.getPlayer("computer");
  const attacker = makeCreature("first-striker", {
    attack: 2,
    defense: 4,
    currentDefense: 4,
    abilities: [{ kind: "firstStrike" }]
  });
  const defender = makeCreature("defender", {
    owner: "computer",
    attack: 5,
    defense: 2,
    currentDefense: 2
  });
  player.creatures = [attacker];
  computer.creatures = [defender];

  engine.resolveClash(attacker, defender, player, computer);

  assert.equal(computer.creatures.length, 0);
  assert.equal(attacker.currentDefense, 4);
  assert.equal(player.creatures.includes(attacker), true);
});

test("atropelar transfere apenas o dano excedente após destruir o bloqueador", () => {
  const engine = new GameEngine({ random: () => 0.5 });
  engine.startGame();
  const player = engine.getPlayer("player");
  const computer = engine.getPlayer("computer");
  const attacker = makeCreature("trampler", {
    attack: 5,
    abilities: [{ kind: "trample" }]
  });
  const blocker = makeCreature("small-blocker", {
    owner: "computer",
    defense: 2,
    currentDefense: 2
  });
  player.creatures = [attacker];
  computer.creatures = [blocker];

  engine.damageCreature(attacker, blocker, computer);

  assert.equal(computer.equilibrium, 17);
  assert.equal(computer.creatures.length, 0);
});

test("regeneração ativada salva a criatura e a devolve ao invocador", () => {
  const engine = new GameEngine({ random: () => 0.5 });
  engine.startGame();
  const player = engine.getPlayer("player");
  const computer = engine.getPlayer("computer");
  const defender = makeCreature("regenerator", {
    defense: 3,
    currentDefense: 3,
    abilities: [{ kind: "regeneration" }]
  });
  const attacker = makeCreature("attacker", { owner: "computer", attack: 3 });
  player.creatures = [defender];
  computer.creatures = [attacker];

  assert.equal(engine.activateRegeneration(defender.uid), true);
  engine.damageCreature(attacker, defender, player);

  assert.equal(player.creatures.includes(defender), true);
  assert.equal(defender.currentDefense, 3);
  assert.equal(defender.x, defender.spawnX);
  assert.equal(player.graveyard.includes(defender), false);
});

test("voadores só podem ser interceptados por voadores ou criaturas com alcance", () => {
  const engine = new GameEngine({ random: () => 0.5 });
  engine.startGame();
  const ground = makeCreature("ground");
  const flying = makeCreature("flying", {
    owner: "computer",
    abilities: [{ kind: "flying" }]
  });
  engine.getPlayer("computer").creatures = [flying];

  assert.equal(engine.acquireTarget(ground, engine.getPlayer("computer")), null);
  assert.equal(engine.acquireTarget(
    makeCreature("reach", { abilities: [{ kind: "reach" }] }),
    engine.getPlayer("computer")
  ), flying);
});

test("criatura voadora pode adquirir alvo terrestre, mas alvo terrestre não adquire voador", () => {
  const engine = new GameEngine({ random: () => 0.5 });
  engine.startGame();
  const perereca = makeCreature("perereca-sapo-da-mao", {
    abilities: [{ kind: "flying" }]
  });
  const ground = makeCreature("ground");

  assert.equal(engine.acquireTarget(perereca, {
    creatures: [ground]
  }).uid, ground.uid);

  assert.equal(engine.acquireTarget(
    makeCreature("ground-attacker"),
    { creatures: [perereca] }
  ), null);

  assert.equal(engine.acquireTarget(
    makeCreature("reach", { abilities: [{ kind: "reach" }] }),
    { creatures: [perereca] }
  ).uid, perereca.uid);
});

test("Muralha recebe ordem de movimento, mas não marcha sozinha ao invocador", () => {
  const engine = new GameEngine({ random: () => 0.5 });
  engine.startGame();
  const player = engine.getPlayer("player");
  const wall = makeCreature("wall", { type: "Muralha", abilities: [{ kind: "wall" }] });
  player.creatures = [wall];

  engine.updateCreature(wall, player, engine.getPlayer("computer"), 1000);
  assert.equal(wall.x, 300);

  assert.equal(engine.commandCreature(wall.uid, 600, 250), true);
  engine.updateCreature(wall, player, engine.getPlayer("computer"), 1000);
  assert.equal(wall.x, 342);

  // Na base rival, sem Despertar da Muralha, não causa dano.
  wall.targetX = null;
  wall.targetY = null;
  wall.x = 1065;
  engine.updateCreature(wall, player, engine.getPlayer("computer"), 1000);
  assert.equal(engine.getPlayer("computer").equilibrium, 20);
});

test("não conseguir comprar do baralho encerra a partida com derrota", () => {
  const engine = new GameEngine({ random: () => 0.5 });
  engine.startGame();
  const player = engine.getPlayer("player");
  player.deck = [];
  player.drawIn = 1;

  engine.tick(100);

  assert.equal(player.lostByDeck, true);
  assert.equal(engine.state.ended, true);
  assert.match(engine.state.message, /venceu/);
});

test("pausar congela movimento, energia e reposição de cartas", () => {
  const engine = new GameEngine({ random: () => 0.5 });
  engine.startGame();
  const player = engine.getPlayer("player");
  const startHandSize = player.hand.length;
  const startEnergy = player.energy.amazonia;
  engine.togglePause();

  engine.tick(10000);

  assert.equal(player.hand.length, startHandSize);
  assert.equal(player.energy.amazonia, startEnergy);
  assert.equal(engine.state.elapsed, 0);
});

function makeTemplate(id, uid) {
  const template = CARD_DATA.find((card) => card.id === id);
  assert.ok(template, id);
  return {
    ...template, uid, cost: { ...template.cost },
    abilities: template.abilities.map((ability) => ({ ...ability }))
  };
}

test("Sai correndo entra pronto, Veneno certeiro mata e Cura da mata recupera", () => {
  const engine = new GameEngine({ random: () => 0.5 });
  engine.startGame();
  const player = engine.getPlayer("player");
  const computer = engine.getPlayer("computer");

  const beetleCard = makeTemplate("besouro-bombardeiro", "rt-haste");
  player.hand.push(beetleCard);
  player.energy.cerrado = 2;
  assert.equal(engine.playCard(beetleCard.uid), true);
  advance(engine, 850);
  const beetle = player.creatures.find((creature) => creature.id === "besouro-bombardeiro");
  assert.ok(beetle);
  assert.equal(beetle.readyAt <= engine.state.elapsed, true);

  player.equilibrium = 10;
  const frog = makeCreature("rt-frog", {
    attack: 1, defense: 2, currentDefense: 2, abilities: [{ kind: "deathtouch" }]
  });
  const big = makeCreature("rt-big", {
    owner: "computer", attack: 0, defense: 9, currentDefense: 9
  });
  player.creatures = [frog];
  computer.creatures = [big];
  engine.damageCreature(frog, big, computer);
  assert.equal(computer.creatures.length, 0);

  const ipe = makeCreature("rt-ipe", {
    attack: 1, defense: 4, currentDefense: 4, abilities: [{ kind: "lifelink" }]
  });
  const rival = makeCreature("rt-rival", {
    owner: "computer", attack: 0, defense: 9, currentDefense: 9
  });
  player.creatures = [ipe];
  computer.creatures = [rival];
  engine.damageCreature(ipe, rival, computer);
  assert.equal(player.equilibrium, 11);
});

test("Medo do bicho não é interceptada por um só e Camuflagem bloqueia alvo rival", () => {
  const engine = new GameEngine({ random: () => 0.5 });
  engine.startGame();
  const player = engine.getPlayer("player");
  const computer = engine.getPlayer("computer");
  const jacare = makeCreature("rt-menace", {
    owner: "computer", x: 500, abilities: [{ kind: "menace" }]
  });
  const blocker = makeCreature("rt-blocker", { x: 470 });
  player.creatures = [blocker];
  computer.creatures = [jacare];
  assert.equal(engine.acquireTarget(jacare, player), null);
  player.creatures.push(makeCreature("rt-support", { x: 470, y: 165 }));
  assert.equal(engine.acquireTarget(jacare, player).uid, blocker.uid);

  const stick = makeTemplate("bicho-pau", "rt-hexproof-card");
  const stickCreature = {
    ...stick, uid: "rt-stick", owner: "computer", currentDefense: 3,
    shield: 0, accessories: [], x: 700, y: 250, readyAt: 100000
  };
  computer.creatures = [stickCreature];
  const spell = makeTemplate("rajada-de-poeira", "rt-spell");
  player.hand.push(spell);
  player.energy.cerrado = 2;
  assert.equal(engine.canPlayCard(spell.uid), false);
  assert.equal(engine.playCard(spell.uid, "player", stickCreature.uid), false);
});

test("Maré, Canto, Chuva, Raízes e Despertar funcionam em tempo real", () => {
  const engine = new GameEngine({ random: () => 0.5 });
  engine.startGame();
  const player = engine.getPlayer("player");
  const computer = engine.getPlayer("computer");

  const rival = makeCreature("rt-bounce", { owner: "computer", x: 700 });
  computer.creatures = [rival];
  computer.hand = [];
  const tide = makeTemplate("mare-do-rio-paraguai", "rt-tide");
  player.hand.push(tide);
  player.energy.pantanal = 2;
  assert.equal(engine.playCard(tide.uid, "player", rival.uid), true);
  advance(engine, 850);
  assert.equal(computer.creatures.length, 0);
  assert.equal(computer.hand.includes(rival), true);

  const singer = makeCreature("rt-stun", { owner: "computer", x: 700 });
  computer.creatures = [singer];
  const song = makeTemplate("canto-da-cigarra", "rt-song");
  player.hand.push(song);
  player.energy.cerrado = 2;
  assert.equal(engine.playCard(song.uid, "player", singer.uid), true);
  advance(engine, 850);
  assert.ok(singer.stunnedUntil > engine.state.elapsed);
  const singerX = singer.x;
  engine.updateCreature(singer, computer, player, 1000);
  assert.equal(singer.x, singerX);

  player.hand = player.hand.slice(0, 2);
  player.pendingDrawCard = null;
  engine.state.pendingCast = null;
  const rain = makeTemplate("chuva-de-sementes", "rt-rain");
  player.hand.push(rain);
  player.energy["mata-atlantica"] = 3;
  const handBefore = player.hand.length;
  assert.equal(engine.playCard(rain.uid), true);
  assert.equal(player.hand.length, handBefore + 1);

  const roots = makeTemplate("raizes-que-escutam", "rt-roots");
  player.hand.push(roots);
  player.energy.amazonia = 1;
  assert.equal(engine.playCard(roots.uid), true);
  assert.equal(engine.state.lastScry.length, 3);

  const wall = makeCreature("rt-wall", {
    type: "Muralha", attack: 1, abilities: [{ kind: "wall" }], x: 1065
  });
  player.creatures = [wall];
  const awaken = makeTemplate("despertar-da-muralha", "rt-awaken");
  player.hand.push(awaken);
  player.energy.amazonia = 1;
  assert.equal(engine.playCard(awaken.uid, "player", wall.uid), true);
  advance(engine, 850);
  assert.equal(wall.awakenedWall, true);
  engine.updateCreature(wall, player, computer, 16);
  assert.equal(computer.equilibrium, 19);
});
