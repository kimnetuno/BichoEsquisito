import test from "node:test";
import assert from "node:assert/strict";
import {
  CARD_DATA,
  BIOME_COLOR_THEMES,
  ENERGY_CARD_TYPE,
  ENERGY_KEYS,
  GENERIC_COST_KEY,
  MIN_DECK_SIZE,
  STARTER_DECK,
  INVOKERS,
  FOLKLORE_GUIDES,
  TAXONOMIC_GROUPS,
  filterCardCatalog,
  normalizeCard,
  validateCardCatalog
} from "../js/cards.js";
import { WorldMap } from "../js/worldMap.js";

globalThis.window = {
  setTimeout: () => 1,
  clearTimeout: () => {}
};

const { GameEngine } = await import("../js/gameEngine.js");

function makeEnergyPool(overrides = {}) {
  return {
    ...Object.fromEntries(ENERGY_KEYS.map((key) => [key, 0])),
    ...overrides
  };
}

function makeCost(overrides = {}) {
  return { ...makeEnergyPool(), generic: 0, ...overrides };
}

function makeCard(uid, overrides = {}) {
  return {
    uid,
    name: uid,
    group: "invertebrados",
    type: "Criatura",
    attack: 2,
    defense: 2,
    currentDefense: 2,
    shield: 0,
    accessories: [],
    abilities: [],
    canAttack: true,
    tapped: false,
    regenerationReady: false,
    summoningSicknessIn: 0,
    holdPosition: false,
    engagedWithUid: null,
    cost: makeCost({ amazonia: 1 }),
    ...overrides
  };
}

function makeTemplateCard(id, uid) {
  const template = CARD_DATA.find((card) => card.id === id);
  assert.ok(template, `Carta ${id} precisa existir no catálogo.`);
  return {
    ...template,
    uid,
    cost: { ...template.cost },
    abilities: [...template.abilities],
    accessories: [],
    currentDefense: template.defense,
    shield: 0
  };
}

function makePlayer(id, name) {
  return {
    id,
    name,
    equilibrium: 20,
    deck: [],
    hand: [],
    creatures: [],
    energySources: [],
    graveyard: [],
    sources: makeEnergyPool(),
    energy: makeEnergyPool(),
    energySourcePlayedThisTurn: false,
    lostByDeck: false
  };
}

function advance(engine, milliseconds) {
  for (let elapsed = 0; elapsed < milliseconds; elapsed += 50) {
    engine.tick(Math.min(50, milliseconds - elapsed));
  }
}

function runScheduledAction(engine, delay) {
  const action = [...engine.timers].find((scheduled) => scheduled.remaining === delay);
  assert.ok(action, `Ação agendada de ${delay} ms precisa existir.`);
  globalThis.clearTimeout(action.timer);
  engine.timers.delete(action);
  action.timer = null;
  action.callback();
}

test("o baralho inicial tem pelo menos 41 cartas e recomenda 17 fontes de Energia", () => {
  const sourceCount = STARTER_DECK.filter((id) =>
    CARD_DATA.find((card) => card.id === id)?.type === ENERGY_CARD_TYPE
  ).length;

  assert.ok(STARTER_DECK.length >= MIN_DECK_SIZE);
  assert.equal(STARTER_DECK.length, 41);
  assert.equal(sourceCount, 17);
});

test("o catálogo tem 200 cartas únicas identificadas pelos biomas, sem afinidade separada", () => {
  assert.equal(CARD_DATA.length, 200);
  assert.equal(new Set(CARD_DATA.map((card) => card.id)).size, 200);
  assert.ok(CARD_DATA.every((card) => !("affinity" in card)));
  assert.deepEqual(
    Object.fromEntries(Object.entries(BIOME_COLOR_THEMES).map(([biome, theme]) => [biome, theme.label])),
    {
      amazonia: "Verde profundo",
      "mata-atlantica": "Verde névoa",
      caatinga: "Ocre de barro",
      cerrado: "Vermelho-terra",
      pantanal: "Azul de água",
      pampa: "Dourado de campo"
    }
  );
  assert.equal(STARTER_DECK.length, 41);
});

test("filtros da coleção combinam tipo, bioma e busca sem acentos", () => {
  const amazonianCreatures = filterCardCatalog(CARD_DATA, {
    type: "Criatura",
    biome: "amazonia"
  });
  const muriquis = filterCardCatalog(CARD_DATA, { query: "muriqui" });
  const accentInsensitive = filterCardCatalog(CARD_DATA, { query: "mata atlantica" });
  const noMatches = filterCardCatalog(CARD_DATA, { query: "carta-inexistente" });

  assert.ok(amazonianCreatures.length > 0);
  assert.ok(amazonianCreatures.every((card) =>
    card.type === "Criatura" && card.biomes.includes("amazonia")
  ));
  assert.deepEqual(new Set(muriquis.map((card) => card.id)), new Set(["muriqui-do-norte", "muriqui-do-sul"]));
  assert.ok(accentInsensitive.some((card) => card.id === "muriqui-do-sul"));
  assert.equal(noMatches.length, 0);
});

test("cartas associam biomas válidos e custos apenas a energias cadastradas", () => {
  const validCostKeys = new Set([...ENERGY_KEYS, GENERIC_COST_KEY]);

  assert.deepEqual(ENERGY_KEYS, [
    "amazonia",
    "mata-atlantica",
    "caatinga",
    "cerrado",
    "pantanal",
    "pampa"
  ]);
  CARD_DATA.forEach((card) => {
    assert.ok(Array.isArray(card.biomes), `${card.name} precisa listar seus biomas.`);
    card.biomes.forEach((biome) => assert.ok(ENERGY_KEYS.includes(biome), `${card.name}: bioma ${biome} inválido.`));
    Object.keys(card.cost).forEach((key) => assert.ok(validCostKeys.has(key), `${card.name}: custo ${key} inválido.`));
    ENERGY_KEYS.forEach((biome) => {
      if (card.cost[biome] > 0) {
        assert.ok(card.biomes.includes(biome), `${card.name}: exige energia fora de seus biomas.`);
      }
    });
    if (card.type === ENERGY_CARD_TYPE) {
      assert.ok(ENERGY_KEYS.includes(card.produces), `${card.name}: bioma de energia inválido.`);
      assert.ok(card.biomes.includes(card.produces), `${card.name}: fonte fora de seu bioma.`);
    }
  });

  [
    "ema",
    "lobo-guara",
    "cipo-de-travessia",
    "rajada-de-poeira",
    "neblina-do-cerrado",
    "vereda-do-cerrado"
  ].forEach((id) => assert.ok(STARTER_DECK.includes(id), `${id} precisa estar no baralho piloto.`));
});

test("a partida começa com cinco cartas, sem Energia e sem descarte forçado", () => {
  const engine = new GameEngine();

  engine.startGame();

  const player = engine.state.players.player;
  const computer = engine.state.players.computer;
  assert.equal(player.hand.length, 5);
  assert.equal(engine.state.players.computer.hand.length, 5);
  assert.equal(player.hand.some((card) => card.type === "Criatura"), true);
  assert.equal(player.hand.some((card) => card.type === ENERGY_CARD_TYPE), true);
  assert.deepEqual(player.sources, makeEnergyPool());
  assert.deepEqual(player.energy, makeEnergyPool());
  assert.deepEqual(computer.sources, makeEnergyPool());
  assert.deepEqual(computer.energy, makeEnergyPool());
  assert.equal(player.energySources.length, 0);
  assert.equal(computer.energySources.length, 0);
  assert.equal(engine.state.phase, "draw");
  assert.equal(engine.state.pendingDrawCard, null);

  engine.generateTurnEnergy("player");
  engine.beginMainPhase("player");
  assert.equal(engine.state.phase, "main");
  assert.equal(player.hand.length, 5);
  engine.cancelScheduledActions();
});

test("mãos iniciais sempre incluem uma fonte e uma criatura compatível", () => {
  for (let iteration = 0; iteration < 25; iteration += 1) {
    const engine = new GameEngine();
    engine.startGame();
    const hand = engine.getPlayer("player").hand;
    const hasPlayablePair = hand.some((energyCard) =>
      energyCard.type === ENERGY_CARD_TYPE
      && hand.some((creature) =>
        creature.type === "Criatura"
        && creature.biomes.includes(energyCard.produces)
        && creature.cost.generic <= 1
        && creature.cost[energyCard.produces] <= 1
      )
    );

    assert.equal(hasPlayablePair, true);
    engine.cancelScheduledActions();
  }
});

test("custos genéricos aceitam qualquer energia sem substituir o custo específico", () => {
  const engine = new GameEngine();
  engine.startGame();
  engine.state.phase = "main";
  engine.state.activeSide = "player";
  const player = engine.getPlayer("player");
  player.energy = makeEnergyPool({ amazonia: 2, cerrado: 1 });
  const creature = makeCard("generic-cost-creature", {
    group: "aves-mamiferos",
    cost: makeCost({ generic: 2, amazonia: 1 })
  });
  player.hand = [creature];

  assert.equal(engine.canPlayCard(creature.uid), true);
  assert.equal(engine.playCardForSide("player", creature), true);
  assert.deepEqual(player.energy, makeEnergyPool());

  const lockedCreature = makeCard("specific-cost-creature", {
    cost: makeCost({ amazonia: 1 })
  });
  player.energy = makeEnergyPool({ cerrado: 3 });
  player.hand = [lockedCreature];

  assert.equal(engine.canPlayCard(lockedCreature.uid), false);
  engine.cancelScheduledActions();
});

