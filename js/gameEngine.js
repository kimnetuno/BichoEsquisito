import { BIOMES, CARDS_BY_ID, ENERGY_CARD_TYPE, ENERGY_KEYS, INVOKERS, MIN_DECK_SIZE, STARTER_DECK, normalizeCard } from "./cards.js";
import { canPay, spendEnergy } from "./energy.js";

const OPENING_HAND_SIZE = 5;
const MAX_HAND_SIZE = 5;
const MAX_FIELD_SIZE = 3;
const PHASE_PAUSE = 1200;
const COMPUTER_PAUSE = 2000;
const TURN_PAUSE = 2200;
const PLAYER_TURN_IDLE_MS = 90000;
const BLOCKING_IDLE_MS = 15000;
const FIELD_WIDTH = 1120;
const FIELD_HEIGHT = 500;
const COMBAT_MOVE_SPEED = 50;
const SUMMONING_DELAY_MS = 1600;
const FORMATION_LANES = [
  { id: "upper", y: 165 },
  { id: "center", y: 250 },
  { id: "lower", y: 335 }
];

function createEnergyPool() {
  return Object.fromEntries(ENERGY_KEYS.map((key) => [key, 0]));
}

function shuffle(cards, random) {
  for (let index = cards.length - 1; index > 0; index -= 1) {
    const otherIndex = Math.floor(random() * (index + 1));
    [cards[index], cards[otherIndex]] = [cards[otherIndex], cards[index]];
  }
  return cards;
}

function createCard(template, uid) {
  const normalized = normalizeCard(template);
  return {
    ...normalized,
    uid,
    accessories: [],
    currentDefense: normalized.defense,
    shield: 0,
    canAttack: false,
    tapped: false,
    regenerationReady: false,
    summoningSicknessIn: 0,
    holdPosition: false,
    awakenedWall: false,
    stunnedTurns: 0,
    engagedWithUid: null,
    combatTargetX: null,
    combatTargetY: null,
    combatTargetUid: null
  };
}

function getDominantDeckBiome(deck) {
  const counts = new Map();
  deck.forEach((card) => {
    if (card.type === ENERGY_CARD_TYPE && card.produces) {
      counts.set(card.produces, (counts.get(card.produces) || 0) + 1);
    }
  });
  let bestBiome = "amazonia";
  let bestCount = -1;
  counts.forEach((count, biome) => {
    if (count > bestCount) {
      bestBiome = biome;
      bestCount = count;
    }
  });
  return bestBiome;
}

function createPlayer(id, name, deckIds = STARTER_DECK, random = Math.random, invokerId = null) {
  if (deckIds.length < MIN_DECK_SIZE) {
    throw new Error(`O baralho precisa ter pelo menos ${MIN_DECK_SIZE} cartas.`);
  }
  const deck = shuffle(deckIds.map((cardId, index) => {
    const template = CARDS_BY_ID.get(cardId);
    if (!template) throw new Error(`Carta não encontrada no catálogo: ${cardId}.`);
    return createCard(template, `${id}-${cardId}-${index}-${random().toString(36).slice(2, 8)}`);
  }), random);

  guaranteeOpeningCards(deck);
  const startingBiome = getDominantDeckBiome(deck);
  const invoker = INVOKERS[invokerId]
    || Object.values(INVOKERS).find((candidate) => candidate.biome === startingBiome)
    || INVOKERS.amazonia;
  return {
    id,
    name,
    invoker: { ...invoker },
    equilibrium: 20,
    deck,
    hand: [],
    creatures: [],
    energySources: [],
    graveyard: [],
    sources: createEnergyPool(),
    energy: createEnergyPool(),
    energySourcePlayedThisTurn: false,
    lostByDeck: false
  };
}

function isPlayableStarterPair(energyCard, creature) {
  return energyCard.type === ENERGY_CARD_TYPE
    && Boolean(energyCard.produces)
    && creature.type === "Criatura"
    && creature.biomes.includes(energyCard.produces)
    && (creature.cost.generic || 0) <= 1
    && (creature.cost[energyCard.produces] || 0) <= 1;
}

function guaranteeOpeningCards(deck) {
  const openingStart = deck.length - OPENING_HAND_SIZE;
  const guarantees = [
    (card) => card.type === ENERGY_CARD_TYPE,
    (card) => card.type === "Criatura"
  ];

  guarantees.forEach((matches) => {
    if (deck.slice(openingStart).some(matches)) return;

    const handIndex = deck.findIndex((card, index) => index >= openingStart && !matches(card));
    const deckIndex = deck.findIndex((card, index) => index < openingStart && matches(card));
    if (handIndex < 0 || deckIndex < 0) {
      throw new Error("Não foi possível preparar uma mão inicial jogável.");
    }
    [deck[handIndex], deck[deckIndex]] = [deck[deckIndex], deck[handIndex]];
  });

  const hasPlayablePair = deck.slice(openingStart).some((energyCard) =>
    deck.slice(openingStart).some((creature) => isPlayableStarterPair(energyCard, creature))
  );
  if (hasPlayablePair) return;

  const energyCard = deck.find((card) =>
    deck.some((creature) => isPlayableStarterPair(card, creature))
  );
  const creatureCard = energyCard && deck.find((card) => isPlayableStarterPair(energyCard, card));

  if (!energyCard || !creatureCard) {
    throw new Error("Não foi possível preparar uma criatura e sua fonte de energia inicial.");
  }

  let nextHandIndex = openingStart;
  [energyCard, creatureCard].forEach((card) => {
    const cardIndex = deck.indexOf(card);
    if (cardIndex < openingStart) {
      [deck[nextHandIndex], deck[cardIndex]] = [deck[cardIndex], deck[nextHandIndex]];
      nextHandIndex += 1;
    }
  });
}

function isCreatureCard(card) {
  return card.type === "Criatura" || card.type === "Muralha";
}

function removeFromHand(player, card) {
  player.hand = player.hand.filter((heldCard) => heldCard.uid !== card.uid);
}

function getComputerDiscardValue(card, player) {
  if (card.type === ENERGY_CARD_TYPE) {
    const sourceCount = player.energySources.filter((source) => source.produces === card.produces).length;
    const hasUnmetCreatureCost = player.hand.some((heldCard) =>
      isCreatureCard(heldCard)
      && heldCard.cost[card.produces] > sourceCount
    );
    return sourceCount > 0 ? 0 : hasUnmetCreatureCost ? 5 : 1;
  }
  if (isCreatureCard(card)) {
    const totalCost = ENERGY_KEYS.reduce((total, key) => total + (card.cost[key] || 0), card.cost.generic || 0);
    return (card.attack || 0) + (card.defense || 0) - totalCost;
  }
  return 2;
}

function hasAbility(card, kind) {
  return (card.abilities || []).some((ability) => ability.kind === kind);
}

function getAbilityValue(card, kind) {
  return (card.abilities || [])
    .filter((ability) => ability.kind === kind)
    .reduce((total, ability) => total + ability.value, 0);
}

function isFlying(creature) {
  return hasAbility(creature, "flying");
}

function canEngage(attacker, defender) {
  return !isFlying(defender) || isFlying(attacker) || hasAbility(attacker, "reach");
}

function isWall(creature) {
  return creature.type === "Muralha" || hasAbility(creature, "wall");
}

function isAwakenedWall(creature) {
  return isWall(creature) && Boolean(creature.awakenedWall);
}

// Muralha se move e bloqueia, mas só ataca o invocador rival se estiver
// despertada pelo encantamento Despertar da Muralha.
function canAttackInvoker(creature) {
  return !isWall(creature) || isAwakenedWall(creature);
}

function canBeTargetedBy(card, target, side) {
  if (!target) return false;
  if (card.targetKind === "wall" && !isWall(target)) return false;
  // Camuflagem: não pode ser alvo de Efeitos/Acessórios do rival.
  if (card.target === "enemy" && hasAbility(target, "hexproof")) return false;
  return true;
}

function eligibleBlockers(owner, attacker) {
  return owner.creatures.filter((creature) =>
    !creature.tapped
    && !creature.engagedWithUid
    && canEngage(creature, attacker));
}

// Medo do bicho: um bloqueador sozinho não basta. O motor resolve confrontos 1x1,
// então exigimos 2+ criaturas aptas a bloquear e o segundo bloqueador
// acompanha o confronto (fica virado), representando o bloqueio em dupla.
function canBlockMenace(owner, attacker) {
  if (!hasAbility(attacker, "menace")) return true;
  return eligibleBlockers(owner, attacker).length >= 2;
}

function getFormationLane(creature) {
  const y = Number.isFinite(creature.homeY) ? creature.homeY : creature.y;
  if (!Number.isFinite(y)) return null;
  return FORMATION_LANES.reduce((nearest, lane) =>
    Math.abs(lane.y - y) < Math.abs(nearest.y - y) ? lane : nearest
  );
}

function chooseFormationLane(creatures, blocker) {
  const occupied = new Set(creatures.map(getFormationLane).filter(Boolean).map((lane) => lane.id));
  const preferredLanes = blocker
    ? ["center", "upper", "lower"]
    : ["upper", "lower", "center"];
  return preferredLanes
    .map((id) => FORMATION_LANES.find((lane) => lane.id === id))
    .find((lane) => !occupied.has(lane.id));
}

export class GameEngine {
  constructor({ onUpdate = () => {}, onEffect = () => {}, random = Math.random } = {}) {
    this.onUpdate = onUpdate;
    this.onEffect = onEffect;
    this.random = random;
    this.state = null;
    this.timers = new Set();
    this.pausedActions = [];
    this.playerTurnTimeout = null;
    this.blockResolutionTimeout = null;
  }

  schedule(callback, delay) {
    return this.scheduleAction({ callback, remaining: delay, dueAt: 0, timer: null });
  }

  scheduleAction(action) {
    if (this.state && this.state.paused) {
      this.pausedActions.push(action);
      return action;
    }

    action.dueAt = Date.now() + action.remaining;
    action.timer = globalThis.setTimeout(() => {
      this.timers.delete(action);
      action.timer = null;
      action.remaining = 0;
      action.callback();
    }, action.remaining);
    if (typeof action.timer?.unref === "function") action.timer.unref();
    this.timers.add(action);
    return action;
  }

