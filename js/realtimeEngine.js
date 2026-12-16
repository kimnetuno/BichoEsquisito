import { BIOMES, CARDS_BY_ID, ENERGY_CARD_TYPE, ENERGY_KEYS, STARTER_DECK, normalizeCard } from "./cards.js";
import { canPay, spendEnergy } from "./energy.js";

const HAND_SIZE = 5;
const DRAW_INTERVAL_MS = 8500;
const DRAW_AFTER_PLAY_MS = 900;
const ENERGY_RECHARGE_MS = 10000;
const MAX_CREATURES = 8;
const SUMMONING_DELAY_MS = 1600;
const ATTACK_INTERVAL_MS = 1800;
const SOURCE_COOLDOWN_MS = 4000;
const CAST_DURATION_MS = 850;
const COMPUTER_ACTION_MS = 2800;
const STUN_MS = 10000; // atordoado por ~um ciclo de compra/turno em tempo real
const FIELD_WIDTH = 1120;
const FIELD_HEIGHT = 500;
const SPAWN_LANES = [130, 205, 280, 355, 430];

function createPool() {
  return Object.fromEntries(ENERGY_KEYS.map((key) => [key, 0]));
}

function shuffle(cards, random) {
  for (let index = cards.length - 1; index > 0; index -= 1) {
    const other = Math.floor(random() * (index + 1));
    [cards[index], cards[other]] = [cards[other], cards[index]];
  }
  return cards;
}

function createDeck(side, random) {
  const cards = STARTER_DECK.map((id, index) => {
    const template = CARDS_BY_ID.get(id);
    if (!template) throw new Error(`Carta não encontrada no conjunto inicial: ${id}.`);
    return {
      ...normalizeCard(template),
      uid: `${side}-${id}-${index}`
    };
  });

  const source = cards.find((card) =>
    card.type === ENERGY_CARD_TYPE && card.produces === "amazonia"
  );
  const creature = cards.find((card) =>
    card.type === "Criatura"
    && card.group === "invertebrados"
    && card.biomes.includes("amazonia")
    && (card.cost.amazonia || 0) <= 1
    && (card.cost.generic || 0) <= 1
  );
  if (!source || !creature) {
    throw new Error("O conjunto inicial precisa conter uma fonte de Energia da Amazônia e uma criatura acessível.");
  }

  const opening = [source, creature];
  const remaining = shuffle(cards.filter((card) => !opening.includes(card)), random);
  return [...remaining, ...opening];
}

function createPlayer(side, name, random) {
  const deck = createDeck(side, random);
  const hand = deck.splice(deck.length - HAND_SIZE);
  const sources = createPool();
  const energy = createPool();
  const energyProgress = createPool();
  sources.amazonia = 1;
  energy.amazonia = 1;

  return {
    side,
    name,
    equilibrium: 20,
    deck,
    hand,
    discard: [],
    graveyard: [],
    creatures: [],
    sources,
    energy,
    energyProgress,
    drawIn: DRAW_INTERVAL_MS,
    sourceCooldownIn: 0,
    pendingDrawCard: null,
    lostByDeck: false
  };
}

function removeFromHand(player, card) {
  player.hand = player.hand.filter((item) => item.uid !== card.uid);
}

function hasAbility(creature, kind) {
  return (creature.abilities || []).some((ability) => ability.kind === kind);
}

function isWall(creature) {
  return creature.type === "Muralha" || hasAbility(creature, "wall");
}

function isAwakenedWall(creature) {
  return isWall(creature) && Boolean(creature.awakenedWall);
}

function canAttackInvoker(creature) {
  return !isWall(creature) || isAwakenedWall(creature);
}

function isCreatureCard(card) {
  return card.type === "Criatura" || card.type === "Muralha";
}

function canBeTargetedBy(card, target) {
  if (!target) return false;
  if (card.targetKind === "wall" && !isWall(target)) return false;
  if (card.target === "enemy" && hasAbility(target, "hexproof")) return false;
  return true;
}

function eligibleBlockers(owner, attacker) {
  return owner.creatures.filter((creature) => canEngage(creature, attacker));
}

function canBlockMenace(owner, attacker) {
  if (!hasAbility(attacker, "menace")) return true;
  return eligibleBlockers(owner, attacker).length >= 2;
}

function isFlying(creature) {
  return hasAbility(creature, "flying");
}

function canEngage(attacker, defender) {
  return !isFlying(defender) || isFlying(attacker) || hasAbility(attacker, "reach");
}

export class GameEngine {
  constructor({ onUpdate = () => {}, random = Math.random } = {}) {
    this.onUpdate = onUpdate;
    this.random = random;
    this.state = null;
    this.nextCreatureId = 1;
  }

  emit() {
    this.onUpdate(this.state);
  }