test("Energia gasta ao invocar só volta no próximo turno do jogador", () => {
  const engine = new GameEngine();
  engine.startGame();
  const player = engine.getPlayer("player");
  const creature = makeCard("first-creature", {
    cost: makeCost({ amazonia: 1 })
  });
  const secondCreature = makeCard("second-creature", {
    cost: makeCost({ amazonia: 1 })
  });
  player.sources = makeEnergyPool({ amazonia: 1 });
  player.energy = makeEnergyPool({ amazonia: 1 });
  player.hand = [creature, secondCreature];
  engine.state.phase = "main";

  assert.equal(engine.playCardForSide("player", creature), true);
  assert.equal(player.energy.amazonia, 0);
  assert.equal(engine.canPlayCard(secondCreature.uid), false);

  engine.cancelScheduledActions();
  advance(engine, 11000);
  assert.equal(player.energy.amazonia, 0);

  engine.startTurn("computer", false);
  assert.equal(player.energy.amazonia, 0);
  engine.startTurn("player", false);
  engine.state.phase = "main";
  assert.equal(player.energy.amazonia, 1);
  assert.equal(engine.canPlayCard(secondCreature.uid), true);
  engine.cancelScheduledActions();
});

test("a fonte do Cerrado acrescenta energia do bioma correto", () => {
  const engine = new GameEngine();
  engine.startGame();
  engine.state.phase = "main";
  const player = engine.getPlayer("player");
  const source = makeTemplateCard("vereda-do-cerrado", "cerrado-source-test");
  player.hand = [source];

  assert.equal(engine.playCard(source.uid), true);
  assert.equal(player.sources.cerrado, 1);
  assert.equal(player.energy.cerrado, 1);
  engine.cancelScheduledActions();
});

test("o acessório vegetal permanece ligado e aumenta o ataque da criatura", () => {
  const engine = new GameEngine();
  engine.startGame();
  engine.state.phase = "main";
  const player = engine.getPlayer("player");
  const computer = engine.getPlayer("computer");
  const accessory = makeTemplateCard("cipo-de-travessia", "cipo-test");
  const ally = makeCard("equipped-ally", {
    owner: "player",
    x: 1065,
    y: 250,
    combatTargetUid: null,
    combatTargetX: null,
    combatTargetY: null,
    tapped: false
  });
  player.energy = makeEnergyPool({ amazonia: 1 });
  player.hand = [accessory];
  player.creatures = [ally];

  assert.equal(engine.playCard(accessory.uid), true);
  assert.equal(engine.resolveTargetedCard(ally.uid), true);
  assert.equal(ally.accessories.length, 1);
  engine.resolveBaseArrivals();

  assert.equal(computer.equilibrium, 17);
  engine.cancelScheduledActions();
});

test("o efeito imediato causa dano e envia criatura derrotada e acessório ao cemitério", () => {
  const engine = new GameEngine();
  engine.startGame();
  engine.state.phase = "main";
  const player = engine.getPlayer("player");
  const computer = engine.getPlayer("computer");
  const effect = makeTemplateCard("rajada-de-poeira", "dust-effect-test");
  const accessory = makeTemplateCard("cipo-de-travessia", "enemy-cipo-test");
  accessory.owner = "computer";
  const enemy = makeCard("enemy-to-defeat", {
    owner: "computer",
    defense: 2,
    currentDefense: 2,
    accessories: [accessory]
  });
  player.energy = makeEnergyPool({ amazonia: 1, cerrado: 1 });
  player.hand = [effect];
  computer.creatures = [enemy];

  assert.equal(engine.playCard(effect.uid), true);
  assert.equal(engine.resolveTargetedCard(enemy.uid), true);

  assert.equal(computer.creatures.includes(enemy), false);
  assert.equal(computer.graveyard.includes(enemy), true);
  assert.equal(computer.graveyard.includes(accessory), true);
  assert.equal(player.graveyard.includes(effect), true);
  engine.cancelScheduledActions();
});

test("o efeito imediato respeita Regeneração preparada", () => {
  const engine = new GameEngine();
  engine.startGame();
  engine.state.phase = "main";
  const player = engine.getPlayer("player");
  const computer = engine.getPlayer("computer");
  const effect = makeTemplateCard("rajada-de-poeira", "dust-regeneration-test");
  const enemy = makeCard("regenerating-enemy", {
    owner: "computer",
    defense: 2,
    currentDefense: 2,
    regenerationReady: true
  });
  player.energy = makeEnergyPool({ amazonia: 1, cerrado: 1 });
  player.hand = [effect];
  computer.creatures = [enemy];

  assert.equal(engine.playCard(effect.uid), true);
  assert.equal(engine.resolveTargetedCard(enemy.uid), true);

  assert.equal(enemy.currentDefense, enemy.defense);
  assert.equal(enemy.regenerationReady, false);
  assert.equal(enemy.tapped, true);
  assert.equal(computer.creatures.includes(enemy), true);
  engine.cancelScheduledActions();
});

test("o Fenômeno desacelera rivais e vai ao cemitério quando expira", () => {
  const engine = new GameEngine();
  engine.startGame();
  engine.state.phase = "main";
  const player = engine.getPlayer("player");
  const phenomenon = makeTemplateCard("neblina-do-cerrado", "fog-test");
  const enemy = makeCard("slowed-enemy", {
    owner: "computer",
    x: 700,
    y: 250,
    combatTargetX: 1000,
    combatTargetY: 250,
    combatTargetUid: null,
    tapped: false
  });
  player.energy = makeEnergyPool({ amazonia: 1, cerrado: 1 });
  player.hand = [phenomenon];
  engine.getPlayer("computer").creatures = [enemy];

  assert.equal(engine.playCard(phenomenon.uid), true);
  assert.equal(engine.state.activePhenomena.length, 1);
  advance(engine, 1000);
  assert.equal(enemy.x, 725);
  advance(engine, 7000);

  assert.equal(engine.state.activePhenomena.length, 0);
  assert.equal(player.graveyard.includes(phenomenon), true);
  engine.cancelScheduledActions();
});

test("o jogador descarta uma carta para receber a compra sem passar de cinco", () => {
  const engine = new GameEngine();
  engine.startGame();
  const player = engine.getPlayer("player");
  engine.startTurn("computer", false);
  engine.startTurn("player");
  const discardedCard = player.hand[0];
  const drawnCard = engine.state.pendingDrawCard;

  assert.ok(drawnCard);
  assert.equal(engine.discardForDraw(discardedCard.uid), true);

  assert.equal(player.hand.length, 5);
  assert.equal(player.hand.includes(drawnCard), true);
  assert.equal(player.graveyard.includes(discardedCard), true);
  assert.equal(engine.state.pendingDrawCard, null);
  assert.equal(engine.state.phase, "draw");
  engine.cancelScheduledActions();
});

test("o computador descarta automaticamente ao comprar com a mão cheia", () => {
  const engine = new GameEngine();
  engine.startGame();
  const computer = engine.getPlayer("computer");

  engine.startTurn("computer");

  assert.equal(computer.hand.length, 5);
  assert.equal(computer.graveyard.length, 1);
  assert.match(engine.state.message, /descartou .* por limite de mão/);
  engine.cancelScheduledActions();
});

test("o jogador redireciona manualmente uma criatura sem virá-la", () => {
  const engine = new GameEngine();
  engine.startGame();
  const attacker = makeCard("attacker", { owner: "player", x: 160, y: 250 });
  const target = makeCard("target", { owner: "computer", x: 800, y: 250, tapped: true });
  engine.getPlayer("player").creatures = [attacker];
  engine.getPlayer("computer").creatures = [target];
  engine.state.phase = "attackers";
  engine.state.activeSide = "player";

  engine.toggleAttacker(attacker.uid);
  assert.equal(engine.state.selectedCreatureId, attacker.uid);
  assert.equal(engine.commandSelectedCreature(target.uid), true);
  engine.confirmAttackers();

  assert.equal(attacker.combatTargetUid, target.uid);
  assert.equal(Boolean(attacker.tapped), false);
  assert.equal(engine.state.phase, "second-main");
  engine.tick(50);
  assert.ok(attacker.x > 160);
  assert.equal(attacker.combatTargetUid, target.uid);
});