  cancelScheduledAction(action) {
    if (!action) return;
    if (action.timer !== null) globalThis.clearTimeout(action.timer);
    this.timers.delete(action);
    this.pausedActions = this.pausedActions.filter((scheduled) => scheduled !== action);
  }

  resetPlayerTurnTimeout() {
    if (!this.state || this.state.activeSide !== "player" || this.state.phase !== "main") return;
    this.cancelScheduledAction(this.playerTurnTimeout);
    this.playerTurnTimeout = null;
    this.state.turnDeadlineAt = null;
    // Primeira partida (tutorial): sem relógio. O jogador encerra quando quiser.
    if (this.state.tutorial) return;
    this.playerTurnTimeout = this.schedule(() => {
      this.playerTurnTimeout = null;
      if (!this.state || this.state.ended || this.state.activeSide !== "player"
        || this.state.phase !== "main") return;
      this.beginCombat();
      this.confirmAttackers();
      this.endPlayerTurn();
    }, PLAYER_TURN_IDLE_MS);
    this.state.turnDeadlineAt = this.playerTurnTimeout.dueAt || null;
  }

  // Botão "Encerrar turno": funciona na fase principal (passa pelo combate)
  // e na fase pós-combate, sem esperar o avanço automático.
  endTurn() {
    if (!this.state || this.state.ended || this.state.paused
      || this.state.activeSide !== "player"
      || !["main", "second-main"].includes(this.state.phase)
      || this.state.pendingScry || this.state.pendingDrawCard) return false;
    this.state.pendingTargetCardId = null;
    if (this.state.phase === "main") {
      this.beginCombat();
      this.confirmAttackers();
    }
    return this.endPlayerTurn();
  }

  recordCardPlayed(side, card) {
    if (!this.state.stats) return;
    this.state.stats[side].cardsPlayed += 1;
    if (isCreatureCard(card)) this.state.stats[side].creaturesSummoned += 1;
  }

  resetBlockResolutionTimeout() {
    if (!this.state || this.state.phase !== "blockers") return;
    this.cancelScheduledAction(this.blockResolutionTimeout);
    this.blockResolutionTimeout = this.schedule(() => {
      this.blockResolutionTimeout = null;
      this.confirmBlocks();
    }, BLOCKING_IDLE_MS);
  }

  cancelScheduledActions() {
    this.timers.forEach((action) => globalThis.clearTimeout(action.timer));
    this.timers.clear();
    this.pausedActions = [];
    this.playerTurnTimeout = null;
    this.blockResolutionTimeout = null;
  }

  togglePause() {
    if (!this.state || this.state.ended) return;

    this.state.paused = !this.state.paused;
    if (this.state.paused) {
      this.timers.forEach((action) => {
        globalThis.clearTimeout(action.timer);
        action.remaining = Math.max(0, action.dueAt - Date.now());
        action.timer = null;
        this.pausedActions.push(action);
      });
      this.timers.clear();
    } else {
      const actions = this.pausedActions.splice(0);
      actions.forEach((action) => this.scheduleAction(action));
    }

    this.state.message = this.state.paused ? "Partida pausada." : "Partida retomada.";
    this.emit();
  }

  emit() {
    this.onUpdate(this.state);
  }

  record(text) {
    this.state.history.unshift(text);
    this.state.history = this.state.history.slice(0, 10);
  }

  drawCard(player) {
    const card = this.takeCard(player);
    if (!card) return null;
    player.hand.push(card);
    return card;
  }

  takeCard(player) {
    return player.deck.pop() || null;
  }

  dealOpeningHand(player) {
    for (let count = 0; count < OPENING_HAND_SIZE; count += 1) {
      this.drawCard(player);
    }
  }

  startGame({
    playerDeck = STARTER_DECK,
    computerDeck = STARTER_DECK,
    playerInvoker = null,
    computerInvoker = null,
    allowMulligan = false,
    tutorial = false
  } = {}) {
    this.cancelScheduledActions();
    const player = createPlayer("player", "Você", playerDeck, this.random, playerInvoker);
    const computer = createPlayer("computer", "Computador", computerDeck, this.random, computerInvoker);
    this.dealOpeningHand(player);
    this.dealOpeningHand(computer);
    this.state = {
      players: { player, computer },
      activeSide: "player",
      turnNumber: 0,
      phase: "draw",
      paused: false,
      ended: false,
      message: "",
      history: [],
      elapsed: 0,
      uiRefreshIn: 0,
      attackers: [],
      selectedAttackers: [],
      blocks: {},
      selectedAttackerId: null,
      pendingTargetCardId: null,
      activePhenomena: [],
      pendingDrawCard: null,
      pendingDrawQueue: [],
      pendingDrawResumePhase: null,
      combatAnimation: null,
      selectedCreatureId: null,
      clashes: [],
      // Modo Duelo: trocar a mão inicial uma única vez, antes de jogar.
      mulliganAvailable: Boolean(allowMulligan),
      tutorial: Boolean(tutorial),
      turnIdleMs: PLAYER_TURN_IDLE_MS,
      turnDeadlineAt: null,
      pendingScry: null,
      stats: {
        player: { cardsPlayed: 0, creaturesSummoned: 0, damageDealt: 0 },
        computer: { cardsPlayed: 0, creaturesSummoned: 0, damageDealt: 0 }
      }
    };
    this.record("A batalha começou. Cada lado recebeu cinco cartas.");
    this.startTurn("player", false);
  }

  // Trocar a mão: embaralha a mão inicial de volta e compra outra, uma vez.
  swapOpeningHand() {
    if (!this.state || this.state.ended || this.state.paused
      || !this.state.mulliganAvailable
      || this.state.activeSide !== "player") return false;
    const player = this.getPlayer("player");
    if (player.creatures.length || player.energySources.length) return false;
    this.state.mulliganAvailable = false;
    player.deck.push(...player.hand);
    player.hand = [];
    shuffle(player.deck, this.random);
    guaranteeOpeningCards(player.deck);
    this.dealOpeningHand(player);
    this.state.message = "Você trocou a mão inicial. Boa sorte, protetor!";
    this.record("Você trocou a mão inicial uma vez.");
    this.emit();
    this.resetPlayerTurnTimeout();
    return true;
  }

  getPlayer(side) {
    return this.state.players[side];
  }

  getCreature(uid) {
    return Object.values(this.state.players)
      .flatMap((player) => player.creatures)
      .find((creature) => creature.uid === uid);
  }

  startTurn(side, draw = true) {
    if (!this.state || this.state.ended) return;
    const isInitialTurn = side === "player" && this.state.turnNumber === 0;
    if (this.state.activeSide === side && !isInitialTurn) return;
    this.cancelScheduledAction(this.playerTurnTimeout);
    this.playerTurnTimeout = null;
    this.cancelScheduledAction(this.blockResolutionTimeout);
    this.blockResolutionTimeout = null;
    if (this.resolvePendingClashes()) return;

    const player = this.getPlayer(side);
    player.energySourcePlayedThisTurn = false;
    ENERGY_KEYS.forEach((group) => {
      player.energy[group] = player.sources[group];
    });
    this.state.activeSide = side;
    if (side === "computer") this.state.mulliganAvailable = false;
    this.state.phase = "draw";
    this.state.pendingTargetCardId = null;
    this.state.pendingDrawCard = null;
    this.state.pendingDrawResumePhase = null;
    this.state.selectedAttackerId = null;
    this.state.selectedCreatureId = null;
    this.state.selectedAttackers = [];
    this.state.attackers = [];
    this.state.blocks = {};
    player.creatures.forEach((creature) => {
      if (creature.stunnedTurns > 0) {
        // Canto da Cigarra: fica sem agir durante este turno do dono.
        creature.stunnedTurns -= 1;
        creature.canAttack = false;
        creature.tapped = true;
        this.clearCreatureTarget(creature);
        return;
      }
      if (creature.summoningSicknessIn > 0) {
        creature.canAttack = false;
        creature.tapped = true;
        return;
      }
      creature.canAttack = true;
      creature.tapped = false;
      if (!Number.isFinite(creature.x)) creature.x = side === "player" ? 160 : FIELD_WIDTH - 160;
      if (!Number.isFinite(creature.y)) creature.y = FIELD_HEIGHT / 2;
      if (!Number.isFinite(creature.homeX)) creature.homeX = creature.x;
      if (!Number.isFinite(creature.homeY)) creature.homeY = creature.y;
      if (!creature.holdPosition
        && (!Number.isFinite(creature.combatTargetX) || !Number.isFinite(creature.combatTargetY))) {
        this.setCreatureBaseTarget(creature);
      }
    });
    this.refreshCombatAnimation();

    if (side === "player") this.state.turnNumber += 1;

    let drawText = "Sua mão inicial está pronta.";
    const drawnCard = draw ? this.takeCard(player) : null;
    if (draw && !drawnCard) {
      player.lostByDeck = true;
      drawText = "O baralho acabou; nenhuma carta foi comprada.";
      this.record(`${player.name} perdeu porque não havia cartas para comprar.`);
      if (this.checkWinner()) return;
    } else if (draw && player.hand.length >= MAX_HAND_SIZE && side === "player") {
      this.state.pendingDrawCard = drawnCard;
      this.state.pendingDrawResumePhase = "draw";
      this.state.phase = "discard";
      this.state.message = `Sua mão está cheia. Escolha uma carta para descartar e receber ${drawnCard.name}.`;
      this.record(`${player.name} comprou ${drawnCard.name}, mas precisa descartar uma carta para manter a mão em cinco.`);
      this.emit();
      return;
    } else if (draw && player.hand.length >= MAX_HAND_SIZE) {
      const discardedCard = [...player.hand]
        .sort((left, right) =>
          getComputerDiscardValue(left, player) - getComputerDiscardValue(right, player)
        )[0];
      if (!discardedCard) throw new Error("O computador precisa descartar uma carta para respeitar o limite da mão.");
      removeFromHand(player, discardedCard);
      player.graveyard.push(discardedCard);
      player.hand.push(drawnCard);
      drawText = `${player.name} comprou ${drawnCard.name} e descartou ${discardedCard.name} por limite de mão.`;
    } else if (draw) {
      player.hand.push(drawnCard);
      drawText = `${player.name} comprou ${drawnCard.name}.`;
    }

    const turnText = side === "player" ? "Sua vez" : "Agora é o turno do computador";
    this.state.message = `${turnText}. Fase de compra: ${drawText}`;
    this.record(`${player.name} iniciou o turno ${this.state.turnNumber}. ${drawText}`);
    this.emit();
    this.schedule(() => this.generateTurnEnergy(side), PHASE_PAUSE);
  }