  record(text) {
    this.state.history.unshift(text);
    this.state.history = this.state.history.slice(0, 8);
  }

  startGame() {
    this.nextCreatureId = 1;
    this.state = {
      players: {
        player: createPlayer("player", "Você", this.random),
        computer: createPlayer("computer", "Computador", this.random)
      },
      elapsed: 0,
      paused: false,
      ended: false,
      pendingCardUid: null,
      pendingCast: null,
      activePhenomena: [],
      selectedCreatureId: null,
      computerActionIn: COMPUTER_ACTION_MS,
      uiRefreshIn: 0,
      history: [],
      message: "A batalha começou. As criaturas avançam em tempo real."
    };
    this.record("Selecione uma criatura e clique no campo para dar uma ordem.");
    this.emit();
  }

  getPlayer(side) {
    return this.state.players[side];
  }

  getCreature(uid) {
    return Object.values(this.state.players)
      .flatMap((player) => player.creatures)
      .find((creature) => creature.uid === uid);
  }

  getCard(side, uid) {
    return this.getPlayer(side).hand.find((card) => card.uid === uid);
  }

  energyCapacity(player, group) {
    return player.sources[group] * 2;
  }

  canPlayCard(uid, side = "player") {
    if (!this.state || this.state.ended || this.state.paused || this.state.pendingCast) return false;
    const player = this.getPlayer(side);
    const card = this.getCard(side, uid);
    if (!card || player.pendingDrawCard) return false;
    if (card.type === ENERGY_CARD_TYPE) return player.sourceCooldownIn <= 0;
    if (!canPay(player, card.cost)) return false;
    if (isCreatureCard(card)) return player.creatures.length < MAX_CREATURES;
    if (card.target) {
      const targetSide = card.target === "enemy"
        ? side === "player" ? "computer" : "player"
        : side;
      return this.getPlayer(targetSide).creatures
        .some((creature) => canBeTargetedBy(card, creature));
    }
    if (hasAbility(card, "draw") || hasAbility(card, "scry")) return true;
    if (card.type === "Fenômeno" && card.durationMs > 0) {
      return !this.state.activePhenomena.some((phenomenon) => phenomenon.card.id === card.id);
    }
    return false;
  }

  selectCard(uid) {
    if (!this.state || this.state.ended || this.state.paused) return false;
    const card = this.getCard("player", uid);
    if (!card) return false;

    if (card.target) {
      if (!this.canPlayCard(uid)) return false;
      this.state.pendingCardUid = this.state.pendingCardUid === uid ? null : uid;
      const targetType = card.target === "enemy" ? "rival" : "aliada";
      this.state.message = this.state.pendingCardUid
        ? `${card.name}: clique em uma criatura ${targetType} para aplicar o efeito.`
        : "Escolha cancelada.";
      this.emit();
      return true;
    }

    this.state.pendingCardUid = null;
    return this.playCard(uid);
  }