test("a criatura selecionada anda até o ponto clicado na velocidade ajustada", () => {
  const engine = new GameEngine();
  engine.startGame();
  const creature = makeCard("ordered-creature", {
    owner: "player",
    x: 160,
    y: 250,
    homeX: 160,
    homeY: 250
  });
  engine.getPlayer("player").creatures = [creature];

  assert.equal(engine.selectCreatureForOrder(creature.uid), true);
  assert.equal(engine.commandSelectedCreatureToPoint(260, 250), true);
  engine.tick(50);

  assert.equal(creature.x, 162.5);
  assert.equal(creature.y, 250);
  assert.equal(creature.tapped, false);

  for (let frame = 0; frame < 60 && creature.combatTargetX !== null; frame += 1) {
    engine.tick(50);
  }
  assert.ok(Math.abs(creature.x - 260) < 0.01);
  assert.equal(creature.combatTargetX, null);
  assert.equal(creature.holdPosition, true);

  engine.state.activeSide = "computer";
  engine.startTurn("player", false);
  engine.tick(50);
  assert.equal(creature.x, 260);
  assert.equal(creature.combatTargetX, null);
  assert.equal(engine.selectCreatureForOrder(creature.uid), true);
  engine.cancelScheduledActions();
});

test("uma criatura recém-invocada fica virada até o fim do enjoo de invocação", () => {
  const engine = new GameEngine();
  engine.startGame();
  const player = engine.getPlayer("player");
  const creature = makeCard("new-creature", {
    name: "Criatura nova",
    cost: makeCost({ amazonia: 1 })
  });
  player.energy.amazonia = 1;
  player.hand = [creature];

  assert.equal(engine.playCardForSide("player", creature), true);
  engine.tick(50);

  assert.equal(creature.tapped, true);
  assert.equal(creature.canAttack, false);
  assert.equal(creature.x, creature.homeX);

  advance(engine, 1550);

  assert.equal(creature.tapped, false);
  assert.equal(creature.canAttack, true);
  assert.ok(creature.x > creature.homeX);
});

test("formação distribui criaturas em faixas e reserva o centro para Muralhas", () => {
  const engine = new GameEngine();
  engine.startGame();
  engine.cancelScheduledActions();
  const player = engine.getPlayer("player");
  player.energy.amazonia = 3;
  const firstAttacker = makeCard("formation-attacker-one");
  const secondAttacker = makeCard("formation-attacker-two");
  const wall = makeCard("formation-wall", { type: "Muralha" });

  assert.equal(engine.playCardForSide("player", firstAttacker), true);
  assert.equal(engine.playCardForSide("player", secondAttacker), true);
  assert.deepEqual(
    [firstAttacker.homeY, secondAttacker.homeY],
    [165, 335]
  );
  assert.equal(engine.playCardForSide("player", wall), true);

  assert.equal(wall.homeY, 250);
  assert.equal(new Set(player.creatures.map((creature) => creature.homeY)).size, 3);
  engine.cancelScheduledActions();
});

test("criaturas invocadas após uma Muralha ocupam as faixas laterais", () => {
  const engine = new GameEngine();
  engine.startGame();
  engine.cancelScheduledActions();
  const player = engine.getPlayer("player");
  player.energy.amazonia = 3;
  const wall = makeCard("center-wall", { type: "Muralha" });
  const firstAttacker = makeCard("side-attacker-one");
  const secondAttacker = makeCard("side-attacker-two");

  assert.equal(engine.playCardForSide("player", wall), true);
  assert.equal(engine.playCardForSide("player", firstAttacker), true);
  assert.equal(engine.playCardForSide("player", secondAttacker), true);

  assert.deepEqual(
    player.creatures.map((creature) => creature.homeY),
    [250, 165, 335]
  );
  assert.equal(new Set(player.creatures.map((creature) => creature.homeY)).size, 3);
  engine.cancelScheduledActions();
});

test("pular o combate mantém a fase principal disponível até encerrar o turno", () => {
  const engine = new GameEngine();
  engine.startGame();
  const player = engine.getPlayer("player");
  const terrain = {
    uid: "post-combat-terrain",
    name: "Fonte de teste",
    type: ENERGY_CARD_TYPE,
    produces: "amazonia",
    cost: {}
  };
  engine.state.pendingDrawCard = null;
  engine.state.pendingDrawResumePhase = null;
  player.hand = [terrain];
  engine.state.phase = "attackers";

  engine.confirmAttackers();

  assert.equal(engine.state.phase, "second-main");
  assert.equal(engine.canPlayCard(terrain.uid), true);
  assert.equal(engine.playCard(terrain.uid), true);
  advance(engine, 900);
  assert.equal(engine.endPlayerTurn(), true);
  assert.equal(engine.state.phase, "end");
  engine.cancelScheduledActions();
});

test("o jogador pode atribuir um bloqueador a um atacante do computador", () => {
  const engine = new GameEngine();
  engine.startGame();
  const attacker = makeCard("computer-attacker", { canAttack: true });
  const blocker = makeCard("player-blocker");
  engine.getPlayer("computer").creatures = [attacker];
  engine.getPlayer("player").creatures = [blocker];
  engine.state.activeSide = "computer";
  engine.state.phase = "blockers";
  engine.state.attackers = [attacker.uid];
  engine.state.selectedAttackerId = attacker.uid;

  engine.assignBlocker(blocker.uid);

  assert.equal(engine.state.blocks[attacker.uid], blocker.uid);
  assert.equal(engine.state.phase, "blockers");
  assert.equal(blocker.combatTargetUid, attacker.uid);
  assert.equal(Boolean(blocker.tapped), false);
  engine.cancelScheduledActions();
});

test("turno do jogador avança sozinho após inatividade e reinicia o prazo após uma ordem", () => {
  const engine = new GameEngine();
  engine.startGame();
  engine.cancelScheduledActions();
  engine.state.phase = "energy";
  engine.state.activeSide = "player";
  engine.beginMainPhase("player");
  const originalTimeout = engine.playerTurnTimeout;
  const creature = makeCard("idle-timeout-creature", { owner: "player" });
  engine.getPlayer("player").creatures = [creature];

  assert.equal(engine.selectCreatureForOrder(creature.uid), true);
  assert.notEqual(engine.playerTurnTimeout, originalTimeout);

  runScheduledAction(engine, 90000);

  assert.equal(engine.state.phase, "end");
  assert.equal(engine.state.activeSide, "player");
  assert.equal(engine.playerTurnTimeout, null);
  engine.cancelScheduledActions();
});

test("a fase de bloqueio avança automaticamente sem botão de confirmação", () => {
  const engine = new GameEngine();
  engine.startGame();
  engine.cancelScheduledActions();
  const attacker = makeCard("timeout-attacker", { owner: "computer" });
  const blocker = makeCard("timeout-blocker", { owner: "player" });
  engine.getPlayer("computer").creatures = [attacker];
  engine.getPlayer("player").creatures = [blocker];
  engine.state.activeSide = "computer";
  engine.state.phase = "blockers";
  engine.state.attackers = [attacker.uid];
  engine.resetBlockResolutionTimeout();

  runScheduledAction(engine, 15000);

  assert.equal(engine.state.phase, "combat-resolution");
  assert.equal(engine.blockResolutionTimeout, null);
  engine.cancelScheduledActions();
});

test("o jogador pode jogar apenas uma fonte por turno, mesmo de outro bioma", () => {
  const engine = new GameEngine();
  engine.startGame();
  const player = engine.getPlayer("player");
  const amazonSource = {
    uid: "amazon-source-test",
    name: "Fonte Amazônica",
    type: ENERGY_CARD_TYPE,
    produces: "amazonia",
    cost: {}
  };
  const cerradoSource = {
    uid: "cerrado-source-test",
    name: "Fonte do Cerrado",
    type: ENERGY_CARD_TYPE,
    produces: "cerrado",
    cost: {}
  };
  player.hand = [amazonSource, cerradoSource];
  engine.state.phase = "main";

  assert.equal(engine.canPlayCard(amazonSource.uid), true);
  assert.equal(engine.canPlayCard(cerradoSource.uid), true);
  assert.equal(engine.playCard(amazonSource.uid), true);
  assert.equal(player.sources.amazonia, 1);
  assert.equal(player.energy.amazonia, 1);
  assert.equal(engine.canPlayCard(cerradoSource.uid), false);
  assert.equal(player.sources.cerrado, 0);
  assert.equal(player.energy.cerrado, 0);
  advance(engine, 4000);
  assert.equal(engine.canPlayCard(cerradoSource.uid), false);
  assert.equal(engine.playCardForSide("player", cerradoSource), false);
  engine.state.phase = "second-main";
  assert.equal(engine.canPlayCard(cerradoSource.uid), false);

  engine.startTurn("player", false);
  assert.equal(player.energySourcePlayedThisTurn, true);
  assert.equal(engine.canPlayCard(cerradoSource.uid), false);

  engine.startTurn("computer", false);
  engine.startTurn("player", false);
  engine.state.phase = "main";
  assert.equal(player.energySourcePlayedThisTurn, false);
  assert.equal(player.energy.amazonia, 1);
  assert.equal(engine.canPlayCard(cerradoSource.uid), true);
  assert.equal(engine.playCard(cerradoSource.uid), true);
  assert.equal(player.sources.cerrado, 1);
  assert.equal(player.energy.cerrado, 1);
  engine.state.phase = "attackers";
  assert.equal(engine.canPlayCard(cerradoSource.uid), false);
  engine.cancelScheduledActions();
});