  generateTurnEnergy(side) {
    if (!this.state || this.state.ended || this.state.activeSide !== side || this.state.phase !== "draw") return;
    const player = this.getPlayer(side);
    this.state.phase = "energy";
    this.state.message = `Fase de Energia: as fontes de ${player.name} estão renovadas para este turno.`;
    this.record(`${player.name} renovou as fontes de Energia para o turno.`);
    this.emit();
    this.schedule(() => this.beginMainPhase(side), PHASE_PAUSE);
  }

  beginMainPhase(side) {
    if (!this.state || this.state.ended || this.state.activeSide !== side || this.state.phase !== "energy") return;
    const turnText = side === "player" ? "Sua vez" : "Turno do computador";
    this.state.phase = "main";
    this.state.message = side === "player"
      ? this.playerMainPhaseMessage()
      : `${turnText}. Fase principal: jogue uma Energia, use-a e prepare sua estratégia.`;
    this.emit();
    if (side === "computer") {
      this.schedule(() => this.startComputerMain(), COMPUTER_PAUSE);
    } else {
      this.resetPlayerTurnTimeout();
    }
  }

  playerMainPhaseMessage() {
    if (this.state.tutorial && this.state.turnNumber <= 1) {
      return "Sua vez, sem pressa: baixe uma fonte de Energia e invoque um bicho. "
        + "Ele marcha sozinho pela trilha até o invocador rival — você não precisa clicar para atacar. "
        + "Quando terminar, toque em Encerrar turno.";
    }
    if (this.state.tutorial && this.state.turnNumber === 2) {
      return "Sua vez: bichos desvirados marcham sozinhos. Para defender, selecione um bicho seu "
        + "e clique numa criatura rival para interceptá-la; o confronto se resolve na virada do turno. "
        + "Toque em Encerrar turno quando terminar.";
    }
    if (this.state.tutorial) {
      return "Sua vez, sem relógio nesta primeira partida: jogue cartas, dê ordens de interceptação "
        + "e toque em Encerrar turno quando terminar.";
    }
    return "Sua vez. Jogue cartas e dê ordens; toque em Encerrar turno quando terminar "
      + "(o turno também avança sozinho após 90 segundos sem ações).";
  }

  canPlayCard(uid) {
    return this.canPlayReason(uid) === null;
  }

  // Motivo legível de a carta estar desabilitada (null = pode jogar).
  canPlayReason(uid) {
    if (!this.state || this.state.ended) return "A partida terminou.";
    if (this.state.paused) return "A partida está pausada.";
    if (this.state.pendingScry) return "Escolha primeiro uma carta das Raízes que Escutam.";
    if (this.state.activeSide !== "player") return "Espere o turno do computador terminar.";
    if (!["main", "second-main"].includes(this.state.phase)) {
      return this.state.phase === "discard"
        ? "Escolha uma carta para descartar primeiro."
        : "Espere a sua fase principal.";
    }
    if (this.state.pendingTargetCardId && this.state.pendingTargetCardId !== uid) {
      return "Escolha o alvo da carta selecionada ou clique nela de novo para cancelar.";
    }
    const player = this.getPlayer("player");
    const card = player.hand.find((heldCard) => heldCard.uid === uid);
    if (!card) return "Esta carta não está na sua mão.";
    if (card.type === ENERGY_CARD_TYPE) {
      return player.energySourcePlayedThisTurn
        ? "Você já baixou uma fonte de Energia neste turno."
        : null;
    }
    if (isCreatureCard(card) && player.creatures.length >= MAX_FIELD_SIZE) {
      return `Campo cheio (${player.creatures.length}/${MAX_FIELD_SIZE} bichos). `
        + "Espere um bicho sair de campo para invocar outro.";
    }
    if (!canPay(player, card.cost)) {
      const missing = [];
      ENERGY_KEYS.forEach((key) => {
        const deficit = (card.cost[key] || 0) - player.energy[key];
        if (deficit > 0) {
          missing.push(`${deficit} semente${deficit > 1 ? "s" : ""} de ${BIOMES[key].label}`);
        }
      });
      const totalCost = ENERGY_KEYS.reduce(
        (total, key) => total + (card.cost[key] || 0), card.cost.generic || 0);
      const totalEnergy = ENERGY_KEYS.reduce((total, key) => total + player.energy[key], 0);
      if (totalEnergy < totalCost) {
        missing.push(`${totalCost - totalEnergy} Energia no total`);
      }
      return `Falta ${missing.join(" e ")} para jogar ${card.name}.`;
    }
    if (card.target === "ally"
      && !player.creatures.some((creature) => canBeTargetedBy(card, creature, "player"))) {
      return card.targetKind === "wall"
        ? "Precisa de uma Muralha sua em campo."
        : "Precisa de uma criatura sua em campo.";
    }
    if (card.target === "enemy"
      && !this.getPlayer("computer").creatures
        .some((creature) => canBeTargetedBy(card, creature, "player"))) {
      return "Precisa de uma criatura rival em campo.";
    }
    if (hasAbility(card, "draw") || hasAbility(card, "scry")) return null;
    if (card.type === "Fenômeno" && card.durationMs > 0) {
      return this.state.activePhenomena.some((phenomenon) => phenomenon.card.id === card.id)
        ? "Este fenômeno já está ativo no campo."
        : null;
    }
    if (isCreatureCard(card) || card.target) return null;
    return "Esta carta não pode ser jogada agora.";
  }

  playCard(uid) {
    if (!this.state || this.state.ended || this.state.paused
      || this.state.activeSide !== "player"
      || !["main", "second-main"].includes(this.state.phase)) return false;
    if (this.state.pendingTargetCardId === uid) {
      this.state.pendingTargetCardId = null;
      this.state.message = "A escolha do alvo foi cancelada.";
      this.emit();
      this.resetPlayerTurnTimeout();
      return true;
    }
    if (!this.canPlayCard(uid)) return false;
    const player = this.getPlayer("player");
    const card = player.hand.find((heldCard) => heldCard.uid === uid);
    if (card.target) {
      this.state.pendingTargetCardId = uid;
      const targetDescription = card.target === "enemy" ? "rival" : "aliada";
      this.state.message = `${card.name}: escolha uma criatura ${targetDescription} como alvo.`;
      this.emit();
      this.resetPlayerTurnTimeout();
      return true;
    }
    return this.playCardForSide("player", card);
  }

  discardForDraw(uid) {
    if (!this.state || this.state.ended || this.state.paused
      || this.state.activeSide !== "player" || this.state.phase !== "discard"
      || !this.state.pendingDrawCard) return false;

    const player = this.getPlayer("player");
    const discardedCard = player.hand.find((card) => card.uid === uid);
    if (!discardedCard) return false;

    removeFromHand(player, discardedCard);
    player.graveyard.push(discardedCard);
    const drawnCard = this.state.pendingDrawCard;
    const resumePhase = this.state.pendingDrawResumePhase || "draw";
    player.hand.push(drawnCard);
    this.state.pendingDrawCard = null;
    this.state.pendingDrawResumePhase = null;
    this.state.message = `Você descartou ${discardedCard.name} e colocou ${drawnCard.name} na mão.`;
    this.record(this.state.message);
    if (this.state.pendingDrawQueue?.length) {
      this.state.pendingDrawCard = this.state.pendingDrawQueue.shift();
      this.state.pendingDrawResumePhase = resumePhase;
      this.state.phase = "discard";
      this.state.message += ` Escolha outra carta para descartar e receber ${this.state.pendingDrawCard.name}.`;
      this.emit();
      return true;
    }
    this.state.phase = resumePhase;
    this.emit();
    if (resumePhase === "draw") this.schedule(() => this.generateTurnEnergy("player"), PHASE_PAUSE);
    else this.resetPlayerTurnTimeout();
    return true;
  }

  // Compra por efeito (Chuva de Sementes, Raízes que Escutam), respeitando
  // o limite de cinco cartas na mão com o mesmo fluxo de descarte da compra.
  drawEffectCards(side, count) {
    const player = this.getPlayer(side);
    const drawn = [];
    for (let index = 0; index < count; index += 1) {
      const card = this.takeCard(player);
      if (!card) {
        player.lostByDeck = true;
        this.record(`${player.name} perdeu porque não havia cartas para comprar.`);
        this.checkWinner();
        break;
      }
      drawn.push(card);
      if (player.hand.length < MAX_HAND_SIZE) {
        player.hand.push(card);
      } else if (side === "player") {
        if (!this.state.pendingDrawCard) {
          this.state.pendingDrawCard = card;
          this.state.pendingDrawResumePhase = this.state.phase;
          this.state.phase = "discard";
        } else {
          this.state.pendingDrawQueue.push(card);
        }
      } else {
        const discardedCard = [...player.hand]
          .sort((left, right) =>
            getComputerDiscardValue(left, player) - getComputerDiscardValue(right, player)
          )[0];
        removeFromHand(player, discardedCard);
        player.graveyard.push(discardedCard);
        player.hand.push(card);
      }
    }
    return drawn;
  }

  // Raízes que Escutam: sem UI de escolha, o motor reorganiza o topo com uma
  // heurística simples e documentada — a carta mais útil agora fica no topo:
  // Energia de bioma sem fonte, depois criatura pagável, depois o resto.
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