  playCard(uid, side = "player", targetUid = null) {
    if (!this.canPlayCard(uid, side)) return false;
    const player = this.getPlayer(side);
    const card = this.getCard(side, uid);

    if (card.type === ENERGY_CARD_TYPE) {
      const group = card.produces;
      player.sources[group] += 1;
      player.energy[group] = Math.min(this.energyCapacity(player, group), player.energy[group] + 1);
      player.energyProgress[group] = 0;
      player.sourceCooldownIn = SOURCE_COOLDOWN_MS;
      removeFromHand(player, card);
      player.discard.push(card);
      this.state.pendingCardUid = null;
      this.scheduleDrawAfterPlay(player);
      this.state.message = `${player.name} ampliou a fonte de Energia ${BIOMES[group].label}. Próxima fonte disponível em alguns segundos.`;
      this.record(this.state.message);
      this.emit();
      return true;
    }

    if (isCreatureCard(card)) {
      spendEnergy(player, card.cost);
      removeFromHand(player, card);
      player.discard.push(card);
      this.state.pendingCardUid = null;
      this.state.pendingCast = {
        side,
        card,
        targetUid: null,
        resolveAt: this.state.elapsed + CAST_DURATION_MS
      };
      this.scheduleDrawAfterPlay(player);
      this.state.message = `${player.name} está conjurando ${card.name}.`;
      this.record(this.state.message);
      this.emit();
      return true;
    }

    if (hasAbility(card, "draw") || hasAbility(card, "scry")) {
      spendEnergy(player, card.cost);
      removeFromHand(player, card);
      player.discard.push(card);
      this.state.pendingCardUid = null;
      if (hasAbility(card, "scry")) {
        const seen = this.scryTopCards(side, 3);
        const drawn = this.drawEffectCards(player, 1);
        this.state.message = `${card.name}: ${player.name} olhou ${seen.map((item) => item.name).join(", ")}`
          + (drawn.length ? ` e comprou ${drawn[0].name}.` : ".");
      } else {
        const drawn = this.drawEffectCards(player, 2);
        this.state.message = `${card.name}: ${player.name} comprou ${drawn.map((item) => item.name).join(" e ") || "nenhuma carta"}.`;
      }
      this.scheduleDrawAfterPlay(player);
      this.record(this.state.message);
      this.emit();
      return true;
    }

    if (card.type === "Fenômeno" && card.durationMs > 0) {
      if (this.state.activePhenomena.some((phenomenon) => phenomenon.card.id === card.id)) return false;
      spendEnergy(player, card.cost);
      removeFromHand(player, card);
      this.state.pendingCardUid = null;
      this.state.activePhenomena.push({ side, card, remainingMs: card.durationMs });
      this.scheduleDrawAfterPlay(player);
      this.state.message = `${player.name} ativou ${card.name} por ${Math.ceil(card.durationMs / 1000)} segundos.`;
      this.record(this.state.message);
      this.emit();
      return true;
    }

    if (card.target) {
      if (!targetUid) {
        if (side === "player") {
          this.state.pendingCardUid = uid;
          const targetType = card.target === "enemy" ? "rival" : "aliada";
          this.state.message = `${card.name}: escolha uma criatura ${targetType} como alvo.`;
          this.emit();
        }
        return false;
      }

      const targetSide = card.target === "enemy"
        ? side === "player" ? "computer" : "player"
        : side;
      const target = this.getPlayer(targetSide).creatures.find((creature) => creature.uid === targetUid);
      if (!target || !canBeTargetedBy(card, target)) {
        if (target && side === "player") {
          this.state.message = card.targetKind === "wall"
            ? `${card.name} só pode ser aplicado numa Muralha aliada.`
            : `${target.name} tem Camuflagem e não pode ser alvo de Efeitos nem de Acessórios do rival.`;
          this.emit();
        }
        return false;
      }
      spendEnergy(player, card.cost);
      removeFromHand(player, card);
      card.owner = side;
      if (card.type !== "Acessório") player.discard.push(card);
      this.state.pendingCardUid = null;
      this.state.pendingCast = {
        side,
        card,
        targetUid,
        resolveAt: this.state.elapsed + CAST_DURATION_MS
      };
      this.scheduleDrawAfterPlay(player);
      this.state.message = `${player.name} está conjurando ${card.name} em ${target.name}.`;
      this.record(this.state.message);
      this.emit();
      return true;
    }

    return false;
  }

  selectCreature(uid) {
    if (!this.state || this.state.ended || this.state.paused) return;
    const creature = this.getPlayer("player").creatures.find((item) => item.uid === uid);
    if (!creature) return;
    this.state.selectedCreatureId = uid;
    this.state.message = `${creature.name} selecionada. Clique no campo para movê-la ou em um rival para atacar.`;
    this.emit();
  }

  commandCreature(uid, x, y, targetCreatureId = null) {
    if (!this.state || this.state.ended || this.state.paused) return false;
    const creature = this.getPlayer("player").creatures.find((item) => item.uid === uid);
    if (!creature || (creature.stunnedUntil && this.state.elapsed < creature.stunnedUntil)) return false;
    const target = targetCreatureId ? this.getCreature(targetCreatureId) : null;
    if (target && (target.owner !== "computer" || !canEngage(creature, target))) return false;
    if (target && !canBlockMenace(this.getPlayer("player"), target)) {
      this.state.message = `${target.name} tem Medo do bicho: um bloqueador sozinho não basta, são necessárias duas ou mais criaturas.`;
      this.emit();
      return false;
    }

    creature.targetCreatureId = target ? target.uid : null;
    creature.targetX = target ? null : Math.max(40, Math.min(FIELD_WIDTH - 40, x));
    creature.targetY = target ? null : Math.max(50, Math.min(FIELD_HEIGHT - 30, y));
    this.state.message = target
      ? `${creature.name} recebeu ordem para enfrentar ${target.name}.`
      : `${creature.name} está se deslocando.`;
    this.record(this.state.message);
    this.emit();
    return true;
  }

  activateRegeneration(uid) {
    if (!this.state || this.state.ended || this.state.paused) return false;
    const creature = this.getPlayer("player").creatures.find((item) => item.uid === uid);
    if (!creature || !creature.abilities.some((ability) => ability.kind === "regeneration")) return false;
    creature.regenerationReady = true;
    this.state.message = `${creature.name} está pronta para regenerar quando sofrer dano letal.`;
    this.record(this.state.message);
    this.emit();
    return true;
  }

  togglePause() {
    if (!this.state || this.state.ended) return;
    this.state.paused = !this.state.paused;
    this.state.message = this.state.paused ? "Batalha pausada." : "Batalha retomada.";
    this.emit();
  }