test("jogar cartas não compra cartas; cada turno compra uma carta no início", () => {
  const engine = new GameEngine();
  engine.startGame();
  const player = engine.getPlayer("player");
  const terrain = {
    uid: "source-no-draw",
    name: "Fonte sem compra",
    type: ENERGY_CARD_TYPE,
    produces: "amazonia",
    cost: {}
  };
  const creature = makeCard("creature-no-draw", {
    cost: makeCost({ amazonia: 1 })
  });
  player.hand = [terrain, creature];
  const deckCount = player.deck.length;
  engine.state.phase = "main";

  assert.equal(engine.playCardForSide("player", terrain), true);
  assert.equal(player.sources.amazonia, 1);
  assert.equal(player.energy.amazonia, 1);
  assert.equal(player.hand.length, 1);
  assert.equal(engine.playCard(creature.uid), true);
  assert.equal(player.hand.length, 0);
  assert.equal(player.deck.length, deckCount);

  advance(engine, 4000);
  assert.equal(player.hand.length, 0);
  assert.equal(player.deck.length, deckCount);

  engine.startTurn("computer", false);
  engine.startTurn("player");
  assert.equal(player.hand.length, 1);
  assert.equal(player.deck.length, deckCount - 1);
  assert.equal(player.energy.amazonia, 1);
  engine.cancelScheduledActions();
});

test("esgotar o grimório ao comprar encerra a partida com derrota", () => {
  const engine = new GameEngine();
  engine.startGame();
  const player = engine.getPlayer("player");
  player.deck = [];

  engine.startTurn("computer", false);
  engine.startTurn("player");

  assert.equal(player.lostByDeck, true);
  assert.equal(engine.state.ended, true);
  assert.match(engine.state.message, /baralho acabou/);
});

test("regeneração ativada salva a criatura e a devolve ao invocador", () => {
  const engine = new GameEngine();
  engine.startGame();
  const defender = makeCard("regenerator", {
    owner: "player",
    attack: 1,
    defense: 3,
    currentDefense: 3,
    x: 420,
    y: 250,
    homeX: 160,
    homeY: 250,
    abilities: [{ kind: "regeneration" }]
  });
  const attacker = makeCard("lethal-attacker", {
    owner: "computer",
    attack: 3,
    defense: 1,
    currentDefense: 1,
    x: 460,
    y: 250
  });
  engine.getPlayer("player").creatures = [defender];
  engine.getPlayer("computer").creatures = [attacker];
  engine.state.clashes = [{ playerUid: defender.uid, computerUid: attacker.uid }];

  assert.equal(engine.selectCreatureForOrder(defender.uid), true);
  assert.equal(engine.activateRegeneration(defender.uid), true);
  engine.resolvePendingClashes();

  assert.equal(engine.getPlayer("player").creatures.includes(defender), true);
  assert.equal(defender.currentDefense, 3);
  assert.equal(defender.x, 160);
  assert.equal(defender.tapped, true);
  assert.equal(defender.regenerationReady, false);
  assert.equal(engine.getPlayer("computer").creatures.length, 0);
});

test("criaturas voadoras podem bloquear criaturas terrestres, mas não o contrário", () => {
  const engine = new GameEngine();
  engine.startGame();
  const perereca = makeCard("perereca-sapo-da-mao", {
    owner: "player",
    attack: 1,
    defense: 3,
    currentDefense: 3,
    abilities: [{ kind: "flying" }],
    x: 560,
    y: 250
  });
  const groundAttacker = makeCard("ground-attacker", {
    owner: "computer",
    attack: 2,
    defense: 2,
    currentDefense: 2,
    x: 520,
    y: 250
  });
  engine.getPlayer("player").creatures = [perereca];
  engine.getPlayer("computer").creatures = [groundAttacker];
  engine.state.blocks[groundAttacker.uid] = perereca.uid;

  engine.resolveMovementCollisions();

  assert.equal(engine.state.clashes.length, 1);
  assert.equal(perereca.engagedWithUid, groundAttacker.uid);
  assert.equal(groundAttacker.engagedWithUid, perereca.uid);

  const flyingAttacker = makeCard("flying-attacker", {
    owner: "computer",
    abilities: [{ kind: "flying" }]
  });
  const groundBlocker = makeCard("ground-blocker", {
    owner: "player"
  });
  engine.getPlayer("computer").creatures = [flyingAttacker];
  engine.getPlayer("player").creatures = [groundBlocker];
  engine.state.blocks = {};
  engine.state.selectedAttackerId = flyingAttacker.uid;
  engine.state.phase = "blockers";
  engine.state.activeSide = "computer";
  engine.state.attackers = [flyingAttacker.uid];

  engine.assignBlocker(groundBlocker.uid);
  assert.equal(engine.state.blocks[flyingAttacker.uid], undefined);
  assert.match(engine.state.message, /não pode bloquear uma criatura voadora sem Voar ou Alcance/);
});

test("Voar exige Voar ou Alcance para bloquear e Muralha se move sem atacar o invocador", () => {
  const engine = new GameEngine();
  engine.startGame();
  const flyingAttacker = makeCard("flying-attacker", {
    owner: "computer",
    abilities: [{ kind: "flying" }]
  });
  const groundBlocker = makeCard("ground-blocker");
  const reachBlocker = makeCard("reach-blocker", { abilities: [{ kind: "reach" }] });
  engine.getPlayer("computer").creatures = [flyingAttacker];
  engine.getPlayer("player").creatures = [groundBlocker, reachBlocker];
  engine.state.activeSide = "computer";
  engine.state.phase = "blockers";
  engine.state.attackers = [flyingAttacker.uid];
  engine.state.selectedAttackerId = flyingAttacker.uid;

  engine.assignBlocker(groundBlocker.uid);
  assert.equal(engine.state.blocks[flyingAttacker.uid], undefined);
  engine.assignBlocker(reachBlocker.uid);
  assert.equal(engine.state.blocks[flyingAttacker.uid], reachBlocker.uid);

  const groundAttacker = makeCard("ground-attacker", {
    owner: "player",
    attack: 4,
    defense: 4,
    currentDefense: 4
  });
  const flyingDefender = makeCard("flying-defender", {
    owner: "computer",
    attack: 2,
    defense: 5,
    currentDefense: 5,
    abilities: [{ kind: "flying" }]
  });
  engine.getPlayer("player").creatures = [groundAttacker];
  engine.getPlayer("computer").creatures = [flyingDefender];
  engine.state.clashes = [];
  engine.resolveMovementCollisions();
  assert.equal(engine.state.clashes.length, 0);
  engine.state.clashes = [{
    playerUid: groundAttacker.uid,
    computerUid: flyingDefender.uid
  }];
  engine.resolvePendingClashes();
  assert.equal(flyingDefender.currentDefense, 5);

  const wall = {
    uid: "wall",
    name: "Muralha de teste",
    type: "Muralha",
    attack: 0,
    defense: 7,
    currentDefense: 7,
    abilities: [{ kind: "wall" }],
    cost: makeCost()
  };
  const player = engine.getPlayer("player");
  player.hand = [wall];
  engine.state.activeSide = "player";
  engine.state.pendingDrawCard = null;
  engine.state.phase = "main";
  assert.equal(engine.playCard(wall.uid), true);
  advance(engine, 1700);
  assert.equal(player.creatures.includes(wall), true);
  assert.equal(wall.x, 250);
  assert.equal(wall.y, 250);
  assert.equal(wall.tapped, false);
  assert.equal(engine.selectCreatureForOrder(wall.uid), true);
  assert.equal(engine.commandSelectedCreatureToPoint(600, 250), true);
  assert.equal(wall.combatTargetX, 600);
  // Mesmo chegando à base rival, Muralha não despertada não causa dano.
  wall.tapped = false;
  wall.engagedWithUid = null;
  wall.combatTargetUid = null;
  wall.x = 1065;
  wall.y = 250;
  const computerEquilibrium = engine.getPlayer("computer").equilibrium;
  engine.resolveBaseArrivals();
  assert.equal(engine.getPlayer("computer").equilibrium, computerEquilibrium);
});

test("Barreira de Taquara bloqueia criatura inimiga no corredor central", () => {
  const engine = new GameEngine();
  engine.startGame();
  const player = engine.getPlayer("player");
  const computer = engine.getPlayer("computer");
  const wall = makeTemplateCard("barreira-de-taquara", "taquara-wall-path");
  player.hand = [wall];
  player.energy = makeEnergyPool({ amazonia: 1 });
  engine.state.phase = "main";

  assert.equal(engine.playCard(wall.uid), true);
  assert.equal(wall.x, 250);
  assert.equal(wall.y, 250);
  advance(engine, 1700);

  const attacker = makeCard("computer-path-attacker", {
    owner: "computer",
    x: 380,
    y: 250,
    homeX: 960,
    homeY: 250,
    tapped: false,
    canAttack: true,
    combatTargetX: 55,
    combatTargetY: 250
  });
  computer.creatures = [attacker];

  for (let frame = 0; frame < 60 && engine.state.clashes.length === 0; frame += 1) {
    engine.tick(50);
  }

  assert.equal(engine.state.clashes.length, 1);
  assert.equal(engine.state.clashes[0].playerUid, wall.uid);
  assert.equal(engine.state.clashes[0].computerUid, attacker.uid);
  engine.cancelScheduledActions();
});