  // Resolve a escolha das Raízes que Escutam: compra a carta escolhida e
  // devolve as outras ao topo, na ordem em que foram mostradas.
  resolveScry(uid) {
    if (!this.state || this.state.paused || this.state.ended || !this.state.pendingScry) {
      return false;
    }
    const player = this.getPlayer("player");
    const seen = this.state.pendingScry.cards;
    const chosen = seen.find((card) => card.uid === uid);
    if (!chosen) return false;
    const remaining = seen.filter((card) => card.uid !== uid);
    player.deck.push(...[...remaining].reverse());
    const cardName = this.state.pendingScry.cardName;
    this.state.pendingScry = null;
    if (player.hand.length >= MAX_HAND_SIZE) {
      this.state.pendingDrawCard = chosen;
      this.state.pendingDrawResumePhase = this.state.phase;
      this.state.phase = "discard";
      this.state.message = `${cardName}: você escolheu ${chosen.name}, mas a mão está cheia. `
        + "Escolha uma carta para descartar e recebê-la.";
    } else {
      player.hand.push(chosen);
      this.state.message = `${cardName}: você olhou ${seen.map((item) => item.name).join(", ")} `
        + `e comprou ${chosen.name}.`;
    }
    this.record(this.state.message);
    this.emit();
    if (this.state.phase !== "discard") this.resetPlayerTurnTimeout();
    return true;
  }

  playCardForSide(side, card, targetUid = null) {
    if (side === "player") this.state.mulliganAvailable = false;
    const player = this.getPlayer(side);
    if (card.type === ENERGY_CARD_TYPE) {
      if (player.energySourcePlayedThisTurn) return false;
      player.energySources.push(card);
      player.sources[card.produces] += 1;
      player.energy[card.produces] = Math.min(
        player.sources[card.produces],
        player.energy[card.produces] + 1
      );
      player.energySourcePlayedThisTurn = true;
      removeFromHand(player, card);
      this.recordCardPlayed(side, card);
      this.state.message = `${player.name} jogou ${card.name} e recebeu 1 Energia ${BIOMES[card.produces].label}.`;
      this.record(`${this.state.message} Uma fonte de Energia pode ser jogada por turno.`);
      this.onEffect("leaves");
      this.emit();
      if (side === "player") this.resetPlayerTurnTimeout();
      return true;
    }

    if (card.target) {
      const targetSide = card.target === "enemy"
        ? side === "player" ? "computer" : "player"
        : side;
      const targetPlayer = this.getPlayer(targetSide);
      const target = targetPlayer.creatures.find((creature) => creature.uid === targetUid);
      if (!target || !canPay(player, card.cost)) return false;
      if (!canBeTargetedBy(card, target, side)) {
        this.state.message = card.targetKind === "wall"
          ? `${card.name} só pode ser aplicado numa Muralha aliada.`
          : `${target.name} tem Camuflagem e não pode ser alvo de Efeitos nem de Acessórios do rival.`;
        this.emit();
        return false;
      }

      spendEnergy(player, card.cost);
      removeFromHand(player, card);
      this.recordCardPlayed(side, card);
      card.owner = side;

      if (card.type === "Acessório") {
        target.accessories = target.accessories || [];
        target.accessories.push(card);
        this.state.message = `${target.name} foi equipado com ${card.name}.`;
      } else if (hasAbility(card, "awakenWall")) {
        target.awakenedWall = true;
        target.accessories = target.accessories || [];
        target.accessories.push(card);
        if (!target.tapped && !target.engagedWithUid && !target.holdPosition) {
          this.setCreatureBaseTarget(target);
        }
        this.state.message = `${target.name} despertou: agora pode atacar o invocador rival.`;
      } else if (hasAbility(card, "bounce")) {
        targetPlayer.creatures = targetPlayer.creatures
          .filter((creature) => creature.uid !== target.uid);
        target.accessories = target.accessories || [];
        targetPlayer.graveyard.push(...target.accessories);
        target.accessories = [];
        target.currentDefense = target.defense;
        target.shield = 0;
        target.tapped = false;
        target.canAttack = false;
        target.awakenedWall = false;
        target.stunnedTurns = 0;
        target.engagedWithUid = null;
        this.clearCreatureTarget(target);
        Object.values(this.state.players).forEach((owner) => {
          owner.creatures.forEach((ally) => {
            if (ally.engagedWithUid === target.uid) {
              ally.engagedWithUid = null;
              ally.tapped = true;
              ally.canAttack = false;
            }
            if (ally.combatTargetUid === target.uid) this.setCreatureBaseTarget(ally);
          });
        });
        this.state.clashes = this.state.clashes.filter((clash) =>
          clash.playerUid !== target.uid && clash.computerUid !== target.uid
        );
        Object.keys(this.state.blocks || {}).forEach((attackerUid) => {
          if (attackerUid === target.uid || this.state.blocks[attackerUid] === target.uid) {
            delete this.state.blocks[attackerUid];
          }
        });
        if (this.state.selectedCreatureId === target.uid) this.state.selectedCreatureId = null;
        targetPlayer.hand.push(target);
        player.graveyard.push(card);
        this.state.message = `${card.name} devolveu ${target.name} para a mão de ${targetPlayer.name}.`;
      } else if (hasAbility(card, "stun")) {
        target.stunnedTurns = Math.max(target.stunnedTurns || 0, 1);
        target.tapped = true;
        target.canAttack = false;
        this.clearCreatureTarget(target);
        player.graveyard.push(card);
        this.state.message = `${card.name} atordoou ${target.name}; ela fica sem agir até o fim do próximo turno de ${targetPlayer.name}.`;
      } else if (card.type === "Efeito") {
        const damage = getAbilityValue(card, "damage");
        const shield = getAbilityValue(card, "shield");
        if (damage > 0) {
          applyDamage(target, damage);
        }
        if (damage > 0 && target.currentDefense <= 0 && target.regenerationReady) {
          const opponent = this.getCreature(target.engagedWithUid);
          target.currentDefense = target.defense;
          target.regenerationReady = false;
          target.tapped = true;
          target.canAttack = false;
          target.x = Number.isFinite(target.homeX)
            ? target.homeX
            : target.owner === "player" ? 160 : FIELD_WIDTH - 160;
          target.y = Number.isFinite(target.homeY) ? target.homeY : FIELD_HEIGHT / 2;
          target.engagedWithUid = null;
          this.clearCreatureTarget(target);
          if (opponent) {
            opponent.engagedWithUid = null;
            opponent.tapped = true;
            opponent.canAttack = false;
            this.clearCreatureTarget(opponent);
          }
          if (this.state.selectedCreatureId === target.uid) this.state.selectedCreatureId = null;
          this.state.clashes = this.state.clashes.filter((clash) =>
            clash.playerUid !== target.uid && clash.computerUid !== target.uid
          );
          this.state.message = `${card.name} causou ${damage} de dano, mas ${target.name} regenerou.`;
        } else if (damage > 0 && target.currentDefense <= 0) {
          this.defeatCreature(targetPlayer, target);
          this.state.message = `${card.name} causou ${damage} de dano e derrotou ${target.name}.`;
        } else if (shield > 0) {
          target.shield += shield;
          this.state.message = `${card.name} protegeu ${target.name} com ${shield} de escudo.`;
        } else {
          this.state.message = `${card.name} causou ${damage} de dano a ${target.name}.`;
        }
        player.graveyard.push(card);
      } else {
        target.shield += getAbilityValue(card, "shield");
        player.graveyard.push(card);
        this.state.message = `${card.name} protegeu ${target.name} com ${getAbilityValue(card, "shield")} de escudo.`;
      }

      this.record(this.state.message);
      this.refreshCombatAnimation();
      this.onEffect("spell", { side, targetUid: target.uid });
      this.emit();
      if (side === "player") this.resetPlayerTurnTimeout();
      return true;
    }

    if (hasAbility(card, "draw") || hasAbility(card, "scry")) {
      if (!canPay(player, card.cost)) return false;
      spendEnergy(player, card.cost);
      removeFromHand(player, card);
      player.graveyard.push(card);
      this.recordCardPlayed(side, card);
      if (hasAbility(card, "scry") && side === "player") {
        // Escolha do jogador: olhar o topo e decidir qual carta comprar.
        const count = getAbilityValue(card, "scry") || 3;
        const top = player.deck.splice(Math.max(0, player.deck.length - count));
        const seen = [...top].reverse(); // ordem de compra (topo primeiro)
        this.state.pendingScry = { cardName: card.name, cards: seen };
        this.state.lastScry = seen.map((item) => item.name);
        this.state.message = seen.length
          ? `${card.name}: olhe as ${seen.length} cartas do topo do seu baralho `
            + `(${seen.map((item) => item.name).join(", ")}) e escolha qual comprar. `
            + "As outras voltam para o topo na ordem mostrada."
          : `${card.name}: seu baralho está vazio, nenhuma carta para olhar.`;
        if (!seen.length) {
          player.lostByDeck = true;
          this.checkWinner();
        }
        this.record(this.state.message);
        this.onEffect("spell", { side });
        this.emit();
        return true;
      }
      if (hasAbility(card, "scry")) {
        const seen = this.scryTopCards(side, getAbilityValue(card, "scry") || 3);
        const drawn = this.drawEffectCards(side, 1);
        this.state.message = `${card.name}: ${player.name} olhou ${seen.map((item) => item.name).join(", ")}`
          + (drawn.length ? ` e comprou ${drawn[0].name}.` : ".");
      } else {
        const drawn = this.drawEffectCards(side, getAbilityValue(card, "draw") || 2);
        this.state.message = `${card.name}: ${player.name} comprou ${drawn.map((item) => item.name).join(" e ") || "nenhuma carta"}.`;
      }
      this.record(this.state.message);
      this.onEffect("spell", { side });
      this.emit();
      if (side === "player" && this.state.phase !== "discard") this.resetPlayerTurnTimeout();
      return true;
    }

    if (card.type === "Fenômeno" && card.durationMs > 0) {
      if (!canPay(player, card.cost)
        || this.state.activePhenomena.some((phenomenon) => phenomenon.card.id === card.id)) return false;

      spendEnergy(player, card.cost);
      removeFromHand(player, card);
      this.recordCardPlayed(side, card);
      this.state.activePhenomena.push({
        card,
        side,
        remainingMs: card.durationMs
      });
      this.state.message = `${card.name} alterou o campo por ${Math.ceil(card.durationMs / 1000)} segundos.`;
      this.record(this.state.message);
      this.onEffect("spell", { side });
      this.emit();
      if (side === "player") this.resetPlayerTurnTimeout();
      return true;
    }

    if (!isCreatureCard(card) || player.creatures.length >= MAX_FIELD_SIZE || !canPay(player, card.cost)) {
      return false;
    }
    spendEnergy(player, card.cost);
    removeFromHand(player, card);
    this.recordCardPlayed(side, card);

    const hasHaste = hasAbility(card, "haste");
    card.canAttack = hasHaste;
    card.tapped = !hasHaste;
    card.summoningSicknessIn = hasHaste ? 0 : SUMMONING_DELAY_MS;
    card.owner = side;
    const blocker = isWall(card);
    const lane = chooseFormationLane(player.creatures, blocker);
    if (!lane) throw new Error("Não há espaço livre na formação para posicionar a criatura.");
    if (blocker) {
      const wallIndex = player.creatures.filter((creature) => isWall(creature)).length;
      const wallOffset = 250 + wallIndex * 48;
      card.x = side === "player" ? wallOffset : FIELD_WIDTH - wallOffset;
      card.y = lane.y;
    } else {
      card.x = side === "player" ? 160 : FIELD_WIDTH - 160;
      card.y = lane.y;
    }
    card.homeX = card.x;
    card.homeY = card.y;
    card.combatTargetX = null;
    card.combatTargetY = null;
    card.combatTargetUid = null;
    if (hasAbility(card, "shield")) card.shield += getAbilityValue(card, "shield");
    player.creatures.push(card);
    this.refreshCombatAnimation();
    this.state.message = isWall(card)
      ? `${player.name} posicionou ${card.name} no corredor de avanço; ela pode se mover e bloquear, mas não ataca o invocador rival.`
      : hasHaste
        ? `${player.name} invocou ${card.name} com Sai correndo: ela já pode avançar e atacar neste turno.`
        : `${player.name} invocou ${card.name}. Ela ficará virada por alguns instantes antes de avançar.`;
    this.record(`${this.state.message} ${card.description}`);
    this.onEffect("spark");
    this.emit();
    if (side === "player") this.resetPlayerTurnTimeout();
    return true;
  }

