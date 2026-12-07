import { GameEngine, MAX_HAND_SIZE } from "./gameEngine.js";
import {
  BIOMES,
  BIOME_COLOR_THEMES,
  CARD_DATA,
  ENERGY_CARD_TYPE,
  ENERGY_KEYS,
  filterCardCatalog,
  GENERIC_COST_KEY,
  GENERIC_COST_LABEL,
  FOLKLORE_GUIDES
} from "./cards.js";
import { BattleScene } from "./battleScene.js";

const startScreen = document.querySelector("#start-screen");
const collectionScreen = document.querySelector("#collection-screen");
const gameScreen = document.querySelector("#game-screen");
const collectionGrid = document.querySelector("#collection-grid");
const collectionResults = document.querySelector("#collection-results");
const collectionSearch = document.querySelector("#collection-search");
const collectionType = document.querySelector("#collection-type");
const collectionBiome = document.querySelector("#collection-biome");
const handElement = document.querySelector("#player-hand");
const drawNotice = document.querySelector("#draw-notice");
const battlefield = document.querySelector("#battlefield");
const statusElement = document.querySelector("#message-box");
const pauseButton = document.querySelector("#pause-game");
const creatureActions = document.querySelector("#creature-actions");
let battleSceneView = null;
let phaserGame = null;
let lastHandKey = "";
let lastHistoryKey = "";
let audioContext = null;
let lastEndedKey = "";

function playFeedbackTone(kind) {
  if (document.body.classList.contains("reduce-effects")) return;
  const AudioContextType = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextType) return;
  audioContext ||= new AudioContextType();
  if (audioContext.state === "suspended") audioContext.resume();

  const tones = {
    spark: [660, 0.08],
    leaves: [520, 0.12],
    impact: [110, 0.16],
    spell: [440, 0.12],
    victory: [784, 0.28],
    defeat: [196, 0.32]
  };
  const [frequency, duration] = tones[kind] || tones.spark;
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();
  oscillator.type = kind === "impact" || kind === "defeat" ? "triangle" : "sine";
  oscillator.frequency.value = frequency;
  gain.gain.setValueAtTime(0.035, audioContext.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + duration);
  oscillator.connect(gain).connect(audioContext.destination);
  oscillator.start();
  oscillator.stop(audioContext.currentTime + duration);
}

const engine = new GameEngine({
  onUpdate: render,
  onEffect: (effect, details) => {
    if (!document.body.classList.contains("reduce-effects")) {
      battleSceneView?.playEffect(effect, details);
    }
    playFeedbackTone(effect);
  }
});

function cardAbilities(card) {
  const abilities = (card.abilities || [])
    .map((ability) => {
      if (ability.kind === "flying") return "Voar";
      if (ability.kind === "reach") return "Alcance";
      if (ability.kind === "wall") return "Muralha";
      if (ability.kind === "regeneration") return "Regeneração";
      if (ability.kind === "trample") return "Atropelar";
      if (ability.kind === "initiative") return "Iniciativa";
      if (ability.kind === "poison") return "Veneno";
      if (ability.kind === "swarm") return `Enxame ${ability.value || 1}`;
      if (ability.kind === "bonusAttack") return `+${ability.value} ataque`;
      if (ability.kind === "bonusDefense") return `+${ability.value} defesa`;
      if (ability.kind === "shield") return `Escudo ${ability.value}`;
      if (ability.kind === "damage") return `Causa ${ability.value} de dano`;
      return ability.kind;
    });
  return abilities.length ? abilities.join(" · ") : "Sem habilidades especiais";
}

function createFieldCardView(card, { isAccessory = false, creature = null } = {}) {
  const article = createElement("article", `field-card-view${isAccessory ? " field-card-accessory" : ""}`);

  const art = createElement("div", "field-card-art");
  if (card.image) {
    const image = createElement("img");
    image.src = card.image;
    image.alt = card.name;
    image.addEventListener("error", () => {
      art.textContent = card.emoji || "✦";
    }, { once: true });
    art.append(image);
  } else {
    art.textContent = card.emoji || "✦";
  }

  const details = createElement("div", "field-card-details");
  details.append(
    createElement("p", "field-card-kicker", isAccessory ? "Acessório anexado" : cardType(card)),
    createElement("h2", "field-card-name", card.name)
  );
  if (card.scientificName) {
    details.append(createElement("p", "field-card-scientific", card.scientificName));
  }
  details.append(
    createElement("p", "field-card-description", card.description),
    createElement("p", "field-card-abilities", cardAbilities(card)),
    createElement("p", "field-card-cost", cardCost(card))
  );
  if (creature) {
    const shield = creature.shield > 0 ? ` · Escudo ${creature.shield}` : "";
    details.append(createElement(
      "p",
      "field-card-state",
      `No campo: ${creature.currentDefense}/${creature.defense} defesa · ${creature.attack} ataque${shield}${creature.tapped ? " · Virada" : ""}`
    ));
  }
  if (!isAccessory) {
    details.append(createBiomeBadges(card.biomes, "field-card-biomes", "field-card-biome"));
  }
  article.append(art, details);
  return article;
}