test("pausar conserva a próxima ação da partida até ela ser retomada", () => {
  const engine = new GameEngine();
  engine.startGame();
  engine.discardForDraw(engine.getPlayer("player").hand[0].uid);

  engine.togglePause();
  assert.equal(engine.state.paused, true);
  assert.equal(engine.timers.size, 0);
  assert.equal(engine.pausedActions.length, 1);

  engine.togglePause();
  assert.equal(engine.state.paused, false);
  assert.equal(engine.timers.size, 1);
  assert.equal(engine.pausedActions.length, 0);
  engine.cancelScheduledActions();
});

test("dano excedente não reduz o Equilíbrio sem atropelar", () => {
  const engine = new GameEngine();
  const player = makePlayer("player", "Você");
  const computer = makePlayer("computer", "Computador");
  const attacker = makeCard("attacker", { attack: 5, defense: 5, currentDefense: 5 });
  const blocker = makeCard("blocker", { attack: 1, defense: 4, currentDefense: 4 });
  attacker.engagedWithUid = blocker.uid;
  blocker.engagedWithUid = attacker.uid;

  player.creatures = [attacker];
  computer.creatures = [blocker];
  engine.state = {
    players: { player, computer },
    activeSide: "player",
    phase: "combat-resolution",
    ended: false,
    message: "",
    history: [],
    attackers: [attacker.uid],
    blocks: { [attacker.uid]: blocker.uid },
    selectedAttackerId: null,
    selectedAttackers: [],
    pendingTargetCardId: null,
    activePhenomena: [],
    clashes: [{ playerUid: attacker.uid, computerUid: blocker.uid }]
  };

  engine.startTurn("computer", false);

  assert.equal(computer.equilibrium, 20);
  assert.equal(computer.creatures.length, 0);
  assert.equal(computer.graveyard.includes(blocker), true);
  assert.equal(player.equilibrium, 20);
  assert.equal(engine.state.phase, "draw");
});

test("ao atingir o refúgio inimigo, a criatura causa dano e volta virada para casa", () => {
  const engine = new GameEngine();
  engine.startGame();
  const attacker = makeCard("moving-attacker", {
    owner: "player",
    x: 1055,
    y: 250,
    homeX: 160,
    homeY: 250,
    canAttack: true,
    combatTargetX: null,
    combatTargetY: null,
    combatTargetUid: null
  });
  engine.getPlayer("player").creatures = [attacker];
  engine.state.activeSide = "player";
  engine.state.phase = "combat-resolution";

  engine.startCombatAnimation();
  engine.tick(50);

  assert.equal(engine.getPlayer("computer").equilibrium, 18);
  assert.equal(attacker.tapped, true);
  assert.equal(attacker.x, attacker.homeX);

  engine.state.activeSide = "computer";
  engine.startTurn("player", false);

  assert.equal(attacker.tapped, false);
  assert.equal(attacker.canAttack, true);
  assert.ok(attacker.combatTargetX > attacker.x);
  assert.equal(engine.selectCreatureForOrder(attacker.uid), true);
  engine.tick(50);
  assert.ok(attacker.x > attacker.homeX);
  engine.cancelScheduledActions();
});

test("criaturas que se encontram continuam lutando visíveis até a virada do turno", () => {
  const engine = new GameEngine();
  engine.startGame();
  const attacker = makeCard("moving-attacker", {
    owner: "player",
    x: 160,
    y: 180,
    canAttack: true,
    attack: 3,
    defense: 3,
    currentDefense: 3
  });
  const blocker = makeCard("moving-blocker", {
    owner: "computer",
    x: 960,
    y: 320,
    canAttack: false,
    attack: 1,
    defense: 4,
    currentDefense: 4
  });
  engine.getPlayer("player").creatures = [attacker];
  engine.getPlayer("computer").creatures = [blocker];
  engine.state.activeSide = "player";
  engine.state.phase = "combat-resolution";
  engine.state.attackers = [attacker.uid];
  engine.state.blocks = { [attacker.uid]: blocker.uid };

  engine.startCombatAnimation();
  engine.tick(100);

  assert.ok(attacker.x > 160);
  assert.ok(blocker.x < 960);
  assert.ok(engine.state.combatAnimation);

  for (let frame = 0; frame < 160 && engine.state.combatAnimation; frame += 1) {
    engine.tick(100);
  }
  assert.equal(engine.state.clashes.length, 1);
  assert.equal(engine.getPlayer("computer").creatures.length, 1);
  assert.equal(attacker.currentDefense, 3);
  assert.equal(blocker.currentDefense, 4);
  assert.equal(attacker.engagedWithUid, blocker.uid);
  assert.equal(blocker.engagedWithUid, attacker.uid);
  assert.equal(attacker.tapped, false);
  assert.equal(blocker.tapped, false);
  const clashPosition = { x: attacker.x, y: attacker.y };
  engine.tick(100);
  assert.deepEqual({ x: attacker.x, y: attacker.y }, clashPosition);

  engine.startTurn("computer", false);

  assert.equal(attacker.currentDefense, 2);
  assert.equal(blocker.currentDefense, 1);
  assert.equal(attacker.tapped, true);
  assert.equal(blocker.tapped, false);
});

test("Bote primeiro só resolve o dano quando o turno vira", () => {
  const engine = new GameEngine();
  engine.startGame();
  const attacker = makeCard("first-striker", {
    owner: "player",
    x: 480,
    y: 250,
    attack: 2,
    defense: 4,
    currentDefense: 4,
    abilities: [{ kind: "firstStrike" }]
  });
  const blocker = makeCard("blocker", {
    owner: "computer",
    x: 520,
    y: 250,
    attack: 5,
    defense: 2,
    currentDefense: 2
  });
  engine.getPlayer("player").creatures = [attacker];
  engine.getPlayer("computer").creatures = [blocker];

  engine.tick(50);

  assert.equal(engine.getPlayer("computer").creatures.length, 1);
  assert.equal(blocker.currentDefense, 2);
  assert.equal(attacker.engagedWithUid, blocker.uid);

  engine.startTurn("computer", false);

  assert.equal(engine.getPlayer("computer").creatures.length, 0);
  assert.equal(attacker.currentDefense, 4);
  assert.equal(attacker.tapped, true);
});

test("atropelar transfere excesso ao virar o turno após o confronto", () => {
  const engine = new GameEngine();
  engine.startGame();
  const attacker = makeCard("trampler", {
    owner: "player",
    x: 480,
    y: 250,
    attack: 5,
    defense: 5,
    currentDefense: 5,
    abilities: [{ kind: "trample" }]
  });
  const blocker = makeCard("small-blocker", {
    owner: "computer",
    x: 520,
    y: 250,
    attack: 1,
    defense: 2,
    currentDefense: 2
  });
  engine.getPlayer("player").creatures = [attacker];
  engine.getPlayer("computer").creatures = [blocker];

  engine.tick(50);

  assert.equal(engine.getPlayer("computer").equilibrium, 20);
  assert.equal(engine.getPlayer("computer").creatures.length, 1);

  engine.startTurn("computer", false);

  assert.equal(engine.getPlayer("computer").equilibrium, 17);
  assert.equal(engine.getPlayer("computer").creatures.length, 0);
  assert.equal(attacker.currentDefense, 4);
  assert.equal(attacker.tapped, true);
});

test("criatura virada não pode bloquear e desvira no início do próprio turno", () => {
  const engine = new GameEngine();
  engine.startGame();
  const attacker = makeCard("computer-attacker", { canAttack: true });
  const blocker = makeCard("tapped-blocker", { tapped: true });
  engine.getPlayer("computer").creatures = [attacker];
  engine.getPlayer("player").creatures = [blocker];
  engine.state.activeSide = "computer";
  engine.state.phase = "blockers";
  engine.state.attackers = [attacker.uid];
  engine.state.selectedAttackerId = attacker.uid;

  engine.assignBlocker(blocker.uid);
  assert.equal(engine.state.blocks[attacker.uid], undefined);

  engine.startTurn("player", false);
  assert.equal(blocker.tapped, false);
  assert.equal(blocker.canAttack, true);
  engine.cancelScheduledActions();
});

test("Bote primeiro impede o contra-ataque letal durante a resolução do turno", () => {
  const engine = new GameEngine();
  const player = makePlayer("player", "Você");
  const computer = makePlayer("computer", "Computador");
  const attacker = makeCard("first-striker", {
    attack: 2,
    defense: 4,
    currentDefense: 4,
    abilities: [{ kind: "firstStrike" }]
  });
  const blocker = makeCard("blocker", { attack: 5, defense: 2, currentDefense: 2 });
  attacker.engagedWithUid = blocker.uid;
  blocker.engagedWithUid = attacker.uid;
  player.creatures = [attacker];
  computer.creatures = [blocker];
  engine.state = {
    players: { player, computer },
    activeSide: "player",
    phase: "combat-resolution",
    ended: false,
    paused: false,
    message: "",
    history: [],
    attackers: [attacker.uid],
    blocks: { [attacker.uid]: blocker.uid },
    selectedAttackerId: null,
    selectedAttackers: [],
    pendingTargetCardId: null,
    activePhenomena: [],
    pendingDrawCard: null,
    selectedCreatureId: null,
    clashes: [{ playerUid: attacker.uid, computerUid: blocker.uid }]
  };

  engine.startTurn("computer", false);

  assert.equal(computer.creatures.length, 0);
  assert.equal(attacker.currentDefense, 4);
});