  resolveTargetedCard(targetUid) {
    if (!this.state || this.state.paused
      || !["main", "second-main"].includes(this.state.phase)
      || !this.state.pendingTargetCardId) return false;
    const player = this.getPlayer("player");
    const card = player.hand.find((heldCard) => heldCard.uid === this.state.pendingTargetCardId);
    if (!card || !card.target) return false;

    const played = this.playCardForSide("player", card, targetUid);
    if (played) {
      this.state.pendingTargetCardId = null;
      this.emit();
    }
    return played;
  }

  resolvePhenomenon(targetUid) {
    return this.resolveTargetedCard(targetUid);
  }

  defeatCreature(owner, creature) {
    owner.creatures = owner.creatures.filter((item) => item.uid !== creature.uid);
    creature.accessories = creature.accessories || [];
    owner.graveyard.push(creature, ...creature.accessories);
    creature.accessories = [];
    if (this.state.selectedCreatureId === creature.uid) this.state.selectedCreatureId = null;
    Object.values(this.state.players).forEach((player) => {
      player.creatures.forEach((ally) => {
        if (ally.combatTargetUid === creature.uid) this.setCreatureBaseTarget(ally);
        if (ally.engagedWithUid === creature.uid) {
          ally.engagedWithUid = null;
          ally.tapped = true;
          ally.canAttack = false;
        }
      });
    });
    this.state.clashes = this.state.clashes.filter((clash) =>
      clash.playerUid !== creature.uid && clash.computerUid !== creature.uid
    );
    this.record(`${creature.name} foi derrotada e foi para o cemitério.`);
    this.refreshCombatAnimation();
  }

  beginCombat() {
    if (!this.state || this.state.ended || this.state.paused
      || this.state.activeSide !== "player" || this.state.phase !== "main") return;
    this.state.phase = "attackers";
    this.state.pendingTargetCardId = null;
    this.state.selectedAttackers = [];
    this.state.selectedCreatureId = null;
    this.state.message = "Combate: suas criaturas já avançam. Selecione uma delas e uma rival para redirecioná-la.";
    this.emit();
  }

  toggleAttacker(uid) {
    if (!this.state || this.state.paused || this.state.phase !== "attackers"
      || this.state.activeSide !== "player") return false;
    return this.selectCreatureForOrder(uid);
  }

  selectCreatureForOrder(uid) {
    if (!this.state || this.state.paused || this.state.ended) return false;
    const creature = this.getPlayer("player").creatures.find((item) => item.uid === uid);
    if (!creature) return false;
    const canRegenerate = hasAbility(creature, "regeneration") && !creature.regenerationReady;
    if (creature.engagedWithUid && !canRegenerate) {
      this.state.message = `${creature.name} está lutando e só poderá receber uma ordem após a virada do turno.`;
      this.emit();
      return false;
    }
    if (creature.tapped && !canRegenerate) {
      this.state.message = `${creature.name} está virada e não pode receber uma nova ordem agora.`;
      this.emit();
      return false;
    }

    this.state.selectedCreatureId = this.state.selectedCreatureId === uid ? null : uid;
    this.state.message = this.state.selectedCreatureId
      ? canRegenerate
        ? `${creature.name} selecionada. Você pode ativar a regeneração antes que ela sofra dano letal.`
        : `${creature.name} selecionada. Clique numa rival para interceptá-la ou num espaço vazio para mover e manter posição.`
      : "Ordem manual cancelada.";
    this.emit();
    this.resetPlayerTurnTimeout();
    return true;
  }

  activateRegeneration(uid) {
    if (!this.state || this.state.paused || this.state.ended) return false;
    const creature = this.getPlayer("player").creatures.find((item) => item.uid === uid);
    if (!creature || !hasAbility(creature, "regeneration") || creature.regenerationReady) return false;
    creature.regenerationReady = true;
    this.state.message = `${creature.name} preparou a regeneração.`;
    this.record(this.state.message);
    this.emit();
    this.resetPlayerTurnTimeout();
    return true;
  }

  commandSelectedCreature(targetUid) {
    if (!this.state || this.state.paused || this.state.ended || !this.state.selectedCreatureId) return false;
    const creature = this.getPlayer("player").creatures
      .find((item) => item.uid === this.state.selectedCreatureId);
    const target = this.getPlayer("computer").creatures
      .find((item) => item.uid === targetUid);
    if (!creature || !target || creature.tapped || creature.engagedWithUid) return false;
    if (!canEngage(creature, target)) {
      this.state.message = `${creature.name} não pode interceptar uma criatura voadora sem Voar ou Alcance.`;
      this.emit();
      return false;
    }

    creature.holdPosition = false;
    this.setCreatureTarget(creature, target.x, target.y, target.uid);
    this.state.selectedCreatureId = null;
    this.state.message = `${creature.name} foi redirecionada em linha reta para ${target.name}.`;
    this.record(this.state.message);
    this.refreshCombatAnimation();
    this.emit();
    this.resetPlayerTurnTimeout();
    return true;
  }

  commandSelectedCreatureToPoint(x, y) {
    if (!this.state || this.state.paused || this.state.ended || !this.state.selectedCreatureId) return false;
    const creature = this.getPlayer("player").creatures
      .find((item) => item.uid === this.state.selectedCreatureId);
    if (!creature || creature.tapped || creature.engagedWithUid) return false;

    const targetX = Math.min(Math.max(x, 70), FIELD_WIDTH - 70);
    const targetY = Math.min(Math.max(y, 55), FIELD_HEIGHT - 55);
    creature.holdPosition = true;
    this.setCreatureTarget(creature, targetX, targetY);
    this.state.selectedCreatureId = null;
    this.state.message = `${creature.name} recebeu uma ordem de movimento para o ponto escolhido.`;
    this.record(this.state.message);
    this.refreshCombatAnimation();
    this.emit();
    this.resetPlayerTurnTimeout();
    return true;
  }

  confirmAttackers() {
    if (!this.state || this.state.paused || this.state.phase !== "attackers" || this.state.activeSide !== "player") return;
    this.cancelScheduledAction(this.playerTurnTimeout);
    this.playerTurnTimeout = null;
    this.assignComputerDefenders();
    this.state.attackers = [];
    this.state.selectedAttackers = [];
    this.state.selectedCreatureId = null;
    this.state.phase = "second-main";
    this.state.message = "As ordens de combate foram concluídas. As criaturas continuam avançando em tempo real.";
    this.emit();
  }

  assignComputerDefenders() {
    if (!this.state) return;
    const computer = this.getPlayer("computer");
    const player = this.getPlayer("player");
    const playerThreats = player.creatures
      .filter((creature) => !creature.tapped && !creature.engagedWithUid && canAttackInvoker(creature))
      .sort((left, right) =>
        (right.attack + right.currentDefense) - (left.attack + left.currentDefense));
    const availableDefenders = computer.creatures
      .filter((creature) => !creature.tapped && !creature.engagedWithUid);

    playerThreats.forEach((attacker) => {
      if (!canBlockMenace(computer, attacker)) return;
      const defender = availableDefenders.find((creature) =>
        canEngage(creature, attacker)
        && !Object.values(this.state.blocks).includes(creature.uid));
      if (!defender) return;
      this.state.blocks[attacker.uid] = defender.uid;
      defender.holdPosition = false;
      this.setCreatureTarget(defender, attacker.x, attacker.y, attacker.uid);
      if (hasAbility(attacker, "menace")) {
        const support = availableDefenders.find((creature) =>
          creature.uid !== defender.uid
          && canEngage(creature, attacker)
          && !Object.values(this.state.blocks).includes(creature.uid));
        if (support) {
          support.holdPosition = false;
          support.menaceSupportFor = attacker.uid;
          this.setCreatureTarget(support, attacker.x, attacker.y, attacker.uid);
        }
      }
    });
    this.refreshCombatAnimation();
  }