function openFieldCardDialog(creature) {
  const dialog = document.querySelector("#field-card-dialog");
  const content = document.querySelector("#field-card-content");
  if (!dialog || !content) return;
  content.replaceChildren(createFieldCardView(creature, { creature }));
  (creature.accessories || []).forEach((accessory) => {
    content.append(createFieldCardView(accessory, { isAccessory: true }));
  });
  if (typeof dialog.showModal === "function") {
    if (!dialog.open) dialog.showModal();
  } else {
    dialog.setAttribute("open", "");
  }
}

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

function biomeDescription(biomes) {
  return biomes
    .map((key) => `${BIOMES[key].label} (${BIOME_COLOR_THEMES[key].label.toLocaleLowerCase("pt-BR")})`)
    .join(", ");
}

function createBiomeBadges(biomes, groupClass, badgeClass) {
  const group = createElement("div", groupClass);
  group.setAttribute("role", "group");
  group.setAttribute("aria-label", `Biomas e referências de cor: ${biomeDescription(biomes)}`);
  biomes.forEach((key) => {
    const theme = BIOME_COLOR_THEMES[key];
    const badge = createElement("span", badgeClass, BIOMES[key].label);
    badge.style.color = theme.color;
    badge.style.background = theme.background;
    badge.title = `Referência de cor: ${theme.label}`;
    group.append(badge);
  });
  return group;
}

function renderCollectionCard(card) {
  const article = createElement("article", "collection-card");
  const heading = createElement("header", "collection-card-heading");
  const name = createElement("h3", "collection-card-name", card.name);
  heading.append(name);

  const art = createElement("div", "collection-card-art");
  if (card.image) {
    const image = createElement("img");
    image.src = card.image;
    image.alt = "";
    image.loading = "lazy";
    image.addEventListener("error", () => {
      art.textContent = card.emoji || "✦";
    }, { once: true });
    art.append(image);
  } else {
    art.textContent = card.emoji || "✦";
  }

  const type = createElement("p", "collection-card-type", cardType(card));
  const cost = createElement("p", "collection-card-cost", cardCost(card));
  const biomes = createBiomeBadges(card.biomes, "collection-card-biomes", "collection-card-biome");
  const description = createElement("p", "collection-card-description", card.description);
  article.append(heading, art);
  if (card.scientificName) {
    article.append(createElement("p", "collection-card-scientific", card.scientificName));
  }
  article.append(type, cost, biomes, description);
  if (Number.isFinite(card.attack) && Number.isFinite(card.defense)) {
    article.append(createElement("p", "collection-card-stats", `${card.attack} ataque · ${card.defense} defesa`));
  }
  if (card.guide && FOLKLORE_GUIDES[card.guide]) {
    const guide = FOLKLORE_GUIDES[card.guide];
    article.append(createElement("p", "collection-card-guide", `Guia: ${guide.name} — ${guide.theme}`));
  }
  return article;
}

function renderCollection() {
  const biomeOrder = Object.keys(BIOME_COLOR_THEMES);
  const cards = filterCardCatalog(CARD_DATA, {
    query: collectionSearch.value.trim(),
    type: collectionType.value,
    biome: collectionBiome.value
  })
    .sort((left, right) => (
      biomeOrder.indexOf(left.biomes[0]) - biomeOrder.indexOf(right.biomes[0])
      || left.name.localeCompare(right.name, "pt-BR")
    ));

  collectionGrid.replaceChildren();
  collectionResults.textContent = `Exibindo ${cards.length} de ${CARD_DATA.length} cartas`;
  if (cards.length === 0) {
    collectionGrid.append(createElement("p", "collection-empty", "Nenhuma carta encontrada. Ajuste ou limpe os filtros."));
    return;
  }
  const fragment = document.createDocumentFragment();
  cards.forEach((card) => fragment.append(renderCollectionCard(card)));
  collectionGrid.append(fragment);
}

function renderHand(player, state) {
  const choosingDiscard = state.phase === "discard"
    && state.activeSide === "player"
    && Boolean(state.pendingDrawCard);
  const key = [
    player.hand.map((card) => card.uid).join(","),
    ENERGY_KEYS.map((group) => player.energy[group]).join(","),
    player.energySourcePlayedThisTurn,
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
    const biomes = createBiomeBadges(card.biomes, "action-card-biomes", "action-card-biome");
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
        : `${card.name}. ${cardType(card)}. Biomas: ${biomeDescription(card.biomes)}. ${cardCost(card)}.`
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
      biomes,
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
    const row = createElement(
      "div",
      `energy-meter energy-${group}${player.energy[group] > 0 ? " has-energy" : ""}`
    );
    const capacity = player.sources[group];
    const progress = capacity > 0
      ? Math.min(1, player.energy[group] / capacity)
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
  const sourceStatus = player.energySourcePlayedThisTurn
    ? "Fonte de Energia já jogada neste turno"
    : "Você pode jogar 1 fonte de Energia neste turno";
  container.append(createElement("span", "source-turn-status", sourceStatus));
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
    energy: "Fase de Energia — recursos renovados para este turno",
    main: state.activeSide === "player"
      ? "Sua vez — o turno avança automaticamente após um período sem ações"
      : "Turno do computador",
    attackers: "Combate — dê ordens de redirecionamento",
    "cpu-blocking": "As criaturas avançam em tempo real",
    blockers: "Defenda clicando em uma rival e depois em uma criatura sua",
    "combat-resolution": "Combate em tempo real",
    "second-main": "Fase principal pós-combate",
    end: "Fim do turno"
  };
  return descriptions[state.phase] || "Preparando a batalha";
}