test("atropelar causa dano excedente ao Equilíbrio após eliminar o bloqueador", () => {
  const engine = new GameEngine();
  const player = makePlayer("player", "Você");
  const computer = makePlayer("computer", "Computador");
  const attacker = makeCard("trampler", {
    attack: 5,
    defense: 5,
    abilities: [{ kind: "trample" }]
  });
  const blocker = makeCard("small-blocker", {
    attack: 1,
    defense: 2,
    currentDefense: 2
  });
  attacker.engagedWithUid = blocker.uid;
  blocker.engagedWithUid = attacker.uid;
  player.creatures = [attacker];
  computer.creatures = [blocker];
  engine.state = {
    players: { player, computer },
    activeSide: "player",
    phase: "combat-resolution",
    ended: false,
    paused: false,
    message: "",
    history: [],
    attackers: [attacker.uid],
    blocks: { [attacker.uid]: blocker.uid },
    selectedAttackerId: null,
    selectedAttackers: [],
    pendingTargetCardId: null,
    activePhenomena: [],
    pendingDrawCard: null,
    selectedCreatureId: null,
    clashes: [{ playerUid: attacker.uid, computerUid: blocker.uid }]
  };

  engine.startTurn("computer", false);

  assert.equal(computer.equilibrium, 17);
  assert.equal(computer.creatures.length, 0);
});

test("bonusDefense ao bloquear reduz dano real e bonusAttack só aplica no ataque", () => {
  const engine = new GameEngine();
  engine.startGame();
  const player = engine.getPlayer("player");
  const computer = engine.getPlayer("computer");
  const blocker = makeTemplateCard("lobo-guara", "lobo-blocker");
  blocker.owner = "player";
  blocker.engagedWithUid = "enemy-attacker";
  const attacker = makeTemplateCard("besouro-hercules", "enemy-attacker");
  attacker.owner = "computer";
  attacker.engagedWithUid = blocker.uid;

  player.creatures = [blocker];
  computer.creatures = [attacker];
  engine.state.activeSide = "computer";
  engine.state.blocks = { [attacker.uid]: blocker.uid };
  engine.state.clashes = [{ playerUid: blocker.uid, computerUid: attacker.uid }];

  engine.resolvePendingClashes();

  // Besouro-hércules ataca com 3 + 1 (bonusAttack) = 4; Lobo-guará (4 def + 1 bonusDefense) sofre 3 e sobrevive com 1
  // Lobo-guará bloqueando não recebe bonusAttack; Besouro (4 def) sofre 3 e sobrevive com 1
  assert.equal(blocker.currentDefense, 1);
  assert.equal(attacker.currentDefense, 1);
  assert.equal(player.creatures.includes(blocker), true);
  assert.equal(computer.creatures.includes(attacker), true);
  engine.cancelScheduledActions();
});

test("veneno adiciona dano ao ferir e acessório vai ao cemitério após derrota em combate", () => {
  const engine = new GameEngine();
  engine.startGame();
  const player = engine.getPlayer("player");
  const computer = engine.getPlayer("computer");
  const spider = makeTemplateCard("aranha-armadeira", "spider-venom");
  spider.owner = "player";
  spider.engagedWithUid = "victim";
  const accessory = makeTemplateCard("cipo-de-travessia", "victim-cipo");
  accessory.owner = "computer";
  const victim = makeCard("victim", {
    owner: "computer",
    attack: 1,
    defense: 4,
    currentDefense: 4,
    accessories: [accessory],
    engagedWithUid: spider.uid
  });

  player.creatures = [spider];
  computer.creatures = [victim];
  engine.state.activeSide = "player";
  engine.state.clashes = [{ playerUid: spider.uid, computerUid: victim.uid }];

  engine.resolvePendingClashes();

  // Aranha-armadeira tem 3 de ataque + 1 de veneno = 4 de dano (derrota criatura com 4 de defesa)
  assert.equal(computer.creatures.length, 0);
  assert.equal(computer.graveyard.includes(victim), true);
  assert.equal(computer.graveyard.includes(accessory), true);
  assert.equal(victim.accessories.length, 0);
  engine.cancelScheduledActions();
});

test("normalizeCard e validateCardCatalog validam novas cartas e impedem IDs duplicados", () => {
  const minimal = normalizeCard({
    id: "capivara-teste",
    name: "Capivara",
    group: "aves-mamiferos",
    biomes: ["pantanal"],
    affinity: "orange",
    cost: { pantanal: 1 },
    type: "Criatura",
    attack: 2,
    defense: 4
  });

  assert.equal(minimal.cost.generic, 0);
  assert.equal(minimal.cost.pantanal, 1);
  assert.equal(minimal.affinity, undefined);
  assert.deepEqual(minimal.abilities, []);
  assert.equal(minimal.image, "imagens/cartas/capivara-teste.webp");

  assert.throws(
    () => validateCardCatalog([minimal, minimal], ["capivara-teste"]),
    /duplicado/
  );
  assert.throws(
    () => validateCardCatalog([minimal], ["id-inexistente"]),
    /não existe no catálogo/
  );
});

test("baralhos customizados definem o invocador e começam sem Energia", () => {
  const pantanalDeck = [
    ...Array(20).fill("baia-pantaneira"),
    ...Array(21).fill("tuiuiu")
  ];
  const engine = new GameEngine();
  engine.startGame({ playerDeck: pantanalDeck });

  const player = engine.getPlayer("player");
  assert.equal(player.invoker.biome, "pantanal");
  assert.equal(player.sources.pantanal, 0);
  assert.equal(player.energy.pantanal, 0);
  assert.equal(player.sources.amazonia, 0);
  assert.equal(player.hand.some((card) => card.id === "baia-pantaneira"), true);
  assert.equal(player.hand.some((card) => card.id === "tuiuiu"), true);
  engine.cancelScheduledActions();
});

test("WorldMap retorna cidades conectadas com id e valida viagem sem localStorage", () => {
  const map = new WorldMap();
  map.newGame("Iara");
  const connected = map.getConnectedCities("manaus");

  assert.equal(connected.length > 0, true);
  assert.equal(connected.every((city) => Boolean(city.id)), true);
  map.selectCity(connected[0].id);
  assert.equal(map.getState().selectedCity.id, connected[0].id);
});

test("RNG controlável reproduz embaralhamento e criação de cartas", () => {
  const first = new GameEngine({ random: () => 0.25 });
  const second = new GameEngine({ random: () => 0.25 });

  first.startGame();
  second.startGame();

  const firstDeck = first.getPlayer("player").deck.map((card) => card.uid);
  const secondDeck = second.getPlayer("player").deck.map((card) => card.uid);
  assert.deepEqual(firstDeck, secondDeck);
  first.cancelScheduledActions();
  second.cancelScheduledActions();
});

test("a IA atribui defensores disponíveis contra ameaças do jogador", () => {
  const engine = new GameEngine();
  engine.startGame();
  const playerAttacker = makeCard("player-threat", {
    owner: "player",
    attack: 4,
    defense: 3,
    currentDefense: 3,
    x: 700,
    y: 250
  });
  const computerDefender = makeCard("computer-defender", {
    owner: "computer",
    attack: 3,
    defense: 4,
    currentDefense: 4,
    x: 420,
    y: 250
  });
  engine.getPlayer("player").creatures = [playerAttacker];
  engine.getPlayer("computer").creatures = [computerDefender];
  engine.state.activeSide = "player";
  engine.state.phase = "attackers";
  engine.state.blocks = {};

  engine.confirmAttackers();

  assert.equal(engine.state.blocks[playerAttacker.uid], computerDefender.uid);
  assert.equal(computerDefender.combatTargetUid, playerAttacker.uid);
  assert.equal(computerDefender.holdPosition, false);
  engine.cancelScheduledActions();
});

test("cartas novas seguem escala visual, grupo taxonomico e narrador folclorico", () => {
  assert.ok(CARD_DATA.length > 32);
  CARD_DATA.filter((card) => card.guide).forEach((card) => {
    assert.ok(FOLKLORE_GUIDES[card.guide], `${card.name}: narrador desconhecido.`);
    assert.equal(card.visualScale, "Visível a olho nu");
    assert.ok(card.group && TAXONOMIC_GROUPS[card.group], `${card.name}: grupo taxonômico inválido.`);
  });
});

test("cada bioma possui invocador e o jogador pode escolhê-lo ao iniciar", () => {
  assert.deepEqual(
    Object.keys(INVOKERS),
    ["amazonia", "amazonia-cuca", "mata-atlantica", "caatinga", "cerrado", "pantanal", "pampa"]
  );

  const engine = new GameEngine();
  engine.startGame({ playerInvoker: "cerrado" });

  assert.equal(engine.getPlayer("player").invoker.name, "Saci");
  assert.equal(engine.getPlayer("player").invoker.biome, "cerrado");
  assert.equal(engine.getPlayer("computer").invoker.name, "Curupira");
  engine.cancelScheduledActions();
});