  selectAttackerToBlock(uid) {
    if (!this.state || this.state.paused || this.state.phase !== "blockers" || this.state.activeSide !== "computer") return;
    if (!this.state.attackers.includes(uid)) return;
    const attacker = this.getPlayer("computer").creatures.find((creature) => creature.uid === uid);
    if (!attacker || attacker.tapped || attacker.engagedWithUid) {
      this.state.message = "Essa criatura já não está avançando e não precisa ser bloqueada.";
      this.emit();
      return;
    }
    this.state.selectedAttackerId = uid;
    this.state.message = "Agora clique em uma criatura sua desvirada para redirecioná-la contra essa rival.";
    this.emit();
    this.resetBlockResolutionTimeout();
  }

  assignBlocker(blockerUid) {
    if (!this.state || this.state.paused || this.state.phase !== "blockers" || this.state.activeSide !== "computer") return;
    const player = this.getPlayer("player");
    const blocker = player.creatures.find((creature) => creature.uid === blockerUid);
    const attackerId = this.state.selectedAttackerId;
    if (!blocker || !attackerId) return;
    if (blocker.tapped || blocker.engagedWithUid) {
      this.state.message = `${blocker.name} está virada ou em combate e não pode bloquear agora.`;
      this.emit();
      return;
    }
    const attacker = this.getPlayer("computer").creatures.find((creature) => creature.uid === attackerId);
    if (!attacker || attacker.tapped || attacker.engagedWithUid) {
      this.state.message = "Essa criatura rival já não está avançando.";
      this.state.selectedAttackerId = null;
      this.emit();
      return;
    }
    if (!canEngage(blocker, attacker)) {
      this.state.message = `${blocker.name} não pode bloquear uma criatura voadora sem Voar ou Alcance.`;
      this.emit();
      return;
    }
    if (!canBlockMenace(player, attacker)) {
      this.state.message = `${attacker.name} tem Medo do bicho: um bloqueador sozinho não basta, são necessárias duas ou mais criaturas.`;
      this.emit();
      return;
    }
    this.state.blocks[attackerId] = blockerUid;
    blocker.holdPosition = false;
    this.setCreatureTarget(blocker, attacker.x, attacker.y, attacker.uid);
    if (hasAbility(attacker, "menace")) {
      const support = eligibleBlockers(player, attacker)
        .find((creature) => creature.uid !== blockerUid);
      if (support) {
        support.holdPosition = false;
        support.menaceSupportFor = attacker.uid;
        this.setCreatureTarget(support, attacker.x, attacker.y, attacker.uid);
      }
    }
    this.state.selectedAttackerId = null;
    this.state.message = `${blocker.name} foi redirecionada em linha reta para bloquear ${attacker.name}.`;
    this.record(this.state.message);
    this.refreshCombatAnimation();
    this.emit();
    this.resetBlockResolutionTimeout();
  }

  confirmBlocks() {
    if (!this.state || this.state.paused || this.state.phase !== "blockers" || this.state.activeSide !== "computer") return;
    this.cancelScheduledAction(this.blockResolutionTimeout);
    this.blockResolutionTimeout = null;
    const blocks = Object.keys(this.state.blocks).length;
    this.state.phase = "combat-resolution";
    this.state.selectedAttackerId = null;
    this.state.message = blocks
      ? "Ordens de bloqueio definidas. As criaturas continuam avançando em tempo real."
      : "Nenhum bloqueio ordenado. As criaturas continuam avançando em direção ao invocador.";
    this.emit();
    this.schedule(() => {
      if (!this.state || this.state.ended) return;
      this.state.phase = "end";
      this.state.message = "O turno do computador terminou. Sua vez começa em instantes.";
      this.emit();
      this.schedule(() => this.startTurn("player"), TURN_PAUSE);
    }, COMPUTER_PAUSE);
  }

  endPlayerTurn() {
    if (!this.state || this.state.ended || this.state.paused
      || this.state.activeSide !== "player" || this.state.phase !== "second-main") return false;
    if (this.state.pendingDrawCard) return false;

    this.cancelScheduledAction(this.playerTurnTimeout);
    this.playerTurnTimeout = null;
    this.state.phase = "end";
    this.state.message = "Você encerrou o turno. O computador começará em instantes.";
    this.emit();
    this.schedule(() => this.startTurn("computer"), TURN_PAUSE);
    return true;
  }

  startComputerMain() {
    if (!this.state || this.state.ended || this.state.activeSide !== "computer" || this.state.phase !== "main") return;
    const computer = this.getPlayer("computer");

    if (!computer.energySourcePlayedThisTurn) {
      const energyCard = this.chooseComputerEnergy();
      if (energyCard) {
        this.playCardForSide("computer", energyCard);
        this.schedule(() => this.startComputerMain(), COMPUTER_PAUSE);
        return;
      }
    }

    const card = this.chooseComputerCard();
    if (card) {
      let played = false;
      if (card.target) {
        const targetSide = card.target === "enemy" ? "player" : "computer";
        const targetPlayer = this.getPlayer(targetSide);
        const target = targetPlayer.creatures
          .filter((creature) => canBeTargetedBy(card, creature, "computer"))
          .sort((left, right) => {
          if (card.type === "Efeito") return left.currentDefense - right.currentDefense;
          if (card.type === "Acessório") {
            return (left.accessories || []).length - (right.accessories || []).length;
          }
          return right.attack - left.attack;
        })[0];
        if (target) played = this.playCardForSide("computer", card, target.uid);
      } else {
        played = this.playCardForSide("computer", card);
      }
      if (played) {
        this.schedule(() => this.startComputerMain(), COMPUTER_PAUSE);
        return;
      }
    }

    this.startComputerCombat();
  }

  chooseComputerEnergy() {
    const computer = this.getPlayer("computer");
    const neededGroups = new Map();
    computer.hand.forEach((card) => {
      if (!isCreatureCard(card)) return;
      ENERGY_KEYS.forEach((group) => {
        if (card.cost[group] > 0) neededGroups.set(group, (neededGroups.get(group) || 0) + 1);
      });
    });
    return computer.hand
      .filter((card) => card.type === ENERGY_CARD_TYPE)
      .sort((left, right) => (neededGroups.get(right.produces) || 0) - (neededGroups.get(left.produces) || 0))[0] || null;
  }

  chooseComputerCard() {
    const computer = this.getPlayer("computer");
    const creatureSpaceAvailable = computer.creatures.length < MAX_FIELD_SIZE;
    const cards = computer.hand.filter((card) => {
      if (card.target) {
        const targetPlayer = this.getPlayer(card.target === "enemy" ? "player" : "computer");
        return targetPlayer.creatures.some((creature) => canBeTargetedBy(card, creature, "computer"))
          && canPay(computer, card.cost);
      }
      if (hasAbility(card, "draw") || hasAbility(card, "scry")) {
        return canPay(computer, card.cost);
      }
      if (card.type === "Fenômeno" && card.durationMs > 0) {
        return !this.state.activePhenomena.some((phenomenon) => phenomenon.card.id === card.id)
          && canPay(computer, card.cost);
      }
      return isCreatureCard(card)
        && creatureSpaceAvailable
        && canPay(computer, card.cost);
    });
    const player = this.getPlayer("player");
    const score = (card) => {
      const cost = ENERGY_KEYS.reduce(
        (total, key) => total + (card.cost[key] || 0), card.cost.generic || 0);
      let value;
      if (isCreatureCard(card)) {
        value = (card.attack || 0) * 1.4 + (card.defense || 0) - cost;
        // Invocar cedo e não ficar atrás no campo: a IA não pode só baixar
        // fontes enquanto o jogador marcha livre.
        if (computer.creatures.length === 0) value += 7;
        if (player.creatures.length > computer.creatures.length) value += 4;
        if (isWall(card) && player.creatures.some((creature) => canAttackInvoker(creature))
          && !computer.creatures.some((creature) => isWall(creature))) value += 4;
        if (this.state.turnNumber <= 2) value += Math.max(0, 4 - cost);
      } else if (hasAbility(card, "draw") || hasAbility(card, "scry")) {
        value = computer.creatures.length ? 3 : 0.5;
      } else if (card.type === "Efeito") {
        value = computer.creatures.length || player.creatures.length ? 4 : 1;
      } else if (card.type === "Acessório") {
        value = computer.creatures.length ? 3.5 : 0;
      } else {
        value = 2;
      }
      return value;
    };
    return cards.sort((left, right) => score(right) - score(left))[0] || null;
  }

  startComputerCombat() {
    this.state.phase = "cpu-attack";
    this.state.message = "As criaturas do computador continuam avançando. Prepare seus bloqueios.";
    this.emit();

    this.schedule(() => {
      const computer = this.getPlayer("computer");
      const player = this.getPlayer("player");
      this.state.attackers = computer.creatures
        .filter((creature) =>
          !creature.tapped && !creature.engagedWithUid && canAttackInvoker(creature))
        .map((creature) => creature.uid);
      this.state.blocks = {};

      if (this.state.attackers.length === 0
        || !player.creatures.some((creature) => !creature.tapped && !creature.engagedWithUid)) {
        this.state.phase = "end";
        this.state.message = "O computador concluiu o turno. Sua vez começa em instantes.";
        this.emit();
        this.schedule(() => this.startTurn("player"), TURN_PAUSE);
        return;
      }

      this.state.phase = "blockers";
      this.state.selectedAttackerId = this.state.attackers[0];
      this.state.message = "Clique em uma rival e depois em uma criatura sua para bloquear. O combate avança após 15 segundos sem ações.";
      this.emit();
      this.resetBlockResolutionTimeout();
    }, COMPUTER_PAUSE);
  }

  setCreatureTarget(creature, x, y, targetUid = null) {
    creature.combatTargetX = x;
    creature.combatTargetY = y;
    creature.combatTargetUid = targetUid;
  }

  setCreatureBaseTarget(creature) {
    if (!canAttackInvoker(creature)) {
      this.clearCreatureTarget(creature);
      return;
    }
    const targetX = creature.owner === "player" ? FIELD_WIDTH - 55 : 55;
    creature.holdPosition = false;
    this.setCreatureTarget(creature, targetX, FIELD_HEIGHT / 2);
  }

  clearCreatureTarget(creature) {
    creature.combatTargetX = null;
    creature.combatTargetY = null;
    creature.combatTargetUid = null;
  }