function renderCreatureActions(state) {
  creatureActions.replaceChildren();
  if (state.paused || state.ended) return;
  const selected = state.selectedCreatureId
    ? state.players.player.creatures.find((creature) => creature.uid === state.selectedCreatureId)
    : null;
  if (selected?.abilities.some((ability) => ability.kind === "regeneration")) {
    const button = createElement(
      "button",
      "button button-quiet creature-action",
      selected.regenerationReady ? "Regeneração preparada" : "Ativar regeneração"
    );
    button.type = "button";
    button.dataset.action = "activate-regeneration";
    button.dataset.creatureUid = selected.uid;
    button.disabled = selected.regenerationReady;
    creatureActions.append(button);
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
    help.textContent = "Clique numa criatura rival e depois numa sua desvirada para bloquear. A defesa avança automaticamente após um período sem ações.";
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
  const endedKey = state.ended ? state.message : "";
  if (endedKey && endedKey !== lastEndedKey) {
    playFeedbackTone(state.message.startsWith("Você venceu") || state.message.startsWith("Empate")
      ? "victory"
      : "defeat");
  }
  lastEndedKey = endedKey;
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
  renderCreatureActions(state);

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

  battleSceneView = new BattleScene(engine, openFieldCardDialog);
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
  collectionScreen.hidden = true;
  gameScreen.hidden = false;
  const playerInvoker = document.querySelector("#player-invoker")?.value || null;
  engine.startGame({ playerInvoker });
  createBattleScene();
}

document.querySelector("#start-game").addEventListener("click", startGame);
document.querySelector("#new-game").addEventListener("click", startGame);
document.querySelector("#open-collection").addEventListener("click", () => {
  startScreen.hidden = true;
  gameScreen.hidden = true;
  collectionScreen.hidden = false;
  renderCollection();
  collectionSearch.focus();
});
document.querySelector("#back-to-start").addEventListener("click", () => {
  collectionScreen.hidden = true;
  startScreen.hidden = false;
});
collectionSearch.addEventListener("input", renderCollection);
[
  collectionType,
  collectionBiome
].forEach((filter) => {
  filter.addEventListener("change", renderCollection);
});
document.querySelector("#clear-collection-filters").addEventListener("click", () => {
  collectionSearch.value = "";
  collectionType.value = "";
  collectionBiome.value = "";
  renderCollection();
  collectionSearch.focus();
});
pauseButton.addEventListener("click", () => engine.togglePause());

const effectsButton = document.querySelector("#toggle-effects");
let reduceEffects = false;
try {
  reduceEffects = window.localStorage.getItem("bicho-effects") === "reduced";
} catch {
  reduceEffects = false;
}
document.body.classList.toggle("reduce-effects", reduceEffects);
effectsButton.setAttribute("aria-pressed", String(reduceEffects));
effectsButton.textContent = reduceEffects ? "Efeitos: reduzidos" : "Efeitos: completos";

effectsButton.addEventListener("click", () => {
  reduceEffects = !reduceEffects;
  document.body.classList.toggle("reduce-effects", reduceEffects);
  effectsButton.setAttribute("aria-pressed", String(reduceEffects));
  effectsButton.textContent = reduceEffects ? "Efeitos: reduzidos" : "Efeitos: completos";
  try {
    window.localStorage.setItem("bicho-effects", reduceEffects ? "reduced" : "full");
  } catch {
    // The preference can remain active for the current page without storage.
  }
});

const fieldCardDialog = document.querySelector("#field-card-dialog");
document.querySelector("#close-field-card").addEventListener("click", () => fieldCardDialog.close());
fieldCardDialog.addEventListener("click", (event) => {
  if (event.target === fieldCardDialog) fieldCardDialog.close();
});

handElement.addEventListener("click", (event) => {
  const card = event.target.closest("[data-card-uid]");
  if (!card) return;
  if (engine.state.phase === "discard") {
    engine.discardForDraw(card.dataset.cardUid);
  } else {
    engine.playCard(card.dataset.cardUid);
  }
});

creatureActions.addEventListener("click", (event) => {
  const action = event.target.closest("[data-action]")?.dataset.action;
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