  scheduleDrawAfterPlay(player) {
    player.drawIn = Math.min(player.drawIn, DRAW_AFTER_PLAY_MS);
  }

  resolveCast() {
    const cast = this.state.pendingCast;
    if (!cast || this.state.elapsed < cast.resolveAt) return;

    this.state.pendingCast = null;
    const player = this.getPlayer(cast.side);
    if (isCreatureCard(cast.card)) {
      const creature = {
        ...cast.card,
        uid: `creature-${this.nextCreatureId++}`,
        owner: cast.side,
        currentDefense: cast.card.defense,
        accessories: [],
        shield: cast.card.abilities
          .filter((ability) => ability.kind === "shield" && ability.trigger === "enter")
          .reduce((total, ability) => total + ability.value, 0),
        x: cast.side === "player" ? 100 : FIELD_WIDTH - 100,
        y: SPAWN_LANES[Math.floor(this.random() * SPAWN_LANES.length)],
        targetX: null,
        targetY: null,
        targetCreatureId: null,
        attackCooldown: 0,
        awakenedWall: false,
        stunnedUntil: 0,
        readyAt: hasAbility(cast.card, "haste")
          ? this.state.elapsed
          : this.state.elapsed + SUMMONING_DELAY_MS,
        speed: 42,
        regenerationReady: false
      };
      creature.spawnX = creature.x;
      creature.spawnY = creature.y;
      player.creatures.push(creature);
      if (cast.side === "player") this.state.selectedCreatureId = creature.uid;
      this.state.message = hasAbility(creature, "haste")
        ? `${player.name} invocou ${creature.name} com Sai correndo: ela já pode avançar e atacar.`
        : isWall(creature)
          ? `${player.name} posicionou ${creature.name}; ela pode se mover e bloquear, mas não ataca o invocador rival.`
          : `${player.name} invocou ${creature.name}. Ela ficará imobilizada por alguns instantes.`;
      this.record(this.state.message);
      return;
    }

    const targetSide = cast.card.target === "enemy"
      ? cast.side === "player" ? "computer" : "player"
      : cast.side;
    const targetPlayer = this.getPlayer(targetSide);
    const target = targetPlayer.creatures.find((creature) => creature.uid === cast.targetUid);
    if (!target) {
      if (cast.card.type === "Acessório") player.discard.push(cast.card);
      this.state.message = `${cast.card.name} não encontrou mais seu alvo e foi descartada sem efeito.`;
      this.record(this.state.message);
      return;
    }
    if (!canBeTargetedBy(cast.card, target)) {
      if (cast.card.type === "Acessório") player.discard.push(cast.card);
      this.state.message = `${cast.card.name} não pôde atingir ${target.name}.`;
    } else if (cast.card.type === "Acessório") {
      target.accessories = target.accessories || [];
      target.accessories.push(cast.card);
      this.state.message = `${target.name} foi equipado com ${cast.card.name}.`;
    } else if (hasAbility(cast.card, "awakenWall")) {
      target.awakenedWall = true;
      target.accessories = target.accessories || [];
      target.accessories.push(cast.card);
      this.state.message = `${target.name} despertou: agora pode atacar o invocador rival.`;
    } else if (hasAbility(cast.card, "bounce")) {
      targetPlayer.creatures = targetPlayer.creatures
        .filter((creature) => creature.uid !== target.uid);
      target.accessories = target.accessories || [];
      targetPlayer.graveyard.push(...target.accessories);
      target.accessories = [];
      target.currentDefense = target.defense;
      target.shield = 0;
      target.awakenedWall = false;
      target.stunnedUntil = 0;
      target.targetX = null;
      target.targetY = null;
      target.targetCreatureId = null;
      if (this.state.selectedCreatureId === target.uid) this.state.selectedCreatureId = null;
      targetPlayer.hand.push(target);
      this.state.message = `${cast.card.name} devolveu ${target.name} para a mão de ${targetPlayer.name}.`;
    } else if (hasAbility(cast.card, "stun")) {
      target.stunnedUntil = this.state.elapsed + STUN_MS;
      target.targetX = null;
      target.targetY = null;
      target.targetCreatureId = null;
      this.state.message = `${cast.card.name} atordoou ${target.name}; ela fica sem agir por alguns segundos.`;
    } else if (cast.card.type === "Efeito") {
      const damage = cast.card.abilities
        .filter((ability) => ability.kind === "damage")
        .reduce((total, ability) => total + ability.value, 0);
      const shield = cast.card.abilities
        .filter((ability) => ability.kind === "shield")
        .reduce((total, ability) => total + ability.value, 0);
      const shieldAbsorbed = Math.min(target.shield, damage);
      target.shield -= shieldAbsorbed;
      target.currentDefense = Math.max(0, target.currentDefense - (damage - shieldAbsorbed));
      if (target.currentDefense <= 0 && target.regenerationReady) {
        target.currentDefense = target.defense;
        target.regenerationReady = false;
        target.x = target.spawnX ?? (target.owner === "player" ? 100 : FIELD_WIDTH - 100);
        target.y = target.spawnY ?? FIELD_HEIGHT / 2;
        target.targetX = null;
        target.targetY = null;
        target.targetCreatureId = null;
        target.attackCooldown = ATTACK_INTERVAL_MS;
        target.readyAt = this.state.elapsed + ATTACK_INTERVAL_MS;
        this.state.message = `${cast.card.name} causou ${damage} de dano, mas ${target.name} regenerou.`;
      } else if (target.currentDefense <= 0) {
        targetPlayer.creatures = targetPlayer.creatures.filter((creature) => creature.uid !== target.uid);
        target.accessories = target.accessories || [];
        targetPlayer.graveyard.push(target, ...target.accessories);
        target.accessories = [];
        if (this.state.selectedCreatureId === target.uid) this.state.selectedCreatureId = null;
        this.state.message = `${cast.card.name} causou ${damage} de dano e derrotou ${target.name}.`;
      } else if (shield > 0) {
        target.shield += shield;
        this.state.message = `${cast.card.name} protegeu ${target.name} com ${shield} de escudo.`;
      } else {
        this.state.message = `${cast.card.name} causou ${damage} de dano a ${target.name}.`;
      }
    } else {
      const shield = cast.card.abilities
        .filter((ability) => ability.kind === "shield")
        .reduce((total, ability) => total + ability.value, 0);
      target.shield += shield;
      this.state.message = `${player.name} protegeu ${target.name} com ${shield} de escudo.`;
    }
    this.record(this.state.message);
  }