test("Comadre Fulozinha representa a Caatinga e Cuca divide a Amazônia com Curupira", () => {
  const engine = new GameEngine();
  engine.startGame({ playerInvoker: "caatinga" });

  assert.equal(engine.getPlayer("player").invoker.name, "Comadre Fulozinha");
  assert.equal(engine.getPlayer("player").invoker.title, "Invocadora da Caatinga");
  assert.equal(engine.getPlayer("player").invoker.biome, "caatinga");
  engine.startGame({ playerInvoker: "amazonia-cuca" });
  assert.equal(engine.getPlayer("player").invoker.name, "Cuca");
  assert.equal(engine.getPlayer("player").invoker.biome, "amazonia");
  engine.cancelScheduledActions();
});

test("Manto da Floresta resolve o clique e aplica escudo após escolher alvo aliado", () => {
  const engine = new GameEngine();
  engine.startGame();
  const player = engine.getPlayer("player");
  const template = CARD_DATA.find((card) => card.id === "manto-da-floresta");
  const spell = { ...template, uid: "manto-click-test" };
  const ally = makeCard("manto-ally", { owner: "player", shield: 0 });
  player.hand = [spell];
  player.creatures = [ally];
  player.energy = makeEnergyPool({ amazonia: 2 });
  engine.state.phase = "main";

  assert.equal(spell.name, "Manto da Floresta");
  assert.equal(spell.type, "Efeito");
  assert.equal(
    CARD_DATA.some((card) => card.type === ENERGY_CARD_TYPE && /curupira/i.test(card.name)),
    false
  );
  assert.equal(engine.canPlayCard(spell.uid), true);
  assert.equal(engine.playCard(spell.uid), true);
  assert.equal(engine.state.pendingTargetCardId, spell.uid);
  assert.equal(engine.resolveTargetedCard(ally.uid), true);
  assert.equal(ally.shield, 2);
  assert.equal(player.hand.includes(spell), false);
  assert.equal(player.energy.amazonia, 0);
  engine.cancelScheduledActions();
});

test("catálogo revisado: 6 Energias, folclore só como invocador e cartas novas", () => {
  const byType = {};
  CARD_DATA.forEach((card) => { byType[card.type] = (byType[card.type] || 0) + 1; });
  assert.deepEqual(byType, {
    Criatura: 129, Acessório: 15, Efeito: 24, Fenômeno: 11, Energia: 6, Muralha: 15
  });
  const energies = CARD_DATA.filter((card) => card.type === ENERGY_CARD_TYPE);
  assert.deepEqual(new Set(energies.map((card) => card.produces)), new Set(ENERGY_KEYS));
  energies.forEach((card) => assert.match(card.description, /^Acrescenta 1 de Energia d[ao] /));
  assert.equal(STARTER_DECK.filter((id) => id === "clareira-da-amazonia").length, 13);
  assert.equal(STARTER_DECK.filter((id) => id === "vereda-do-cerrado").length, 4);

  const names = CARD_DATA.map((card) => card.name);
  ["Anhangá da Trilha", "Curupira da Várzea", "Boitatá das Campinas", "Caipora do Erval",
    "Iara do Remanso", "Matinta do Brejo", "Minhocão das Águas", "Mãe da Mata",
    "Guardião da Pedra", "Guardiã da Nascente", "Espírito do Taquaral", "Brado do Curupira"]
    .forEach((name) => assert.equal(names.includes(name), false, name));
  ["Gato-maracajá", "Tartaruga-da-amazônia", "Tatu-de-rabo-mole", "Ouriço-cacheiro",
    "Jacaré-tinga", "Urutau", "Sucuri-amarela", "Samaúma", "Xique-xique",
    "Samambaia-açu", "Taquara", "Casca de Castanheira", "Cogumelo véu-de-noiva",
    "Mandacaru", "Vitória-régia", "Drosera",
    "Besouro-bombardeiro", "Rã-ponta-de-flecha", "Ipê-amarelo", "Jacaré-açu",
    "Cavalo-pantaneiro", "Gavião-real", "Bicho-pau", "Maré do Rio Paraguai",
    "Canto da Cigarra", "Chuva de Sementes", "Raízes que Escutam", "Despertar da Muralha"]
    .forEach((name) => assert.equal(names.includes(name), true, name));

  const firstStrikeCards = CARD_DATA.filter((card) =>
    card.abilities.some((ability) => ability.kind === "firstStrike"));
  assert.equal(firstStrikeCards.length, 15);
  firstStrikeCards.forEach((card) => assert.match(card.description, /Bote primeiro/));
  CARD_DATA.filter((card) => card.abilities.some((ability) => ability.kind === "trample"))
    .forEach((card) => assert.match(card.description, /Passa por cima: se derrotar quem .*bloqueou/));
  CARD_DATA.filter((card) => card.type === "Muralha")
    .forEach((card) => assert.match(card.description, /pode se mover e bloquear/));
});

test("Sai correndo entra podendo atacar e Despertar libera a Muralha contra o invocador", () => {
  const engine = new GameEngine();
  engine.startGame();
  const player = engine.getPlayer("player");
  const computer = engine.getPlayer("computer");
  engine.state.phase = "main";

  const beetle = makeTemplateCard("besouro-bombardeiro", "haste-beetle");
  player.hand = [beetle];
  player.energy = makeEnergyPool({ cerrado: 2 });
  assert.equal(engine.playCard(beetle.uid), true);
  assert.equal(beetle.tapped, false);
  assert.equal(beetle.canAttack, true);
  assert.equal(beetle.summoningSicknessIn, 0);

  const wall = makeTemplateCard("mandacaru-fantasma", "awaken-wall");
  Object.assign(wall, {
    owner: "player", tapped: false, canAttack: true, engagedWithUid: null,
    x: 1065, y: 250, homeX: 250, homeY: 250, holdPosition: true,
    combatTargetX: null, combatTargetY: null, combatTargetUid: null
  });
  player.creatures.push(wall);
  engine.resolveBaseArrivals();
  assert.equal(computer.equilibrium, 20);

  const awaken = makeTemplateCard("despertar-da-muralha", "awaken-spell");
  player.hand = [awaken];
  player.energy = makeEnergyPool({ amazonia: 1 });
  assert.equal(engine.playCard(awaken.uid), true);
  assert.equal(engine.resolveTargetedCard(wall.uid), true);
  assert.equal(wall.awakenedWall, true);
  wall.tapped = false;
  wall.engagedWithUid = null;
  wall.combatTargetUid = null;
  wall.x = 1065;
  wall.y = 250;
  engine.resolveBaseArrivals();
  assert.equal(computer.equilibrium, 19);
  engine.cancelScheduledActions();
});

test("Veneno certeiro derrota, Cura da mata recupera e Olho aberto não vira ao atacar", () => {
  const engine = new GameEngine();
  engine.startGame();
  const player = engine.getPlayer("player");
  const computer = engine.getPlayer("computer");
  player.equilibrium = 10;

  const frog = makeTemplateCard("ra-ponta-de-flecha", "deathtouch-frog");
  Object.assign(frog, {
    owner: "player", tapped: false, engagedWithUid: null, x: 500, y: 250,
    homeX: 160, homeY: 250, shield: 0
  });
  const big = makeCard("big-rival", {
    owner: "computer", attack: 0, defense: 9, currentDefense: 9, x: 540, y: 250
  });
  player.creatures = [frog];
  computer.creatures = [big];
  engine.state.activeSide = "player";
  engine.state.clashes = [{ playerUid: frog.uid, computerUid: big.uid }];
  engine.resolvePendingClashes();
  assert.equal(computer.creatures.includes(big), false);

  const ipe = makeTemplateCard("ipe-amarelo", "lifelink-ipe");
  Object.assign(ipe, {
    owner: "player", tapped: false, engagedWithUid: null, x: 500, y: 250,
    homeX: 160, homeY: 250, shield: 0
  });
  const rival = makeCard("lifelink-rival", {
    owner: "computer", attack: 0, defense: 9, currentDefense: 9, x: 540, y: 250
  });
  player.creatures = [ipe];
  computer.creatures = [rival];
  engine.state.clashes = [{ playerUid: ipe.uid, computerUid: rival.uid }];
  engine.resolvePendingClashes();
  assert.equal(player.equilibrium, 11);

  const hawk = makeTemplateCard("gaviao-real", "vigilance-hawk");
  Object.assign(hawk, {
    owner: "player", tapped: false, engagedWithUid: null, x: 500, y: 250,
    homeX: 160, homeY: 250, shield: 0, holdPosition: false
  });
  const prey = makeCard("vigilance-prey", {
    owner: "computer", attack: 0, defense: 9, currentDefense: 9, x: 540, y: 250
  });
  player.creatures = [hawk];
  computer.creatures = [prey];
  engine.state.activeSide = "player";
  engine.state.blocks = {};
  engine.state.clashes = [{ playerUid: hawk.uid, computerUid: prey.uid }];
  engine.resolvePendingClashes();
  assert.equal(hawk.tapped, false);
  assert.equal(hawk.canAttack, true);
  engine.cancelScheduledActions();
});