  refreshCombatAnimation() {
    if (!this.state) return;
    const units = Object.values(this.state.players)
      .flatMap((player) => player.creatures)
      .filter((creature) => !creature.tapped
        && Number.isFinite(creature.combatTargetX)
        && Number.isFinite(creature.combatTargetY))
      .map((creature) => creature.uid);
    this.state.combatAnimation = units.length ? { units } : null;
  }

  startCombatAnimation() {
    if (!this.state || this.state.ended) return;
    Object.values(this.state.players).forEach((player) => {
      player.creatures.forEach((creature) => {
        if (!Number.isFinite(creature.x)) {
          creature.x = player.id === "player" ? 160 : FIELD_WIDTH - 160;
        }
        if (!Number.isFinite(creature.y)) creature.y = FIELD_HEIGHT / 2;
        if (!Number.isFinite(creature.homeX)) creature.homeX = creature.x;
        if (!Number.isFinite(creature.homeY)) creature.homeY = creature.y;
        if (canAttackInvoker(creature) && !creature.tapped && !creature.engagedWithUid && !creature.holdPosition
          && !Number.isFinite(creature.combatTargetX)) {
          this.setCreatureBaseTarget(creature);
        }
      });
    });
    Object.entries(this.state.blocks).forEach(([attackerUid, blockerUid]) => {
      const attacker = this.getCreature(attackerUid);
      const blocker = this.getCreature(blockerUid);
      if (attacker && blocker && !blocker.tapped) {
        this.setCreatureTarget(blocker, attacker.x, attacker.y, attacker.uid);
      }
    });
    this.refreshCombatAnimation();
    this.state.message = "As criaturas marcham em tempo real; só ficam viradas após atacar ou lutar.";
    this.emit();
  }

  tick(delta) {
    if (!this.state || this.state.paused || this.state.ended) return;
    const frameDelta = Math.min(Math.max(delta, 0), 50);
    this.state.elapsed += frameDelta;
    this.state.activePhenomena = this.state.activePhenomena.filter((phenomenon) => {
      phenomenon.remainingMs = Math.max(0, phenomenon.remainingMs - frameDelta);
      if (phenomenon.remainingMs > 0) return true;
      this.getPlayer(phenomenon.side).graveyard.push(phenomenon.card);
      this.record(`${phenomenon.card.name} deixou de afetar o campo.`);
      return false;
    });
    if (this.state.ended) return;

    const creatures = Object.values(this.state.players)
      .flatMap((player) => player.creatures);

    creatures.forEach((creature) => {
      if (creature.summoningSicknessIn > 0) {
        creature.summoningSicknessIn = Math.max(0, creature.summoningSicknessIn - frameDelta);
        if (creature.summoningSicknessIn === 0) {
          creature.canAttack = true;
          creature.tapped = false;
          if (!creature.holdPosition) this.setCreatureBaseTarget(creature);
        }
      }
      if (creature.tapped || creature.engagedWithUid) return;
      if (creature.combatTargetUid) {
        const target = this.getCreature(creature.combatTargetUid);
        if (target) {
          creature.combatTargetX = target.x;
          creature.combatTargetY = target.y;
        } else {
          this.setCreatureBaseTarget(creature);
        }
      } else if (!Number.isFinite(creature.combatTargetX)
        || !Number.isFinite(creature.combatTargetY)) {
        if (creature.holdPosition || !canAttackInvoker(creature)) return;
        this.setCreatureBaseTarget(creature);
      }

      const dx = creature.combatTargetX - creature.x;
      const dy = creature.combatTargetY - creature.y;
      const distance = Math.hypot(dx, dy);
      if (distance <= 4) {
        creature.x = creature.combatTargetX;
        creature.y = creature.combatTargetY;
        if (!creature.combatTargetUid) this.clearCreatureTarget(creature);
        return;
      }
      const speedMultiplier = this.state.activePhenomena
        .filter((phenomenon) =>
          phenomenon.side !== creature.owner && hasAbility(phenomenon.card, "slowEnemy")
        )
        .reduce((multiplier, phenomenon) =>
          multiplier * getAbilityValue(phenomenon.card, "slowEnemy"), 1);
      const movement = Math.min(
        distance,
        COMBAT_MOVE_SPEED * speedMultiplier * (frameDelta / 1000)
      );
      creature.x += (dx / distance) * movement;
      creature.y += (dy / distance) * movement;
      if (movement >= distance && !creature.combatTargetUid) {
        this.clearCreatureTarget(creature);
      }
    });

    this.resolveMovementCollisions();
    this.resolveBaseArrivals();
    this.refreshCombatAnimation();
    this.state.uiRefreshIn += frameDelta;
    if (this.state.uiRefreshIn >= 250) {
      this.state.uiRefreshIn = 0;
      this.emit();
    }
  }

  resolveMovementCollisions() {
    const playerCreatures = [...this.getPlayer("player").creatures];
    const computerCreatures = [...this.getPlayer("computer").creatures];
    const collisionDistance = 42;
    const engaged = new Set();
    const blockEntries = Object.entries(this.state.blocks || {});

    playerCreatures.forEach((playerCreature) => {
      if (this.state.ended) return;
      for (const computerCreature of computerCreatures) {
        if (engaged.has(playerCreature.uid) || engaged.has(computerCreature.uid)) continue;
        if (playerCreature.tapped && computerCreature.tapped) continue;
        if (playerCreature.engagedWithUid || computerCreature.engagedWithUid) continue;
        const assignedBlock = blockEntries.find(([attackerUid, blockerUid]) =>
          (attackerUid === computerCreature.uid && blockerUid === playerCreature.uid)
          || (attackerUid === playerCreature.uid && blockerUid === computerCreature.uid));
        const orderedBlock = playerCreature.combatTargetUid === computerCreature.uid
          || computerCreature.combatTargetUid === playerCreature.uid;
        if (!assignedBlock && !orderedBlock
          && (!canEngage(playerCreature, computerCreature)
            || !canEngage(computerCreature, playerCreature))) continue;
        if (assignedBlock || orderedBlock) {
          const blocker = assignedBlock
            ? (assignedBlock[1] === playerCreature.uid ? playerCreature : computerCreature)
            : (playerCreature.combatTargetUid === computerCreature.uid ? playerCreature : computerCreature);
          const attacker = blocker === playerCreature ? computerCreature : playerCreature;
          if (!canEngage(blocker, attacker)) continue;
          const blockerOwner = blocker.owner === "player"
            ? this.getPlayer("player") : this.getPlayer("computer");
          if (!canBlockMenace(blockerOwner, attacker)) continue;
        } else if (hasAbility(playerCreature, "menace")
          && !canBlockMenace(this.getPlayer("computer"), playerCreature)) {
          continue;
        } else if (hasAbility(computerCreature, "menace")
          && !canBlockMenace(this.getPlayer("player"), computerCreature)) {
          continue;
        }
        if (Math.hypot(
          playerCreature.x - computerCreature.x,
          playerCreature.y - computerCreature.y
        ) <= collisionDistance) {
          this.queueCreatureClash(playerCreature, computerCreature);
          engaged.add(playerCreature.uid);
          engaged.add(computerCreature.uid);
          break;
        }
      }
    });
  }

  queueCreatureClash(playerCreature, computerCreature) {
    if (!this.state || this.state.ended) return;
    if (playerCreature.engagedWithUid || computerCreature.engagedWithUid) return;
    if (!Array.isArray(this.state.clashes)) this.state.clashes = [];

    this.clearCreatureTarget(playerCreature);
    this.clearCreatureTarget(computerCreature);
    playerCreature.engagedWithUid = computerCreature.uid;
    computerCreature.engagedWithUid = playerCreature.uid;
    Object.values(this.state.players).forEach((owner) => {
      owner.creatures.forEach((support) => {
        if (support.menaceSupportFor === playerCreature.uid
          || support.menaceSupportFor === computerCreature.uid) {
          support.menaceSupportFor = null;
          support.tapped = true;
          support.canAttack = false;
          this.clearCreatureTarget(support);
        }
      });
    });
    this.state.clashes.push({
      playerUid: playerCreature.uid,
      computerUid: computerCreature.uid
    });
    const message = `${playerCreature.name} e ${computerCreature.name} estão lutando. O resultado sai quando o turno virar.`;
    this.record(message);
    this.state.message = message;
    this.refreshCombatAnimation();
    this.emit();
  }