  drawEffectCards(player, count) {
    const drawn = [];
    for (let index = 0; index < count; index += 1) {
      const before = new Set(player.hand.map((card) => card.uid));
      if (!this.drawHandCard(player)) break;
      const card = player.pendingDrawCard
        || player.hand.find((item) => !before.has(item.uid));
      if (card) drawn.push(card);
      if (player.pendingDrawCard) break;
    }
    return drawn;
  }

  // Sem UI de escolha: reorganiza o topo com heurística simples (Energia de
  // bioma sem fonte e criatura pagável primeiro), igual ao motor principal.
  scryTopCards(side, count) {
    const player = this.getPlayer(side);
    const top = player.deck.splice(Math.max(0, player.deck.length - count));
    const score = (card) => {
      if (card.type === ENERGY_CARD_TYPE && player.sources[card.produces] === 0) return 3;
      if (isCreatureCard(card) && canPay(player, card.cost)) return 2;
      if (card.type === ENERGY_CARD_TYPE) return 1;
      return 0;
    };
    top.sort((left, right) => score(left) - score(right));
    player.deck.push(...top);
    this.state.lastScry = top.map((card) => card.name);
    return top;
  }

  drawHandCard(player) {
    if (player.pendingDrawCard) return false;
    const card = player.deck.pop();
    if (!card) {
      player.lostByDeck = true;
      this.state.message = `${player.name} não conseguiu comprar: o baralho acabou.`;
      this.record(this.state.message);
      this.checkWinner();
      return false;
    }

    if (player.hand.length >= HAND_SIZE) {
      player.pendingDrawCard = card;
      if (player.side === "computer") {
        const discard = [...player.hand].sort((left, right) =>
          this.computerCardValue(left, player) - this.computerCardValue(right, player)
        )[0];
        this.discardForDraw(discard.uid, "computer");
      } else {
        this.state.message = `Sua mão está cheia. Descarte uma carta para receber ${card.name}.`;
        this.record(this.state.message);
      }
      return true;
    }

    player.hand.push(card);
    this.state.message = `${player.name} comprou ${card.name}.`;
    this.record(this.state.message);
    return true;
  }

  computerCardValue(card, player) {
    if (card.type === ENERGY_CARD_TYPE) {
      return player.sources[card.produces] < 3 ? 5 : 0;
    }
    if (isCreatureCard(card)) {
      const cost = ENERGY_KEYS.reduce((total, group) => total + (card.cost[group] || 0), card.cost.generic || 0);
      return card.attack + card.defense - cost;
    }
    return -1;
  }

  discardForDraw(uid, side = "player") {
    if (!this.state || this.state.ended || this.state.paused) return false;
    const player = this.getPlayer(side);
    const card = player.hand.find((item) => item.uid === uid);
    if (!card || !player.pendingDrawCard) return false;

    player.hand = player.hand.filter((item) => item.uid !== uid);
    player.graveyard.push(card);
    player.hand.push(player.pendingDrawCard);
    player.pendingDrawCard = null;
    player.drawIn = DRAW_INTERVAL_MS;
    this.state.message = `${player.name} descartou ${card.name} e recebeu uma nova carta.`;
    this.record(this.state.message);
    this.emit();
    return true;
  }

