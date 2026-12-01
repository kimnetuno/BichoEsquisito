import { GameEngine, MAX_HAND_SIZE } from "./gameEngine.js";
import {
  BIOMES,
  ENERGY_CARD_TYPE,
  ENERGY_KEYS,
  GENERIC_COST_KEY,
  GENERIC_COST_LABEL,
  FOLKLORE_GUIDES
} from "./cards.js";
import { BattleScene } from "./battleScene.js";

const startScreen = document.querySelector("#start-screen");
const gameScreen = document.querySelector("#game-screen");
const handElement = document.querySelector("#player-hand");
const drawNotice = document.querySelector("#draw-notice");
const battlefield = document.querySelector("#battlefield");
const statusElement = document.querySelector("#message-box");
const pauseButton = document.querySelector("#pause-game");
const phaseActions = document.querySelector("#phase-actions");
let battleSceneView = null;
let phaserGame = null;
let lastHandKey = "";
let lastHistoryKey = "";

const engine = new GameEngine({
  onUpdate: render,
  onEffect: (effect, details) => battleSceneView?.playEffect(effect, details)
});

function createElement(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function cardCost(card) {
  const costs = ENERGY_KEYS
    .filter((group) => card.cost[group] > 0)
    .map((biome) => `${card.cost[biome]} Energia ${BIOMES[biome].label}`);
  if (card.cost[GENERIC_COST_KEY] > 0) {
    costs.push(`${card.cost[GENERIC_COST_KEY]} ${GENERIC_COST_LABEL} (genérica)`);
  }
  return costs.length ? costs.join(" + ") : "Sem custo de Energia";
}

function cardType(card) {
  if (card.type === ENERGY_CARD_TYPE) return `Fonte de Energia: ${BIOMES[card.produces].label}`;
  if (card.type === "Acessório") return "Acessório botânico";
  if (card.type === "Efeito") return "Efeito imediato";
  if (card.type === "Fenômeno") return card.durationMs ? "Fenômeno persistente" : "Poder da floresta";
  if (card.type === "Muralha") return "Muralha";
  return "Criatura";
}

function renderHand(player, state) {
  const choosingDiscard = state.phase === "discard"
    && state.activeSide === "player"
    && Boolean(state.pendingDrawCard);
  const key = [
    player.hand.map((card) => card.uid).join(","),
    ENERGY_KEYS.map((group) => player.energy[group]).join(","),
    Math.ceil(player.sourceCooldownIn / 250),
    state.pendingTargetCardId,
    state.pendingDrawCard ? state.pendingDrawCard.uid : "",
    state.selectedCreatureId,
    state.phase,
    state.activeSide,
    state.paused,
    state.ended
  ].join("|");
  if (key === lastHandKey) return;
  lastHandKey = key;
  handElement.replaceChildren();

  player.hand.forEach((card) => {
    const targetSide = card.target === "enemy"
      ? state.players.computer
      : player;
    const targetDescription = card.target === "enemy" ? "rival" : "aliada";
    const targetInstructions = card.target
      ? targetSide.creatures.length === 0
        ? `Requer uma criatura ${targetDescription} em campo.`
        : state.pendingTargetCardId === card.uid
          ? `Agora escolha uma criatura ${targetDescription} no campo.`
          : `Clique na carta e depois escolha uma criatura ${targetDescription} no campo.`
      : "";
    const cardClass = card.group
      ? `card-${card.group}`
      : {
        [ENERGY_CARD_TYPE]: "card-energy",
        "Acessório": "card-accessory",
        "Efeito": "card-effect",
        "Fenômeno": "card-phenomenon"
      }[card.type] || "card-other";
    const button = createElement(
      "button",
      `action-card ${cardClass}${state.pendingTargetCardId === card.uid ? " selected" : ""}${choosingDiscard ? " discard-option" : ""}`
    );
    button.type = "button";
    button.dataset.cardUid = card.uid;
    button.disabled = choosingDiscard
      ? state.paused || state.ended
      : !engine.canPlayCard(card.uid);
    button.setAttribute(
      "aria-label",
      choosingDiscard
        ? `${card.name}. Descartar para receber ${state.pendingDrawCard.name}.`
        : `${card.name}. ${cardType(card)}. ${cardCost(card)}.`
    );
    const art = createElement("span", "action-card-art");
    if (card.image) {
      const image = createElement("img", "action-card-img");
      image.src = card.image;
      image.alt = card.name;
      image.loading = "lazy";
      image.addEventListener("error", () => {
        art.textContent = card.emoji || "✦";
      });
      art.append(image);
    } else {
      art.textContent = card.emoji || "✦";
    }

    const parts = [
      art,
      createElement("span", "action-card-name", card.name),
      createElement("span", "action-card-type", cardType(card)),
      createElement("span", "action-card-cost", cardCost(card)),
      createElement(
        "span",
        "action-card-description",
        choosingDiscard
          ? `Descartar para receber ${state.pendingDrawCard.name}.`
          : card.target
            ? `${card.description} ${targetInstructions}`
            : card.description
      )
    ];
    if (card.type === "Criatura" || card.type === "Muralha") {
      parts.push(createElement("span", "action-card-stats", `⚔ ${card.attack} · 🛡 ${card.defense}`));
    }
      if (card.guide && FOLKLORE_GUIDES[card.guide]) {
        parts.push(createElement(
          "span",
          "action-card-guide",
          `Narrado por ${FOLKLORE_GUIDES[card.guide].name}`
        ));
      }
    button.append(...parts);
    handElement.append(button);
  });

  document.querySelector("#hand-count").textContent = `${player.hand.length}/${MAX_HAND_SIZE}`;
  document.querySelector("#deck-count").textContent = `Cartas restantes: ${player.deck.length}`;
}

function renderResources(container, player) {
  container.replaceChildren();
  ENERGY_KEYS.forEach((group) => {
    const row = createElement("div", `energy-meter energy-${group}`);
    const capacity = player.sources[group] * 2;
    const progress = capacity > 0
      ? Math.min(1, (player.energy[group] + player.energyProgress[group]) / capacity)
      : 0;
    const bar = createElement("span", "energy-bar");
    const fill = createElement("span", "energy-fill");
    fill.style.width = `${progress * 100}%`;
    bar.append(fill);
    row.append(
      createElement("span", "energy-name", BIOMES[group].label),
      createElement("strong", "energy-value", `${player.energy[group]}/${capacity}`),
      bar
    );
    container.append(row);
  });
}

function renderSources(container, player) {
  container.replaceChildren();
  const activeGroups = ENERGY_KEYS.filter((group) => player.sources[group] > 0);
  if (activeGroups.length === 0) {
    container.append(createElement("span", "empty-source", "Nenhuma fonte ativa"));
  } else {
    activeGroups.forEach((group) => {
      container.append(createElement(
        "span",
        `source-chip energy-${group}`,
        `${BIOMES[group].symbol} ${BIOMES[group].label} ×${player.sources[group]}`
      ));
    });
  }
  const cooldown = player.sourceCooldownIn > 0
    ? `Próxima fonte de Energia em ${(player.sourceCooldownIn / 1000).toFixed(1)} s`
    : "Fonte de Energia disponível";
  container.append(createElement("span", "source-cooldown", cooldown));
}

function renderActivePhenomena(container, state) {
  container.replaceChildren();
  const active = state.activePhenomena || [];
  container.hidden = active.length === 0;
  active.forEach((phenomenon) => {
    const card = phenomenon.card;
    const seconds = (phenomenon.remainingMs / 1000).toFixed(1);
    container.append(createElement(
      "span",
      "active-phenomenon",
      `${card.emoji || "✦"} ${card.name} · ${seconds}s restantes`
    ));
  });
}

function phaseDescription(state) {
  if (state.ended) return "Partida encerrada";
  if (state.paused) return "Partida pausada";
  if (state.pendingDrawCard && state.phase === "discard") return "Mão cheia — escolha uma carta para descartar";
  if (state.pendingTargetCardId) return "Escolha a criatura indicada como alvo";
  if (state.clashes?.length) return "Confronto em andamento — resultado na virada do turno";
  const descriptions = {
    draw: "Fase de compra",
    energy: "Fase de Energia — fontes recarregam continuamente",
    main: "Fase principal — jogue cartas e prepare sua estratégia",
    attackers: "Combate — dê ordens de redirecionamento",
    "cpu-blocking": "As criaturas avançam em tempo real",
    blockers: "Defesa — redirecione criaturas para bloquear",
    "combat-resolution": "Combate em tempo real",
    "second-main": "Fase principal pós-combate",
    end: "Fim do turno"
  };
  return descriptions[state.phase] || "Preparando a batalha";
}

function renderPhaseActions(state) {
  phaseActions.replaceChildren();
  if (state.paused || state.ended) return;

  let action = null;
  let label = "";
  if (state.phase === "main" && state.activeSide === "player") {
    action = "begin-combat";
    label = "Ordens de combate";
  } else if (state.phase === "attackers" && state.activeSide === "player") {
    action = "confirm-attackers";
    label = "Continuar para a fase principal";
  } else if (state.phase === "second-main" && state.activeSide === "player") {
    action = "end-turn";
    label = "Encerrar turno";
  } else if (state.phase === "blockers" && state.activeSide === "computer") {
    action = "confirm-blocks";
    label = Object.keys(state.blocks).length ? "Confirmar bloqueios" : "Não bloquear";
  }
  if (action) {
    const button = createElement("button", "button button-primary phase-action", label);
    button.type = "button";
    button.dataset.action = action;
    if (action === "end-turn") {
      const player = state.players.player;
      button.disabled = player.drawIn > 0 || player.pendingDraws > 0;
    }
    phaseActions.append(button);
  }

  const selected = state.selectedCreatureId
    ? state.players.player.creatures.find((creature) => creature.uid === state.selectedCreatureId)
    : null;
  if (selected?.abilities.some((ability) => ability.kind === "regeneration")) {
    const button = createElement(
      "button",
      "button button-quiet phase-action",
      selected.regenerationReady ? "Regeneração preparada" : "Ativar regeneração"
    );
    button.type = "button";
    button.dataset.action = "activate-regeneration";
    button.dataset.creatureUid = selected.uid;
    button.disabled = selected.regenerationReady;
    phaseActions.append(button);
  }
}

function renderHelp(state) {
  const help = battlefield.querySelector(".battlefield-help");
  if (!help) return;
  if (state.pendingTargetCardId) {
    const card = state.players.player.hand.find((heldCard) => heldCard.uid === state.pendingTargetCardId);
    help.textContent = card?.target === "enemy"
      ? "Clique em uma criatura rival para aplicar o efeito."
      : "Clique em uma criatura aliada para aplicar o efeito.";
  } else if (state.selectedCreatureId && state.players.player.creatures.some((creature) =>
    creature.uid === state.selectedCreatureId
    && creature.abilities.some((ability) => ability.kind === "regeneration")
  )) {
    help.textContent = "Use “Ativar regeneração” antes que a criatura sofra dano letal.";
  } else if (state.clashes?.length) {
    help.textContent = "As criaturas estão lutando e permanecem no campo. O dano e o desfecho só ocorrem quando o turno virar.";
  } else if (state.phase === "attackers") {
    help.textContent = "As criaturas avançam automaticamente. Selecione uma sua e clique numa rival para interceptar ou num espaço vazio para mover e manter posição.";
  } else if (state.phase === "blockers") {
    help.textContent = "Selecione uma criatura rival e depois uma sua desvirada para redirecioná-la e bloquear.";
  } else if (state.combatAnimation) {
    help.textContent = "Criaturas desviradas avançam em tempo real. Ao atingir o invocador, atacam e retornam viradas.";
  } else {
    help.textContent = "Criaturas recém-invocadas ficam viradas por alguns instantes antes de marchar. Selecione uma sua para dar ordens.";
  }
}

function render(state) {
  if (!state) return;
  const player = state.players.player;
  const computer = state.players.computer;
  statusElement.textContent = state.message;
  document.querySelector("#player-life").textContent = player.equilibrium;
  document.querySelector("#computer-life").textContent = computer.equilibrium;
  document.querySelector(".player-hud h3").textContent = player.invoker.name;
  document.querySelector(".opponent-hud h3").textContent = computer.invoker.name;
  document.querySelector("#player-deck").textContent = `Baralho: ${player.deck.length}`;
  document.querySelector("#computer-deck").textContent = `Baralho: ${computer.deck.length}`;
  document.querySelector("#player-unit-count").textContent = player.creatures.length;
  document.querySelector("#computer-unit-count").textContent = computer.creatures.length;
  document.querySelector("#game-state").textContent = state.ended
    ? "Batalha encerrada"
    : state.paused ? "Batalha pausada" : `Turno ${state.turnNumber} · ${state.activeSide === "player" ? "Você" : "Computador"}`;
  document.querySelector("#phase-label").textContent = phaseDescription(state);

  renderResources(document.querySelector("#player-energy"), player);
  renderResources(document.querySelector("#computer-energy"), computer);
  renderSources(document.querySelector("#player-sources"), player);
  renderSources(document.querySelector("#computer-sources"), computer);
  renderActivePhenomena(document.querySelector("#active-phenomena"), state);
  renderHand(player, state);
  drawNotice.hidden = !(
    state.phase === "discard"
    && state.activeSide === "player"
    && state.pendingDrawCard
  );
  if (!drawNotice.hidden) {
    drawNotice.textContent = `Sua mão está cheia (${player.hand.length}/${MAX_HAND_SIZE}). Você comprou ${state.pendingDrawCard.name}; escolha uma carta para descartar e receber a nova.`;
  }
  renderHelp(state);
  renderPhaseActions(state);

  pauseButton.textContent = state.paused ? "Retomar partida" : "Pausar";
  pauseButton.disabled = state.ended;

  const historyKey = state.history.join("|");
  if (historyKey !== lastHistoryKey) {
    lastHistoryKey = historyKey;
    const history = document.querySelector("#game-log");
    history.replaceChildren();
    state.history.forEach((event) => history.append(createElement("li", "", event)));
  }
}

function createBattleScene() {
  if (phaserGame) return;
  if (!window.Phaser) throw new Error("A biblioteca da arena não foi carregada.");

  battleSceneView = new BattleScene(engine);
  phaserGame = new window.Phaser.Game({
    type: window.Phaser.AUTO,
    width: 1120,
    height: 500,
    parent: battlefield,
    backgroundColor: "#182b20",
    scale: {
      mode: window.Phaser.Scale.FIT,
      autoCenter: window.Phaser.Scale.CENTER_BOTH
    },
    input: { mouse: { disableContextMenu: true } },
    render: { antialias: true },
    scene: [battleSceneView]
  });
}

function startGame() {
  lastHandKey = "";
  lastHistoryKey = "";
  startScreen.hidden = true;
  gameScreen.hidden = false;
  const playerInvoker = document.querySelector("#player-invoker")?.value || null;
  engine.startGame({ playerInvoker });
  createBattleScene();
}

document.querySelector("#start-game").addEventListener("click", startGame);
document.querySelector("#new-game").addEventListener("click", startGame);
pauseButton.addEventListener("click", () => engine.togglePause());

handElement.addEventListener("click", (event) => {
  const card = event.target.closest("[data-card-uid]");
  if (!card) return;
  if (engine.state.phase === "discard") {
    engine.discardForDraw(card.dataset.cardUid);
  } else {
    engine.playCard(card.dataset.cardUid);
  }
});

phaseActions.addEventListener("click", (event) => {
  const action = event.target.closest("[data-action]")?.dataset.action;
  if (action === "begin-combat") engine.beginCombat();
  if (action === "confirm-attackers") engine.confirmAttackers();
  if (action === "confirm-blocks") engine.confirmBlocks();
  if (action === "end-turn") engine.endPlayerTurn();
  if (action === "activate-regeneration") {
    const creatureUid = event.target.closest("[data-creature-uid]")?.dataset.creatureUid;
    if (creatureUid) engine.activateRegeneration(creatureUid);
  }
});

if (window.location.protocol === "file:") {
  document.querySelector("#local-launch-message").hidden = false;
  document.querySelector("#start-game").disabled = true;
  document.querySelector("#start-game").textContent = "Abra iniciar-jogo.bat";
}