test("Medo do bicho exige dois bloqueadores e Camuflagem impede alvo rival", () => {
  const engine = new GameEngine();
  engine.startGame();
  const player = engine.getPlayer("player");
  const computer = engine.getPlayer("computer");
  const jacare = makeTemplateCard("jacare-acu", "menace-jacare");
  Object.assign(jacare, { owner: "computer", tapped: false, engagedWithUid: null, x: 600, y: 250 });
  const blocker = makeCard("only-blocker", { owner: "player", x: 400, y: 250 });
  computer.creatures = [jacare];
  player.creatures = [blocker];
  engine.state.activeSide = "computer";
  engine.state.phase = "blockers";
  engine.state.attackers = [jacare.uid];
  engine.state.selectedAttackerId = jacare.uid;
  engine.assignBlocker(blocker.uid);
  assert.equal(engine.state.blocks[jacare.uid], undefined);
  assert.match(engine.state.message, /Medo do bicho/);

  const support = makeCard("support-blocker", { owner: "player", x: 400, y: 165 });
  player.creatures.push(support);
  engine.state.selectedAttackerId = jacare.uid;
  engine.assignBlocker(blocker.uid);
  assert.equal(engine.state.blocks[jacare.uid], blocker.uid);
  assert.equal(support.menaceSupportFor, jacare.uid);

  const stick = makeTemplateCard("bicho-pau", "hexproof-stick");
  Object.assign(stick, { owner: "computer", tapped: false, engagedWithUid: null, x: 700, y: 250 });
  const normal = makeCard("normal-rival", { owner: "computer", x: 700, y: 165 });
  computer.creatures = [stick, normal];
  const spell = makeTemplateCard("rajada-de-poeira", "hexproof-spell");
  player.hand = [spell];
  player.energy = makeEnergyPool({ cerrado: 2 });
  engine.state.activeSide = "player";
  engine.state.phase = "main";
  assert.equal(engine.playCard(spell.uid), true);
  assert.equal(engine.resolveTargetedCard(stick.uid), false);
  assert.match(engine.state.message, /Camuflagem/);
  assert.equal(engine.resolveTargetedCard(normal.uid), true);
  engine.cancelScheduledActions();
});

test("Maré devolve à mão, Canto atordoa no próximo turno e compras por efeito funcionam", () => {
  const engine = new GameEngine();
  engine.startGame();
  const player = engine.getPlayer("player");
  const computer = engine.getPlayer("computer");
  engine.state.phase = "main";

  const rival = makeCard("bounce-rival", { owner: "computer", x: 700, y: 250 });
  computer.creatures = [rival];
  computer.hand = [];
  const tide = makeTemplateCard("mare-do-rio-paraguai", "tide-spell");
  player.hand = [tide];
  player.energy = makeEnergyPool({ pantanal: 2 });
  assert.equal(engine.playCard(tide.uid), true);
  assert.equal(engine.resolveTargetedCard(rival.uid), true);
  assert.equal(computer.creatures.length, 0);
  assert.equal(computer.hand.includes(rival), true);

  const singer = makeCard("stun-rival", { owner: "computer", x: 700, y: 250 });
  computer.creatures = [singer];
  const song = makeTemplateCard("canto-da-cigarra", "song-spell");
  player.hand = [song];
  player.energy = makeEnergyPool({ cerrado: 2 });
  assert.equal(engine.playCard(song.uid), true);
  assert.equal(engine.resolveTargetedCard(singer.uid), true);
  assert.equal(singer.stunnedTurns, 1);
  engine.state.activeSide = "player";
  engine.startTurn("computer", false);
  assert.equal(singer.tapped, true);
  assert.equal(singer.canAttack, false);
  engine.state.activeSide = "computer";
  engine.startTurn("player", false);
  engine.state.activeSide = "player";
  engine.startTurn("computer", false);
  assert.equal(singer.tapped, false);

  const rain = makeTemplateCard("chuva-de-sementes", "rain-spell");
  player.hand = [rain];
  player.deck = [makeCard("drawn-1"), makeCard("drawn-2"), makeCard("drawn-3")];
  player.energy = makeEnergyPool({ "mata-atlantica": 3 });
  engine.state.activeSide = "player";
  engine.state.phase = "main";
  assert.equal(engine.playCard(rain.uid), true);
  assert.equal(player.hand.length, 2);

  const roots = makeTemplateCard("raizes-que-escutam", "roots-spell");
  const energyCard = makeTemplateCard("clareira-da-amazonia", "scry-energy");
  player.hand = [roots];
  player.sources = makeEnergyPool();
  player.deck = [
    makeCard("scry-bottom"),
    makeTemplateCard("jacare-acu", "scry-expensive"),
    makeCard("scry-effect", { type: "Efeito" }),
    energyCard
  ];
  player.energy = makeEnergyPool({ amazonia: 1 });
  engine.state.phase = "main";
  assert.equal(engine.playCard(roots.uid), true);
  // Raízes que Escutam agora pede a escolha do jogador.
  assert.equal(engine.state.pendingScry.cards.length, 3);
  assert.equal(engine.resolveScry("scry-energy"), true);
  assert.equal(player.hand.some((card) => card.uid === "scry-energy"), true);
  assert.equal(engine.state.lastScry.length, 3);
  assert.equal(engine.state.pendingScry, null);
  engine.cancelScheduledActions();
});


test("custo genérico pode ser pago com qualquer Energia (Barreira de Samaúma com 3)", () => {
  const engine = new GameEngine();
  engine.startGame();
  engine.cancelScheduledActions();
  const player = engine.getPlayer("player");
  const wall = makeTemplateCard("barreira-de-samauma", "wall-cost");
  player.hand = [wall];
  player.creatures = [];
  player.energy = makeEnergyPool({ amazonia: 3 });
  engine.state.activeSide = "player";
  engine.state.phase = "main";
  assert.equal(engine.canPlayReason(wall.uid), null);
  assert.equal(engine.playCard(wall.uid), true);
  assert.equal(player.energy.amazonia, 0);
  assert.equal(player.creatures.some((card) => card.uid === "wall-cost"), true);
  engine.cancelScheduledActions();
});

test("motivo de carta desabilitada explica campo cheio e Energia que falta", () => {
  const engine = new GameEngine();
  engine.startGame();
  engine.cancelScheduledActions();
  const player = engine.getPlayer("player");
  const wall = makeTemplateCard("barreira-de-samauma", "wall-full");
  player.hand = [wall];
  player.creatures = [makeCard("a"), makeCard("b"), makeCard("c")];
  player.energy = makeEnergyPool({ amazonia: 4 });
  engine.state.activeSide = "player";
  engine.state.phase = "main";
  assert.match(engine.canPlayReason(wall.uid), /Campo cheio \(3\/3/);
  player.creatures = [];
  player.energy = makeEnergyPool({ amazonia: 1 });
  assert.match(engine.canPlayReason(wall.uid), /Falta 2 Energia no total/);
  player.energy = makeEnergyPool({ pantanal: 3 });
  assert.match(engine.canPlayReason(wall.uid), /1 semente de Amazônia/);
  engine.cancelScheduledActions();
});

test("Encerrar turno funciona na fase principal e tutorial não tem relógio", () => {
  const engine = new GameEngine();
  engine.startGame({ tutorial: true });
  engine.cancelScheduledActions();
  engine.state.phase = "energy";
  engine.state.activeSide = "player";
  engine.beginMainPhase("player");
  assert.equal(engine.playerTurnTimeout, null);
  assert.equal(engine.state.turnDeadlineAt, null);
  assert.equal(engine.endTurn(), true);
  assert.equal(engine.state.phase, "end");
  engine.cancelScheduledActions();
});

test("IA prioriza invocar criatura em vez de só baixar fontes", () => {
  const engine = new GameEngine();
  engine.startGame();
  engine.cancelScheduledActions();
  const computer = engine.getPlayer("computer");
  const creature = makeTemplateCard("curio", "ai-creature");
  const roots = makeTemplateCard("raizes-que-escutam", "ai-roots");
  computer.hand = [roots, creature];
  computer.creatures = [];
  computer.energy = makeEnergyPool({ pantanal: 1, amazonia: 1 });
  engine.state.turnNumber = 1;
  assert.equal(engine.chooseComputerCard().uid, "ai-creature");
  engine.cancelScheduledActions();
});

test("estatísticas contam cartas jogadas e bichos invocados", () => {
  const engine = new GameEngine();
  engine.startGame();
  engine.cancelScheduledActions();
  const player = engine.getPlayer("player");
  const creature = makeTemplateCard("candiru", "stats-candiru");
  player.hand = [creature];
  player.creatures = [];
  player.energy = makeEnergyPool({ amazonia: 1 });
  engine.state.activeSide = "player";
  engine.state.phase = "main";
  assert.equal(engine.playCard(creature.uid), true);
  assert.equal(engine.state.stats.player.cardsPlayed, 1);
  assert.equal(engine.state.stats.player.creaturesSummoned, 1);
  engine.cancelScheduledActions();
});