  updateHand(player, delta) {
    if (player.pendingDrawCard || player.lostByDeck) return;
    player.drawIn -= delta;
    if (player.drawIn > 0) return;
    if (this.drawHandCard(player) && !player.pendingDrawCard) player.drawIn = DRAW_INTERVAL_MS;
  }

  updateEnergy(player, delta) {
    ENERGY_KEYS.forEach((group) => {
      const sources = player.sources[group];
      if (sources <= 0 || player.energy[group] >= this.energyCapacity(player, group)) return;
      player.energyProgress[group] += (delta * sources) / ENERGY_RECHARGE_MS;
      while (player.energyProgress[group] >= 1 && player.energy[group] < this.energyCapacity(player, group)) {
        player.energy[group] += 1;
        player.energyProgress[group] -= 1;
      }
    });
  }

  computerPlay() {
    const computer = this.getPlayer("computer");
    const source = computer.hand.find((card) =>
      card.type === ENERGY_CARD_TYPE
      && computer.sources[card.produces] < 3
      && this.canPlayCard(card.uid, "computer")
    );
    if (source) {
      this.playCard(source.uid, "computer");
      return;
    }

    const creature = computer.hand
      .filter((card) => isCreatureCard(card) && this.canPlayCard(card.uid, "computer"))
      .sort((left, right) => {
        const leftCost = ENERGY_KEYS.reduce((total, group) => total + (left.cost[group] || 0), left.cost.generic || 0);
        const rightCost = ENERGY_KEYS.reduce((total, group) => total + (right.cost[group] || 0), right.cost.generic || 0);
        return (right.attack + right.defense - rightCost) - (left.attack + left.defense - leftCost);
      })[0];
    if (creature) {
      this.playCard(creature.uid, "computer");
      return;
    }

    const supportCard = computer.hand.find((card) =>
      (card.target || hasAbility(card, "draw") || hasAbility(card, "scry")
        || (card.type === "Fenômeno" && card.durationMs > 0))
      && this.canPlayCard(card.uid, "computer")
    );
    if (supportCard) {
      if (supportCard.target) {
        const targetSide = supportCard.target === "enemy" ? "player" : "computer";
        const targetPlayer = this.getPlayer(targetSide);
        const target = targetPlayer.creatures
          .filter((creature) => canBeTargetedBy(supportCard, creature))
          .sort((left, right) => {
          if (supportCard.type === "Efeito") return left.currentDefense - right.currentDefense;
          if (supportCard.type === "Acessório") {
            return (left.accessories || []).length - (right.accessories || []).length;
          }
          return left.currentDefense - right.currentDefense;
        })[0];
        if (target) this.playCard(supportCard.uid, "computer", target.uid);
      } else {
        this.playCard(supportCard.uid, "computer");
      }
    }
  }

  acquireTarget(creature, opponent) {
    if (creature.targetCreatureId) {
      const orderedTarget = opponent.creatures.find((item) => item.uid === creature.targetCreatureId);
      if (orderedTarget && canEngage(creature, orderedTarget)) return orderedTarget;
      creature.targetCreatureId = null;
    }
    return opponent.creatures
      .filter((target) =>
        canEngage(creature, target)
        // Medo do bicho: um bloqueador sozinho não intercepta.
        && canBlockMenace(opponent, creature)
        && Math.hypot(target.x - creature.x, target.y - creature.y) <= 68
      )
      .sort((left, right) =>
        Math.hypot(left.x - creature.x, left.y - creature.y)
        - Math.hypot(right.x - creature.x, right.y - creature.y)
      )[0] || null;
  }

  moveToward(creature, x, y, delta) {
    const dx = x - creature.x;
    const dy = y - creature.y;
    const distance = Math.hypot(dx, dy);
    if (distance <= 8) return true;
    const speedMultiplier = this.state.activePhenomena
      .filter((phenomenon) =>
        phenomenon.side !== creature.owner
        && phenomenon.card.abilities.some((ability) => ability.kind === "slowEnemy")
      )
      .reduce((multiplier, phenomenon) => {
        const slow = phenomenon.card.abilities
          .filter((ability) => ability.kind === "slowEnemy")
          .reduce((total, ability) => total + ability.value, 0);
        return multiplier * slow;
      }, 1);
    const movement = Math.min(distance, creature.speed * speedMultiplier * (delta / 1000));
    creature.x += (dx / distance) * movement;
    creature.y += (dy / distance) * movement;
    return distance - movement <= 8;
  }

  attackPower(creature) {
    return creature.attack
      + (creature.accessories || []).reduce((total, accessory) => total + (accessory.attackBonus || 0), 0)
      + creature.abilities
      .filter((ability) => ability.kind === "bonusAttack" && ability.trigger === "attack")
      .reduce((total, ability) => total + ability.value, 0);
  }