  resolvePendingClashes() {
    if (!this.state || this.state.ended || !this.state.clashes?.length) return false;
    const player = this.getPlayer("player");
    const computer = this.getPlayer("computer");
    const clashes = this.state.clashes.splice(0);
    const events = [];

    clashes.forEach(({ playerUid, computerUid }) => {
      if (this.state.ended) return;
      const playerCreature = this.getCreature(playerUid);
      const computerCreature = this.getCreature(computerUid);
      if (!playerCreature || !computerCreature) {
        const survivor = playerCreature || computerCreature;
        if (survivor) {
          survivor.engagedWithUid = null;
          survivor.tapped = true;
          survivor.canAttack = false;
          this.clearCreatureTarget(survivor);
        }
        return;
      }
      const eventStart = events.length;

      const blocksValues = Object.values(this.state.blocks || {});
      const isBlocking = (creature, opponent) =>
        (isWall(creature) && !isAwakenedWall(creature))
        || blocksValues.includes(creature.uid)
        || creature.holdPosition
        || (!blocksValues.includes(opponent.uid)
          && !isWall(opponent)
          && !opponent.holdPosition
          && creature.owner !== this.state.activeSide);

      const playerBlocking = isBlocking(playerCreature, computerCreature);
      const computerBlocking = isBlocking(computerCreature, playerCreature);
      const playerAttacking = canAttackInvoker(playerCreature) && !playerBlocking;
      const computerAttacking = canAttackInvoker(computerCreature) && !computerBlocking;

      const playerCanHit = canEngage(playerCreature, computerCreature);
      const computerCanHit = canEngage(computerCreature, playerCreature);
      const playerBaseAttack = playerCanHit
        ? getAttackValue(
          playerCreature,
          player.creatures.filter((creature) => !creature.tapped).map((creature) => creature.uid),
          player.creatures,
          { isAttacking: playerAttacking }
        )
        : 0;
      const computerBaseAttack = computerCanHit
        ? getAttackValue(
          computerCreature,
          computer.creatures.filter((creature) => !creature.tapped).map((creature) => creature.uid),
          computer.creatures,
          { isAttacking: computerAttacking }
        )
        : 0;
      const playerBonusDefense = getDefenseBonus(playerCreature, { isBlocking: playerBlocking });
      const computerBonusDefense = getDefenseBonus(computerCreature, { isBlocking: computerBlocking });
      const playerDefense = playerCreature.currentDefense
        + playerCreature.shield
        + playerBonusDefense;
      const computerDefense = computerCreature.currentDefense
        + computerCreature.shield
        + computerBonusDefense;

      let damageToComputer = playerBaseAttack > computerBonusDefense + computerCreature.shield
        ? playerBaseAttack + (playerCanHit ? getAbilityValue(playerCreature, "venom") : 0)
        : playerBaseAttack;
      let damageToPlayer = computerBaseAttack > playerBonusDefense + playerCreature.shield
        ? computerBaseAttack + (computerCanHit ? getAbilityValue(computerCreature, "venom") : 0)
        : computerBaseAttack;

      const playerLifelinkDamage = playerCanHit ? damageToComputer : 0;
      const computerLifelinkDamage = computerCanHit ? damageToPlayer : 0;
      // Veneno certeiro: se algum dano atravessar escudo/defesa bônus, é letal.
      if (hasAbility(playerCreature, "deathtouch")
        && damageToComputer > computerBonusDefense + computerCreature.shield) {
        damageToComputer = computerDefense;
      }
      if (hasAbility(computerCreature, "deathtouch")
        && damageToPlayer > playerBonusDefense + playerCreature.shield) {
        damageToPlayer = playerDefense;
      }

      if (hasAbility(playerCreature, "firstStrike")
        && !hasAbility(computerCreature, "firstStrike")
        && damageToComputer >= computerDefense) {
        damageToPlayer = 0;
      } else if (hasAbility(computerCreature, "firstStrike")
        && !hasAbility(playerCreature, "firstStrike")
        && damageToPlayer >= playerDefense) {
        damageToComputer = 0;
      }

      const playerOverflow = playerCanHit && hasAbility(playerCreature, "trample")
        ? Math.max(0, damageToComputer - computerDefense)
        : 0;
      const computerOverflow = computerCanHit && hasAbility(computerCreature, "trample")
        ? Math.max(0, damageToPlayer - playerDefense)
        : 0;
      applyDamage(playerCreature, damageToPlayer, playerBonusDefense);
      applyDamage(computerCreature, damageToComputer, computerBonusDefense);
      if (this.state.stats) {
        this.state.stats.player.damageDealt += Math.min(playerOverflow, computer.equilibrium);
        this.state.stats.computer.damageDealt += Math.min(computerOverflow, player.equilibrium);
      }
      player.equilibrium = Math.max(0, player.equilibrium - computerOverflow);
      computer.equilibrium = Math.max(0, computer.equilibrium - playerOverflow);
      // Cura da mata: recupera Equilíbrio igual ao dano causado.
      if (hasAbility(playerCreature, "lifelink") && damageToComputer > 0) {
        player.equilibrium += playerLifelinkDamage + playerOverflow;
      }
      if (hasAbility(computerCreature, "lifelink") && damageToPlayer > 0) {
        computer.equilibrium += computerLifelinkDamage + computerOverflow;
      }

      [playerCreature, computerCreature].forEach((creature) => {
        if (creature.currentDefense > 0 || !creature.regenerationReady) return;
        creature.currentDefense = creature.defense;
        creature.regenerationReady = false;
        creature.tapped = true;
        creature.canAttack = false;
        creature.x = Number.isFinite(creature.homeX)
          ? creature.homeX
          : creature.owner === "player" ? 160 : FIELD_WIDTH - 160;
        creature.y = Number.isFinite(creature.homeY) ? creature.homeY : FIELD_HEIGHT / 2;
        events.push(`${creature.name} regenerou e voltou para perto do invocador.`);
      });

      [playerCreature, computerCreature].forEach((creature) => {
        const wasAttacking = creature === playerCreature ? playerAttacking : computerAttacking;
        creature.engagedWithUid = null;
        // Olho aberto: atacar não a deixa exposta; continua podendo bloquear.
        if (hasAbility(creature, "vigilance") && wasAttacking && creature.currentDefense > 0) {
          creature.tapped = false;
          creature.canAttack = true;
        } else {
          creature.tapped = true;
          creature.canAttack = false;
        }
        this.clearCreatureTarget(creature);
      });
      if ([playerCreature, computerCreature].some((creature) =>
        creature.uid === this.state.selectedCreatureId
      )) {
        this.state.selectedCreatureId = null;
      }

      [player, computer].forEach((owner) => {
        owner.creatures = owner.creatures.filter((creature) => {
          if (creature.currentDefense > 0) return true;
          creature.accessories = creature.accessories || [];
          owner.graveyard.push(creature, ...creature.accessories);
          creature.accessories = [];
          events.push(`${creature.name} foi derrotada e foi para o cemitério.`);
          return false;
        });
      });

      events.push(`${playerCreature.name} e ${computerCreature.name} concluíram o confronto: ${damageToPlayer} e ${damageToComputer} de dano. Os sobreviventes ficam virados no local.`);
      events.slice(eventStart).forEach((event) => this.record(event));
      this.onEffect("impact");
      if (this.checkWinner()) return;
    });

    if (this.state.ended) return true;
    if (!events.length) return false;
    this.state.message = events.join(" ");
    this.refreshCombatAnimation();
    this.emit();
    return false;
  }

  resolveBaseArrivals() {
    const baseTargets = [
      { side: "player", x: 55, defender: this.getPlayer("player"), attacker: this.getPlayer("computer") },
      { side: "computer", x: FIELD_WIDTH - 55, defender: this.getPlayer("computer"), attacker: this.getPlayer("player") }
    ];

    Object.values(this.state.players).forEach((owner) => {
      owner.creatures.forEach((creature) => {
        if (this.state.ended) return;
        if (creature.tapped || creature.engagedWithUid || creature.combatTargetUid) return;
        const target = baseTargets.find((base) => base.attacker.id === creature.owner);
        if (!target || Math.hypot(
          creature.x - target.x,
          creature.y - FIELD_HEIGHT / 2
        ) > 24) return;

        if (!canAttackInvoker(creature)) return;
        const attack = getAttackValue(creature, [creature.uid], owner.creatures, { isAttacking: true });
        const dealt = Math.min(attack, target.defender.equilibrium);
        target.defender.equilibrium = Math.max(0, target.defender.equilibrium - attack);
        if (this.state.stats) this.state.stats[owner.id].damageDealt += dealt;
        if (hasAbility(creature, "lifelink")) owner.equilibrium += attack;
        creature.tapped = !hasAbility(creature, "vigilance");
        creature.canAttack = hasAbility(creature, "vigilance");
        creature.holdPosition = false;
        creature.x = Number.isFinite(creature.homeX)
          ? creature.homeX
          : creature.owner === "player" ? 160 : FIELD_WIDTH - 160;
        creature.y = Number.isFinite(creature.homeY) ? creature.homeY : FIELD_HEIGHT / 2;
        this.clearCreatureTarget(creature);
        const invokerName = target.defender.invoker?.name || target.defender.name;
        const message = `${creature.name} atingiu o invocador ${invokerName}, causou ${attack} de dano e voltou virada para perto do invocador.`;
        this.record(message);
        this.state.message = message;
        this.onEffect("impact");
        if (this.checkWinner()) return;
        this.emit();
      });
    });
  }

  checkWinner() {
    const player = this.getPlayer("player");
    const computer = this.getPlayer("computer");
    const playerLost = player.equilibrium <= 0 || player.lostByDeck;
    const computerLost = computer.equilibrium <= 0 || computer.lostByDeck;
    if (!playerLost && !computerLost) return false;

    this.state.ended = true;
    this.state.phase = "ended";
    this.state.message = playerLost && computerLost
      ? "Empate! Os dois invocadores perderam a batalha."
      : computerLost
        ? computer.lostByDeck
          ? "Você venceu! O baralho do computador acabou."
          : "Você venceu! A floresta está protegida."
        : player.lostByDeck
          ? "O computador venceu: seu baralho acabou."
          : "O computador venceu desta vez. Tente outra estratégia!";
    this.record(this.state.message);
    this.cancelScheduledActions();
    this.emit();
    return true;
  }
}

export { MAX_HAND_SIZE };

function getAttackValue(creature, attackers, allies, { isAttacking = false } = {}) {
  const bonusAttack = (creature.abilities || [])
    .filter((ability) => ability.kind === "bonusAttack" && (ability.trigger !== "attack" || isAttacking))
    .reduce((total, ability) => total + ability.value, 0);
  let attack = creature.attack
    + bonusAttack
    + (creature.accessories || []).reduce((total, accessory) => total + (accessory.attackBonus || 0), 0);
  const hasOtherAllyAttacking = attackers.some((uid) => {
    const ally = allies.find((item) => item.uid === uid);
    return ally && ally.uid !== creature.uid && (!creature.group || ally.group === creature.group);
  });
  if (hasAbility(creature, "swarm") && hasOtherAllyAttacking) attack += getAbilityValue(creature, "swarm") || 1;
  return attack;
}

function getDefenseBonus(creature, { isBlocking = false } = {}) {
  const abilityDefense = (creature.abilities || [])
    .filter((ability) => ability.kind === "bonusDefense" && (ability.trigger !== "block" || isBlocking))
    .reduce((total, ability) => total + ability.value, 0);
  const accessoryDefense = (creature.accessories || [])
    .reduce((total, accessory) => total + (accessory.defenseBonus || 0), 0);
  return abilityDefense + accessoryDefense;
}

function applyDamage(creature, damage, temporaryDefense = 0) {
  let remainingDamage = damage;
  const temporaryAbsorbed = Math.min(temporaryDefense, remainingDamage);
  remainingDamage -= temporaryAbsorbed;
  const shieldAbsorbed = Math.min(creature.shield, remainingDamage);
  creature.shield -= shieldAbsorbed;
  remainingDamage -= shieldAbsorbed;
  creature.currentDefense = Math.max(0, creature.currentDefense - remainingDamage);
}