  damageCreature(attacker, defender, defenderPlayer, damage = this.attackPower(attacker)) {
    const shieldAbsorbed = Math.min(defender.shield, damage);
    defender.shield -= shieldAbsorbed;
    const remaining = damage - shieldAbsorbed;
    const overflow = Math.max(0, remaining - defender.currentDefense);
    defender.currentDefense = Math.max(0, defender.currentDefense - remaining);
    // Veneno certeiro: qualquer dano que atravesse o escudo é letal.
    if (hasAbility(attacker, "deathtouch") && remaining > 0) {
      defender.currentDefense = 0;
    }
    // Cura da mata: recupera Equilíbrio igual ao dano causado.
    if (hasAbility(attacker, "lifelink") && damage > 0) {
      this.getPlayer(attacker.owner).equilibrium += damage;
    }

    this.state.message = `${attacker.name} atingiu ${defender.name} com ${damage} de dano.`;
    this.record(this.state.message);

    let regenerated = false;
    let removed = false;
    if (defender.currentDefense <= 0) {
      if (defender.regenerationReady) {
        defender.regenerationReady = false;
        defender.currentDefense = defender.defense;
        defender.x = defender.spawnX ?? (defender.owner === "player" ? 100 : FIELD_WIDTH - 100);
        defender.y = defender.spawnY ?? FIELD_HEIGHT / 2;
        defender.targetX = null;
        defender.targetY = null;
        defender.targetCreatureId = null;
        defender.attackCooldown = ATTACK_INTERVAL_MS;
        defender.readyAt = this.state.elapsed + ATTACK_INTERVAL_MS;
        regenerated = true;
        this.record(`${defender.name} regenerou e recuou para perto do invocador.`);
      } else {
        defenderPlayer.creatures = defenderPlayer.creatures.filter((item) => item.uid !== defender.uid);
        defender.accessories = defender.accessories || [];
        defenderPlayer.graveyard.push(defender, ...defender.accessories);
        defender.accessories = [];
        if (this.state.selectedCreatureId === defender.uid) this.state.selectedCreatureId = null;
        removed = true;
        this.record(`${defender.name} saiu do campo.`);
      }
    }

    if (removed && hasAbility(attacker, "trample") && overflow > 0) {
      defenderPlayer.equilibrium = Math.max(0, defenderPlayer.equilibrium - overflow);
      this.state.message = `${attacker.name} atropelou ${defender.name}; ${overflow} de dano atingiu o Equilíbrio rival.`;
      this.record(this.state.message);
    }
    return { alive: !removed, removed, regenerated };
  }

  resolveClash(attacker, defender, attackerPlayer, defenderPlayer) {
    // Olho aberto: atacar não a deixa exposta; pode bloquear logo em seguida.
    attacker.attackCooldown = hasAbility(attacker, "vigilance") ? 0 : ATTACK_INTERVAL_MS;
    defender.attackCooldown = ATTACK_INTERVAL_MS;
    const attackerFirst = hasAbility(attacker, "firstStrike");
    const defenderFirst = hasAbility(defender, "firstStrike");

    if (attackerFirst && !defenderFirst) {
      const result = this.damageCreature(attacker, defender, defenderPlayer);
      if (result.alive && !result.regenerated && canEngage(defender, attacker)) {
        this.damageCreature(defender, attacker, attackerPlayer);
      }
      return;
    }
    if (defenderFirst && !attackerFirst) {
      const result = this.damageCreature(defender, attacker, attackerPlayer);
      if (result.alive && !result.regenerated && canEngage(attacker, defender)) {
        this.damageCreature(attacker, defender, defenderPlayer);
      }
      return;
    }

    const attackerDamage = this.attackPower(attacker);
    const defenderCanHit = canEngage(defender, attacker);
    const defenderDamage = defenderCanHit ? this.attackPower(defender) : 0;
    this.damageCreature(attacker, defender, defenderPlayer, attackerDamage);
    if (defenderCanHit) this.damageCreature(defender, attacker, attackerPlayer, defenderDamage);
  }

  updateCreature(creature, owner, opponent, delta) {
    if (!owner.creatures.includes(creature) || this.state.elapsed < creature.readyAt) return;
    if (creature.stunnedUntil && this.state.elapsed < creature.stunnedUntil) return;
    creature.attackCooldown = Math.max(0, creature.attackCooldown - delta);

    const target = this.acquireTarget(creature, opponent);
    if (isWall(creature) && !isAwakenedWall(creature)) {
      // Muralha se move por ordem e bloqueia, mas não marcha ao invocador.
      if (target) {
        const distance = Math.hypot(target.x - creature.x, target.y - creature.y);
        if (creature.targetCreatureId && distance > 42) {
          this.moveToward(creature, target.x, target.y, delta);
        } else if (distance <= 42 && creature.attackCooldown <= 0) {
          this.resolveClash(creature, target, owner, opponent);
        }
        return;
      }
      if (creature.targetX !== null && creature.targetY !== null) {
        if (this.moveToward(creature, creature.targetX, creature.targetY, delta)) {
          creature.targetX = null;
          creature.targetY = null;
        }
      }
      return;
    }

    if (target) {
      const distance = Math.hypot(target.x - creature.x, target.y - creature.y);
      if (distance > 42) this.moveToward(creature, target.x, target.y, delta);
      else if (creature.attackCooldown <= 0) this.resolveClash(creature, target, owner, opponent);
      return;
    }

    if (creature.targetX !== null && creature.targetY !== null) {
      if (this.moveToward(creature, creature.targetX, creature.targetY, delta)) {
        creature.targetX = null;
        creature.targetY = null;
      }
      return;
    }

    const baseX = creature.owner === "player" ? FIELD_WIDTH - 55 : 55;
    const baseY = FIELD_HEIGHT / 2;
    if (Math.hypot(baseX - creature.x, baseY - creature.y) > 44) {
      this.moveToward(creature, baseX, baseY, delta);
    } else if (creature.attackCooldown <= 0) {
      creature.attackCooldown = ATTACK_INTERVAL_MS;
      const damage = this.attackPower(creature);
      opponent.equilibrium = Math.max(0, opponent.equilibrium - damage);
      if (hasAbility(creature, "lifelink")) owner.equilibrium += damage;
      creature.x = creature.spawnX ?? (creature.owner === "player" ? 100 : FIELD_WIDTH - 100);
      creature.y = creature.spawnY ?? FIELD_HEIGHT / 2;
      creature.targetX = null;
      creature.targetY = null;
      creature.targetCreatureId = null;
      creature.readyAt = hasAbility(creature, "vigilance")
        ? this.state.elapsed
        : this.state.elapsed + ATTACK_INTERVAL_MS;
      this.state.message = `${creature.name} atingiu o Equilíbrio rival em ${damage} e recuou para se recuperar.`;
      this.record(this.state.message);
    }
  }

  checkWinner() {
    const player = this.getPlayer("player");
    const computer = this.getPlayer("computer");
    if (
      player.equilibrium > 0
      && computer.equilibrium > 0
      && !player.lostByDeck
      && !computer.lostByDeck
    ) return false;

    this.state.ended = true;
    this.state.paused = true;
    const playerLost = player.equilibrium <= 0 || player.lostByDeck;
    const computerLost = computer.equilibrium <= 0 || computer.lostByDeck;
    this.state.message = playerLost && computerLost
      ? "Empate: os dois invocadores perderam a batalha."
      : computerLost
        ? "Você venceu! A floresta está protegida."
        : "O computador venceu desta vez. Tente outra estratégia!";
    this.record(this.state.message);
    return true;
  }

  tick(delta) {
    if (!this.state || this.state.paused || this.state.ended) return;
    const frameDelta = Math.min(delta, 100);
    this.state.elapsed += frameDelta;
    this.state.activePhenomena = this.state.activePhenomena.filter((phenomenon) => {
      phenomenon.remainingMs = Math.max(0, phenomenon.remainingMs - frameDelta);
      if (phenomenon.remainingMs > 0) return true;
      this.getPlayer(phenomenon.side).discard.push(phenomenon.card);
      this.record(`${phenomenon.card.name} deixou de afetar o campo.`);
      return false;
    });

    Object.values(this.state.players).forEach((player) => {
      player.sourceCooldownIn = Math.max(0, player.sourceCooldownIn - frameDelta);
      this.updateEnergy(player, frameDelta);
      this.updateHand(player, frameDelta);
    });

    if (this.checkWinner()) {
      this.emit();
      return;
    }

    this.resolveCast();

    this.state.computerActionIn -= frameDelta;
    if (this.state.computerActionIn <= 0) {
      this.state.computerActionIn = COMPUTER_ACTION_MS;
      this.computerPlay();
    }

    const player = this.getPlayer("player");
    const computer = this.getPlayer("computer");
    [...player.creatures, ...computer.creatures].forEach((creature) => {
      const owner = creature.owner === "player" ? player : computer;
      const opponent = creature.owner === "player" ? computer : player;
      this.updateCreature(creature, owner, opponent, frameDelta);
    });

    if (this.checkWinner()) {
      this.emit();
      return;
    }

    this.state.uiRefreshIn += frameDelta;
    if (this.state.uiRefreshIn >= 250) {
      this.state.uiRefreshIn = 0;
      this.emit();
    }
  }
}

export { ENERGY_KEYS, BIOMES, DRAW_INTERVAL_MS, HAND_SIZE };
