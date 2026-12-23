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
  FOLKLORE_GUIDES,
  INVOKERS,
  CARDS_BY_ID
} from "./cards.js";
import {
  DUEL_DECK_SIZE,
  MAX_COPIES_PER_CARD,
  PRESET_DECKS,
  countDeckCards,
  presetDeckForInvoker,
  validateDeck
} from "./deck.js";
import { BattleScene } from "./battleScene.js";

const startScreen = document.querySelector("#start-screen");
const classicScreen = document.querySelector("#classic-screen");
const campaignScreen = document.querySelector("#campaign-screen");
const optionsScreen = document.querySelector("#options-screen");
const creditsScreen = document.querySelector("#credits-screen");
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
let collectionCards = [];
let collectionCardIndex = -1;
let collectionCardInvoker = null;

// Tela de abertura: mostra uma tela por vez e esconde as demais.
function showMenuScreen(screen) {
  [startScreen, classicScreen, campaignScreen, optionsScreen, creditsScreen,
    collectionScreen, gameScreen,
    document.querySelector("#duel-screen"),
    document.querySelector("#deck-builder-screen")]
    .forEach((candidate) => { if (candidate) candidate.hidden = candidate !== screen; });
  document.body.classList.toggle("in-battle", screen === gameScreen);
  window.scrollTo({ top: 0 });
}

let lastSoundAt = 0;
let lastSoundKind = "";

function playFeedbackTone(kind) {
  if (document.body.classList.contains("sound-off")) return;
  const AudioContextType = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextType) return;
  audioContext ||= new AudioContextType();
  if (audioContext.state === "suspended") audioContext.resume();

  const now = performance.now();
  if (now - lastSoundAt < 110 && kind === lastSoundKind) return;
  lastSoundAt = now;
  lastSoundKind = kind;
  const ctx = audioContext;
  const t = ctx.currentTime;
  const master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);

  // Dedilhado de viola: notas curtas e graves, uma de cada vez
  const pluck = (freq, delay, duration, level = 0.032) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, t + delay);
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(freq * 3, t + delay);
    gain.gain.setValueAtTime(0.0001, t + delay);
    gain.gain.linearRampToValueAtTime(level, t + delay + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + delay + duration);
    osc.connect(filter).connect(gain).connect(master);
    osc.start(t + delay);
    osc.stop(t + delay + duration);
  };
  // Farfalhar de folhas: ruído filtrado bem baixo
  const rustle = (duration, level = 0.018) => {
    const frames = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, frames, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < frames; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / frames);
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 1800;
    filter.Q.value = 0.7;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(level, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    noise.connect(filter).connect(gain).connect(master);
    noise.start(t);
  };
  // Baque grave no impacto
  const thump = (level = 0.045) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(125, t);
    osc.frequency.exponentialRampToValueAtTime(48, t + 0.16);
    gain.gain.setValueAtTime(level, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.19);
    osc.connect(gain).connect(master);
    osc.start(t);
    osc.stop(t + 0.2);
  };

  switch (kind) {
    case "leaves":
      rustle(0.22);
      break;
    case "impact":
      thump();
      break;
    case "spell":
      pluck(330, 0, 0.2, 0.024);
      pluck(440, 0.07, 0.18, 0.02);
      break;
    case "victory":
      pluck(294, 0, 0.32);
      pluck(392, 0.11, 0.34);
      pluck(587, 0.22, 0.45);
      break;
    case "defeat":
      pluck(196, 0, 0.4, 0.026);
      pluck(147, 0.16, 0.45, 0.024);
      break;
    default: // "spark" e invocação: dedilhado curto de viola
      pluck(262, 0, 0.24, 0.026);
      pluck(392, 0.055, 0.2, 0.018);
  }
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
      if (ability.kind === "trample") return "Passa por cima";
      if (ability.kind === "firstStrike") return "Bote primeiro";
      if (ability.kind === "haste") return "Sai correndo";
      if (ability.kind === "deathtouch") return "Veneno certeiro";
      if (ability.kind === "lifelink") return "Cura da mata";
      if (ability.kind === "menace") return "Medo do bicho";
      if (ability.kind === "vigilance") return "Olho aberto";
      if (ability.kind === "hexproof") return "Camuflagem";
      if (ability.kind === "bounce") return "Devolve à mão";
      if (ability.kind === "stun") return "Atordoa";
      if (ability.kind === "draw") return `Compra ${ability.value} cartas`;
      if (ability.kind === "scry") return `Olha ${ability.value} do topo e compra 1`;
      if (ability.kind === "awakenWall") return "Desperta Muralha";
      if (ability.kind === "venom") return "Veneno";
      if (ability.kind === "swarm") return `Enxame ${ability.value || 1}`;
      if (ability.kind === "bonusAttack") return `+${ability.value} ataque`;
      if (ability.kind === "bonusDefense") return `+${ability.value} defesa`;
      if (ability.kind === "shield") return `Escudo ${ability.value}`;
      if (ability.kind === "damage") return `Causa ${ability.value} de dano`;
      return ability.kind;
    });
  return abilities.length ? abilities.join(" · ") : "Sem habilidades especiais";
}


// Moldura por bioma: um bioma usa a cor dele; vários biomas trançam as cores.
function applyBiomeFrame(element, card) {
  const biomes = (card.biomes || []).filter((key) => BIOME_COLOR_THEMES[key]);
  if (!biomes.length) return;
  element.classList.add("biome-frame");
  if (biomes.length === 1) {
    element.classList.add(`biome-${biomes[0]}`);
    element.style.setProperty("--frame", BIOME_COLOR_THEMES[biomes[0]].frame);
    element.style.setProperty("--frame-dark", BIOME_COLOR_THEMES[biomes[0]].frameDark);
  } else {
    element.classList.add("biome-trancado");
    const stops = biomes.map((key, index) => {
      const start = Math.round((index / biomes.length) * 100);
      const end = Math.round(((index + 1) / biomes.length) * 100);
      return `${BIOME_COLOR_THEMES[key].frame} ${start}% ${end}%`;
    });
    element.style.setProperty("--frame-tranca", `repeating-linear-gradient(45deg, ${stops.join(", ")})`);
    element.style.setProperty("--frame", BIOME_COLOR_THEMES[biomes[0]].frame);
    element.style.setProperty("--frame-dark", BIOME_COLOR_THEMES[biomes[0]].frameDark);
  }
}

function createFieldCardView(card, { isAccessory = false, creature = null } = {}) {
  const article = createElement("article", `field-card-view${isAccessory ? " field-card-accessory" : ""}`);
  applyBiomeFrame(article, card);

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
    createElement("p", "field-card-cost", `Custo: ${cardCost(card)}`)
  );
  if (Number.isFinite(card.attack) && Number.isFinite(card.defense)) {
    details.append(createElement(
      "p",
      "field-card-stats",
      `${card.attack} ataque · ${card.defense} defesa`
    ));
  }
  if (card.guide && FOLKLORE_GUIDES[card.guide]) {
    const guide = FOLKLORE_GUIDES[card.guide];
    details.append(createElement("p", "field-card-guide", `Guia: ${guide.name} — ${guide.theme}`));
  }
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
  const navigation = document.querySelector("#collection-card-navigation");
  if (navigation) navigation.hidden = true;
  collectionCardIndex = -1;
  showCardDialog();
}

function showCardDialog() {
  const dialog = document.querySelector("#field-card-dialog");
  if (!dialog) return;
  if (typeof dialog.showModal === "function") {
    if (!dialog.open) dialog.showModal();
  } else {
    dialog.setAttribute("open", "");
  }
  document.querySelector("#close-field-card")?.focus();
}

function openCollectionCard(index, invoker = null) {
  if (!collectionCards.length) return;
  collectionCardIndex = (index + collectionCards.length) % collectionCards.length;
  if (invoker) collectionCardInvoker = invoker;
  const card = collectionCards[collectionCardIndex];
  const content = document.querySelector("#field-card-content");
  const navigation = document.querySelector("#collection-card-navigation");
  const position = document.querySelector("#collection-card-position");
  if (!content) return;
  content.replaceChildren(createFieldCardView(card));
  if (navigation) navigation.hidden = collectionCards.length < 2;
  if (position) {
    position.textContent = `${collectionCardIndex + 1} de ${collectionCards.length} · ${card.name}`;
  }
  showCardDialog();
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
    .map((biome) => `${"🌰".repeat(Math.min(card.cost[biome], 5))} ${card.cost[biome]} semente${card.cost[biome] > 1 ? "s" : ""} de ${BIOMES[biome].label}`);
  if (card.cost[GENERIC_COST_KEY] > 0) {
    costs.push(`${"🌱".repeat(Math.min(card.cost[GENERIC_COST_KEY], 5))} ${card.cost[GENERIC_COST_KEY]} semente${card.cost[GENERIC_COST_KEY] > 1 ? "s" : ""} natural${card.cost[GENERIC_COST_KEY] > 1 ? "is" : ""}`);
  }
  return costs.length ? costs.join(" + ") : "Sem custo de sementes";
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

function renderCollectionCard(card, index) {
  const article = createElement("article", "collection-card");
  article.tabIndex = 0;
  article.dataset.collectionIndex = String(index);
  article.setAttribute("role", "button");
  article.setAttribute("aria-label", `Ampliar carta ${card.name}`);
  article.title = `Ampliar ${card.name}`;
  applyBiomeFrame(article, card);
  const heading = createElement("header", "collection-card-heading");
  const name = createElement("h3", "collection-card-name", card.name);
  heading.append(name);

  const art = createElement("div", "collection-card-art");
  if (card.image) {
    const image = createElement("img");
    image.src = card.image;
    image.alt = "";
    image.loading = "lazy";
    image.decoding = "async";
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
  article.append(createElement("p", "collection-card-open-hint", "Clique para ampliar"));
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

  collectionCards = cards;
  collectionGrid.replaceChildren();
  collectionResults.textContent = cards.length === 1
    ? `Exibindo 1 de ${CARD_DATA.length} cartas`
    : `Exibindo ${cards.length} de ${CARD_DATA.length} cartas`;
  if (cards.length === 0) {
    collectionGrid.append(createElement("p", "collection-empty", "Nenhuma carta encontrada. Ajuste ou limpe os filtros."));
    return;
  }
  const fragment = document.createDocumentFragment();
  cards.forEach((card, index) => fragment.append(renderCollectionCard(card, index)));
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
    player.creatures.length,
    state.pendingScry ? state.pendingScry.cards.map((card) => card.uid).join(",") : "",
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
    applyBiomeFrame(button, card);
    button.dataset.cardUid = card.uid;
    const playReason = choosingDiscard ? null : engine.canPlayReason(card.uid);
    button.disabled = choosingDiscard
      ? state.paused || state.ended
      : Boolean(playReason);
    button.setAttribute(
      "aria-label",
      choosingDiscard
        ? `${card.name}. Descartar para receber ${state.pendingDrawCard.name}.`
        : `${card.name}. ${cardType(card)}. Biomas: ${biomeDescription(card.biomes)}. ${cardCost(card)}.${playReason ? ` ${playReason}` : ""}`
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
    if (playReason) {
      parts.push(createElement("span", "action-card-reason", playReason));
      button.title = playReason;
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
      ? state.tutorial
        ? "Sua vez — sem relógio; toque em Encerrar turno quando terminar"
        : "Sua vez — toque em Encerrar turno quando terminar"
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
    applyBiomeFrame(button, selected);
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
    try {
      const played = Number(window.localStorage.getItem("bicho-partidas-jogadas") || 0);
      window.localStorage.setItem("bicho-partidas-jogadas", String(played + 1));
    } catch { /* sem armazenamento, o tutorial pode repetir */ }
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

  document.querySelector("#swap-opening-hand").hidden = !state.mulliganAvailable;
  pauseButton.textContent = state.paused ? "Retomar partida" : "Pausar";
  pauseButton.disabled = state.ended;

  renderTurnControls(state);
  syncHandDrawer(state);
  renderGuide(state);
  renderScry(state);
  renderVictory(state);

  const historyKey = state.history.join("|");
  if (historyKey !== lastHistoryKey) {
    lastHistoryKey = historyKey;
    const history = document.querySelector("#game-log");
    history.replaceChildren();
    state.history.forEach((event) => history.append(createElement("li", "", event)));
  }
}

function renderTurnControls(state) {
  const endTurnButton = document.querySelector("#end-turn");
  const clock = document.querySelector("#turn-clock");
  if (!endTurnButton) return;
  const canEnd = !state.ended && !state.paused && state.activeSide === "player"
    && ["main", "second-main"].includes(state.phase)
    && !state.pendingScry && !state.pendingDrawCard;
  endTurnButton.disabled = !canEnd;
  if (clock) {
    if (state.tutorial && state.activeSide === "player" && !state.ended) {
      clock.textContent = "Primeira partida: sem relógio 🌿";
    } else if (state.turnDeadlineAt && state.activeSide === "player"
      && state.phase === "main" && !state.paused && !state.ended) {
      const seconds = Math.max(0, Math.ceil((state.turnDeadlineAt - Date.now()) / 1000));
      clock.textContent = `Avanço automático em ${seconds}s sem ações`;
    } else {
      clock.textContent = "";
    }
  }
}

function renderGuide(state) {
  const banner = document.querySelector("#guide-banner");
  if (!banner) return;
  let text = "";
  if (state.tutorial && !state.ended) {
    if (state.turnNumber <= 1 && state.activeSide === "player") {
      text = "🌱 Primeira partida, sem pressa. 1) Baixe uma fonte de Energia. "
        + "2) Invoque um bicho — ele marcha sozinho pela trilha, sem você clicar para atacar. "
        + "3) Toque em Encerrar turno.";
    } else if (state.turnNumber === 2 && state.activeSide === "player") {
      text = "🛡️ Para defender: selecione um bicho seu desvirado e clique numa criatura rival. "
        + "Ele muda de rota para interceptá-la e o confronto se resolve na virada do turno.";
    } else if (state.activeSide === "computer") {
      text = "👀 Turno do rival: os bichos dele também marcham sozinhos. "
        + "Quando ele atacar, você poderá ordenar bloqueios.";
    } else if (state.phase === "blockers") {
      text = "🛡️ Hora de bloquear: clique numa criatura rival e depois num bicho seu desvirado.";
    }
  }
  banner.hidden = !text;
  if (text && banner.textContent !== text) banner.textContent = text;
}

let lastScryKey = "";
function renderScry(state) {
  const panel = document.querySelector("#scry-panel");
  const cardsBox = document.querySelector("#scry-cards");
  if (!panel || !cardsBox) return;
  const pending = state.pendingScry;
  panel.hidden = !pending;
  const key = pending ? pending.cards.map((card) => card.uid).join(",") : "";
  if (key === lastScryKey) return;
  lastScryKey = key;
  cardsBox.replaceChildren();
  if (!pending) return;
  pending.cards.forEach((card, index) => {
    const button = createElement("button", "scry-card");
    button.type = "button";
    applyBiomeFrame(button, card);
    button.dataset.scryUid = card.uid;
    const art = createElement("span", "action-card-art");
    if (card.image) {
      const image = createElement("img", "action-card-img");
      image.src = card.image;
      image.alt = card.name;
      image.loading = "lazy";
      image.addEventListener("error", () => { art.textContent = card.emoji || "✦"; });
      art.append(image);
    } else {
      art.textContent = card.emoji || "✦";
    }
    button.append(
      art,
      createElement("span", "action-card-name", card.name),
      createElement("span", "action-card-type", cardType(card)),
      createElement("span", "action-card-cost", cardCost(card)),
      createElement("span", "action-card-description", card.description),
      createElement("span", "scry-choose", index === 0 ? "Comprar esta (topo)" : "Comprar esta")
    );
    if (card.type === "Criatura" || card.type === "Muralha") {
      button.append(createElement("span", "action-card-stats", `⚔ ${card.attack} · 🛡 ${card.defense}`));
    }
    cardsBox.append(button);
  });
}

function renderVictory(state) {
  const panel = document.querySelector("#victory-panel");
  if (!panel) return;
  panel.hidden = !state.ended;
  if (!state.ended) return;
  const player = state.players.player;
  const computer = state.players.computer;
  const won = state.message.startsWith("Você venceu");
  const draw = state.message.startsWith("Empate");
  document.querySelector("#victory-title").textContent = draw
    ? "🤝 Empate na mata!"
    : won ? "🏆 Você venceu! A floresta agradece." : "🌧️ O rival levou esta.";
  document.querySelector("#victory-subtitle").textContent = state.message;
  const stats = state.stats || { player: {}, computer: {} };
  const rows = [
    ["Turnos jogados", state.turnNumber],
    ["Equilíbrio final", `Você ${player.equilibrium} × ${computer.equilibrium} ${computer.invoker.name}`],
    ["Cartas jogadas", `Você ${stats.player.cardsPlayed || 0} × ${stats.computer.cardsPlayed || 0} rival`],
    ["Bichos invocados", `Você ${stats.player.creaturesSummoned || 0} × ${stats.computer.creaturesSummoned || 0} rival`],
    ["Dano ao Equilíbrio rival", stats.player.damageDealt || 0],
    ["Dano que você sofreu", stats.computer.damageDealt || 0]
  ];
  const list = document.querySelector("#victory-stats");
  list.replaceChildren();
  rows.forEach(([label, value]) => {
    const item = createElement("div", "victory-stat");
    item.append(
      createElement("dt", "", label),
      createElement("dd", "", String(value))
    );
    list.append(item);
  });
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
    backgroundColor: "#6f8a5f",
    scale: {
      mode: window.Phaser.Scale.FIT,
      autoCenter: window.Phaser.Scale.CENTER_BOTH
    },
    input: { mouse: { disableContextMenu: true } },
    render: { antialias: true },
    scene: [battleSceneView]
  });
}

let lastGameOptions = null;

function startGame(options = null) {
  lastHandKey = "";
  lastHistoryKey = "";
  [startScreen, classicScreen, campaignScreen, optionsScreen, creditsScreen,
    collectionScreen, document.querySelector("#duel-screen"),
    document.querySelector("#deck-builder-screen")]
    .forEach((screen) => { if (screen) screen.hidden = true; });
  gameScreen.hidden = false;
  document.body.classList.add("in-battle");
  handAutoOpenedForTurn = false;
  setHandDrawer(false);
  const gameOptions = options || {
    playerInvoker: document.querySelector("#player-invoker")?.value || null
  };
  lastGameOptions = gameOptions;
  let matchesPlayed = 0;
  try {
    matchesPlayed = Number(window.localStorage.getItem("bicho-partidas-jogadas") || 0);
  } catch { matchesPlayed = 0; }
  engine.startGame({ ...gameOptions, tutorial: matchesPlayed < 1 });
  createBattleScene();
}

document.querySelector("#start-game").addEventListener("click", () => startGame());
function confirmLeaveMatch(actionLabel) {
  if (!engine.state || engine.state.ended) return true;
  return window.confirm(`A partida ainda não terminou. ${actionLabel} mesmo assim?`);
}
document.querySelector("#new-game").addEventListener("click", () => {
  if (confirmLeaveMatch("Começar uma nova batalha")) startGame(lastGameOptions);
});
document.querySelector("#back-to-menu").addEventListener("click", () => {
  if (!confirmLeaveMatch("Voltar ao menu")) return;
  engine.cancelScheduledActions();
  showMenuScreen(startScreen);
});
document.querySelector("#victory-rematch").addEventListener("click", () => startGame(lastGameOptions));
document.querySelector("#victory-menu").addEventListener("click", () => showMenuScreen(startScreen));
document.querySelector("#end-turn").addEventListener("click", () => {
  if (engine.endTurn()) setHandDrawer(false);
});
document.querySelector("#scry-cards").addEventListener("click", (event) => {
  const button = event.target.closest("[data-scry-uid]");
  if (button) engine.resolveScry(button.dataset.scryUid);
});
document.querySelector("#open-collection").addEventListener("click", () => {
  showMenuScreen(collectionScreen);
  renderCollection();
  collectionSearch.focus();
});
document.querySelector("#back-to-start").addEventListener("click", () => {
  showMenuScreen(startScreen);
  document.querySelector("#open-collection")?.focus();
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
collectionGrid.addEventListener("click", (event) => {
  const cardElement = event.target.closest("[data-collection-index]");
  if (!cardElement) return;
  openCollectionCard(Number(cardElement.dataset.collectionIndex), cardElement);
});
collectionGrid.addEventListener("keydown", (event) => {
  const cardElement = event.target.closest("[data-collection-index]");
  if (!cardElement) return;
  const index = Number(cardElement.dataset.collectionIndex);
  const cards = [...collectionGrid.querySelectorAll("[data-collection-index]")];
  const columns = Math.max(
    1,
    getComputedStyle(collectionGrid).gridTemplateColumns.split(" ").filter(Boolean).length
  );
  const moves = {
    ArrowRight: index + 1,
    ArrowLeft: index - 1,
    ArrowDown: index + columns,
    ArrowUp: index - columns,
    Home: 0,
    End: cards.length - 1
  };
  if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
    openCollectionCard(index, cardElement);
  } else if (event.key in moves) {
    event.preventDefault();
    cards[Math.min(cards.length - 1, Math.max(0, moves[event.key]))]?.focus();
  }
});
document.querySelector("#previous-collection-card")?.addEventListener("click", () => {
  openCollectionCard(collectionCardIndex - 1);
});
document.querySelector("#next-collection-card")?.addEventListener("click", () => {
  openCollectionCard(collectionCardIndex + 1);
});

pauseButton.addEventListener("click", () => engine.togglePause());

const effectsButton = document.querySelector("#toggle-effects");
const preferences = { sound: true, reduceEffects: false, largeText: false };
try {
  preferences.sound = window.localStorage.getItem("bicho-sound") !== "off";
  preferences.reduceEffects = window.localStorage.getItem("bicho-effects") === "reduced";
  preferences.largeText = window.localStorage.getItem("bicho-large-text") === "on";
} catch {
  // Defaults stay active for the current page without storage.
}
function storePreference(key, value) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // The preference can remain active for the current page without storage.
  }
}
function applyPreferences() {
  document.body.classList.toggle("sound-off", !preferences.sound);
  document.body.classList.toggle("reduce-effects", preferences.reduceEffects);
  document.body.classList.toggle("large-text", preferences.largeText);
  effectsButton.setAttribute("aria-pressed", String(preferences.reduceEffects));
  effectsButton.textContent = preferences.reduceEffects ? "Efeitos: reduzidos" : "Efeitos: completos";
  const soundBox = document.querySelector("#option-sound");
  const effectsBox = document.querySelector("#option-reduce-effects");
  const textBox = document.querySelector("#option-large-text");
  if (soundBox) soundBox.checked = preferences.sound;
  if (effectsBox) effectsBox.checked = preferences.reduceEffects;
  if (textBox) textBox.checked = preferences.largeText;
  try { syncSoundButton(); } catch { /* botão da batalha ainda não montado */ }
}
applyPreferences();

effectsButton.addEventListener("click", () => {
  preferences.reduceEffects = !preferences.reduceEffects;
  storePreference("bicho-effects", preferences.reduceEffects ? "reduced" : "full");
  applyPreferences();
});

[["#option-sound", "sound", "bicho-sound", (on) => (on ? "on" : "off"), "Som"],
 ["#option-reduce-effects", "reduceEffects", "bicho-effects", (on) => (on ? "reduced" : "full"), "Efeitos reduzidos"],
 ["#option-large-text", "largeText", "bicho-large-text", (on) => (on ? "on" : "off"), "Texto maior"]
].forEach(([selector, key, storageKey, encode, label]) => {
  document.querySelector(selector)?.addEventListener("change", (event) => {
    preferences[key] = event.target.checked;
    storePreference(storageKey, encode(event.target.checked));
    applyPreferences();
    const message = document.querySelector("#options-message");
    if (message) message.textContent = `${label}: ${event.target.checked ? "ligado" : "desligado"}. Salvo neste navegador.`;
    if (key === "sound" && event.target.checked) playFeedbackTone("spark");
  });
});

const fieldCardDialog = document.querySelector("#field-card-dialog");
document.querySelector("#close-field-card").addEventListener("click", () => fieldCardDialog.close());
fieldCardDialog.addEventListener("click", (event) => {
  if (event.target === fieldCardDialog) fieldCardDialog.close();
});
fieldCardDialog.addEventListener("keydown", (event) => {
  if (collectionCardIndex < 0 || collectionCards.length < 2) return;
  if (event.key === "ArrowLeft") {
    event.preventDefault();
    openCollectionCard(collectionCardIndex - 1);
  } else if (event.key === "ArrowRight") {
    event.preventDefault();
    openCollectionCard(collectionCardIndex + 1);
  }
});
fieldCardDialog.addEventListener("close", () => {
  if (collectionCardIndex >= 0 && collectionCardInvoker?.isConnected) {
    collectionCardInvoker.focus();
  }
  collectionCardIndex = -1;
  collectionCardInvoker = null;
});

handElement.addEventListener("click", (event) => {
  const card = event.target.closest("[data-card-uid]");
  if (!card) return;
  if (engine.state.phase === "discard") {
    engine.discardForDraw(card.dataset.cardUid);
  } else {
    engine.playCard(card.dataset.cardUid);
    setHandDrawer(false);
  }
});

creatureActions.addEventListener("click", (event) => {
  const action = event.target.closest("[data-action]")?.dataset.action;
  if (action === "activate-regeneration") {
    const creatureUid = event.target.closest("[data-creature-uid]")?.dataset.creatureUid;
    if (creatureUid) engine.activateRegeneration(creatureUid);
  }
});


// ---------- Tela de batalha: mão em gaveta ----------
const handDrawer = document.querySelector("#hand-drawer");
const toggleHandButton = document.querySelector("#toggle-hand");
const handTab = document.querySelector("#hand-tab");
const closeHandButton = document.querySelector("#close-hand");
const battleStage = document.querySelector(".battle-stage");
let handDrawerOpen = false;
let handAutoOpenedForTurn = false;

function setHandDrawer(open) {
  handDrawerOpen = Boolean(open);
  const count = engine.state?.players?.player?.hand?.length ?? 0;
  handDrawer?.classList.toggle("is-open", handDrawerOpen);
  battleStage?.classList.toggle("hand-open", handDrawerOpen);
  if (toggleHandButton) {
    toggleHandButton.setAttribute("aria-expanded", String(handDrawerOpen));
    toggleHandButton.textContent = handDrawerOpen ? "Fechar mão" : `Mão de cartas (${count})`;
  }
  if (handTab) {
    handTab.setAttribute("aria-expanded", String(handDrawerOpen));
    handTab.textContent = `Mão de cartas (${count})`;
    handTab.hidden = handDrawerOpen;
  }
}

function syncHandDrawer(state) {
  if (!state || !handDrawer) return;
  const playerTurn = state.activeSide === "player" && !state.ended && !state.paused;
  const mustChooseDiscard = state.phase === "discard" && playerTurn && Boolean(state.pendingDrawCard);
  const canAct = playerTurn && ["main", "second-main"].includes(state.phase)
    && !state.pendingScry;
  if (mustChooseDiscard) {
    setHandDrawer(true);
    handAutoOpenedForTurn = true;
  } else if (canAct && !handAutoOpenedForTurn) {
    setHandDrawer(true);
    handAutoOpenedForTurn = true;
  } else if (!playerTurn || state.ended) {
    handAutoOpenedForTurn = false;
    if (handDrawerOpen) setHandDrawer(false);
  }
  if (!handDrawerOpen) setHandDrawer(false); // atualiza a contagem nos botões
}

toggleHandButton?.addEventListener("click", () => {
  handAutoOpenedForTurn = handAutoOpenedForTurn || !handDrawerOpen;
  setHandDrawer(!handDrawerOpen);
});
handTab?.addEventListener("click", () => {
  handAutoOpenedForTurn = true;
  setHandDrawer(true);
});
closeHandButton?.addEventListener("click", () => setHandDrawer(false));

// Botão de som da batalha, ligado à mesma preferência das Opções
const soundButton = document.querySelector("#toggle-sound");
function syncSoundButton() {
  if (!soundButton) return;
  const off = document.body.classList.contains("sound-off");
  soundButton.setAttribute("aria-pressed", String(off));
  soundButton.textContent = off ? "Som: desligado" : "Som: ligado";
}
soundButton?.addEventListener("click", () => {
  const off = !document.body.classList.contains("sound-off");
  preferences.sound = !off;
  storePreference("bicho-sound", off ? "off" : "on");
  applyPreferences();
  syncSoundButton();
  if (!off) playFeedbackTone("spark");
});
syncSoundButton();

// Atalho de teste: ?screen=battle abre direto na batalha;
// &hand=open|closed força a gaveta (prints e conferência).
(function autoStartFromQuery() {
  const params = new URLSearchParams(window.location.search);
  if (params.get("screen") !== "battle") return;
  startGame();
  const wantHand = params.get("hand");
  if (wantHand === "open" || wantHand === "closed") {
    window.setTimeout(() => {
      handAutoOpenedForTurn = true;
      setHandDrawer(wantHand === "open");
    }, 900);
  }
})();

// ---------- Modo Duelo e montador de baralho ----------
const duelScreen = document.querySelector("#duel-screen");
const builderScreen = document.querySelector("#deck-builder-screen");
const SAVED_DECKS_KEY = "bicho-esquisito-baralhos";
let builderDeckIds = [];

function loadSavedDecks() {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(SAVED_DECKS_KEY) || "[]");
    return Array.isArray(parsed)
      ? parsed.filter((deck) => deck && deck.name && Array.isArray(deck.cards))
      : [];
  } catch {
    return [];
  }
}

function storeSavedDecks(decks) {
  try {
    window.localStorage.setItem(SAVED_DECKS_KEY, JSON.stringify(decks));
    return true;
  } catch {
    return false;
  }
}

function allDecks() {
  return [
    ...PRESET_DECKS,
    ...loadSavedDecks().map((deck, index) => ({
      id: `salvo-${index}`,
      name: `${deck.name} (meu baralho)`,
      cards: deck.cards,
      preset: false
    }))
  ];
}

function fillInvokerSelect(select, selected) {
  select.replaceChildren();
  Object.entries(INVOKERS).forEach(([id, invoker]) => {
    const option = createElement(
      "option",
      "",
      `${invoker.emoji} ${invoker.name} — ${BIOMES[invoker.biome].label}`
    );
    option.value = id;
    select.append(option);
  });
  select.value = selected;
}

function fillDeckSelect(select, selectedId) {
  select.replaceChildren();
  allDecks().forEach((deck) => {
    const option = createElement("option", "", deck.name);
    option.value = deck.id;
    select.append(option);
  });
  if ([...select.options].some((option) => option.value === selectedId)) {
    select.value = selectedId;
  }
}

function selectedDeck(select) {
  return allDecks().find((deck) => deck.id === select.value) || PRESET_DECKS[0];
}

function deckInfoText(deck) {
  const validation = validateDeck(deck.cards);
  const parts = [
    deck.description || "Baralho montado por você, do seu jeito.",
    `${validation.size} cartas`,
    `${validation.energyCount} Energias`
  ];
  if (validation.warnings.length) parts.push(`⚠ ${validation.warnings.join(" ")}`);
  if (validation.errors.length) parts.push(`✖ ${validation.errors.join(" ")}`);
  return parts.join(" · ");
}

function refreshDuelScreen() {
  const playerInvoker = document.querySelector("#duel-player-invoker");
  const computerInvoker = document.querySelector("#duel-computer-invoker");
  const playerDeck = document.querySelector("#duel-player-deck");
  const computerDeck = document.querySelector("#duel-computer-deck");
  if (!playerInvoker.options.length) {
    fillInvokerSelect(playerInvoker, document.querySelector("#player-invoker")?.value || "amazonia");
    fillInvokerSelect(computerInvoker, "pantanal");
    fillDeckSelect(playerDeck, presetDeckForInvoker(playerInvoker.value).id);
    fillDeckSelect(computerDeck, presetDeckForInvoker(computerInvoker.value).id);
  } else {
    fillDeckSelect(playerDeck, playerDeck.value);
    fillDeckSelect(computerDeck, computerDeck.value);
  }
  document.querySelector("#duel-player-invoker-info").textContent =
    INVOKERS[playerInvoker.value]?.description || "";
  document.querySelector("#duel-computer-invoker-info").textContent =
    INVOKERS[computerInvoker.value]?.description || "";
  document.querySelector("#duel-player-deck-info").textContent =
    deckInfoText(selectedDeck(playerDeck));
  document.querySelector("#duel-computer-deck-info").textContent =
    deckInfoText(selectedDeck(computerDeck));
  document.querySelector("#delete-saved-deck").hidden =
    !playerDeck.value.startsWith("salvo-");
}

function showOnlyScreen(screen) {
  showMenuScreen(screen);
}

document.querySelector("#open-duel").addEventListener("click", () => {
  showOnlyScreen(duelScreen);
  refreshDuelScreen();
});
document.querySelector("#back-from-duel").addEventListener("click", () => {
  showOnlyScreen(startScreen);
  document.querySelector("#open-duel")?.focus();
});
["#duel-player-invoker", "#duel-computer-invoker"].forEach((selector) => {
  document.querySelector(selector).addEventListener("change", (event) => {
    const deckSelect = document.querySelector(
      selector.includes("player") ? "#duel-player-deck" : "#duel-computer-deck"
    );
    fillDeckSelect(deckSelect, presetDeckForInvoker(event.target.value).id);
    refreshDuelScreen();
  });
});
["#duel-player-deck", "#duel-computer-deck"].forEach((selector) => {
  document.querySelector(selector).addEventListener("change", refreshDuelScreen);
});
document.querySelector("#delete-saved-deck").addEventListener("click", () => {
  const playerDeck = document.querySelector("#duel-player-deck");
  const index = Number(playerDeck.value.replace("salvo-", ""));
  const decks = loadSavedDecks();
  const [removed] = decks.splice(index, 1);
  storeSavedDecks(decks);
  fillDeckSelect(playerDeck, PRESET_DECKS[0].id);
  refreshDuelScreen();
  document.querySelector("#duel-message").textContent =
    removed ? `Baralho “${removed.name}” excluído.` : "";
});
document.querySelector("#start-duel").addEventListener("click", () => {
  const playerDeck = selectedDeck(document.querySelector("#duel-player-deck"));
  const computerDeck = selectedDeck(document.querySelector("#duel-computer-deck"));
  const problems = [
    ...validateDeck(playerDeck.cards).errors,
    ...validateDeck(computerDeck.cards).errors
  ];
  if (problems.length) {
    document.querySelector("#duel-message").textContent =
      `Não dá para começar: ${problems.join(" ")}`;
    return;
  }
  startGame({
    playerInvoker: document.querySelector("#duel-player-invoker").value,
    computerInvoker: document.querySelector("#duel-computer-invoker").value,
    playerDeck: [...playerDeck.cards],
    computerDeck: [...computerDeck.cards],
    allowMulligan: true
  });
});
document.querySelector("#swap-opening-hand").addEventListener("click", () => {
  engine.swapOpeningHand();
});

// Montador: grade reaproveita a carta do Arquivo, com + e − de cópias.
function builderCounts() {
  return countDeckCards(builderDeckIds);
}

function renderBuilder() {
  const grid = document.querySelector("#builder-grid");
  const counts = builderCounts();
  const cards = filterCardCatalog(CARD_DATA, {
    query: document.querySelector("#builder-search").value.trim(),
    type: document.querySelector("#builder-type").value,
    biome: document.querySelector("#builder-biome").value
  }).sort((left, right) => left.name.localeCompare(right.name, "pt-BR"));

  grid.replaceChildren();
  if (!cards.length) {
    grid.append(createElement("p", "collection-empty", "Nenhuma carta encontrada. Ajuste os filtros."));
  }
  const fragment = document.createDocumentFragment();
  cards.forEach((card) => {
    const article = renderCollectionCard(card, 0);
    article.removeAttribute("data-collection-index");
    article.removeAttribute("role");
    article.tabIndex = -1;
    const copies = counts.get(card.id) || 0;
    const controls = createElement("div", "builder-controls");
    const minus = createElement("button", "button button-quiet builder-step", "−");
    minus.type = "button";
    minus.dataset.builderRemove = card.id;
    minus.disabled = copies === 0;
    minus.setAttribute("aria-label", `Tirar uma cópia de ${card.name}`);
    const plus = createElement("button", "button button-quiet builder-step", "+");
    plus.type = "button";
    plus.dataset.builderAdd = card.id;
    plus.disabled = card.type !== ENERGY_CARD_TYPE && copies >= MAX_COPIES_PER_CARD;
    plus.setAttribute("aria-label", `Adicionar uma cópia de ${card.name}`);
    controls.append(
      minus,
      createElement("span", "builder-copies", `${copies} no baralho`),
      plus
    );
    article.append(controls);
    fragment.append(article);
  });
  grid.append(fragment);
  renderBuilderSummary();
}

function renderBuilderSummary() {
  const validation = validateDeck(builderDeckIds);
  document.querySelector("#builder-count").textContent =
    `${validation.size}/${DUEL_DECK_SIZE}`;
  const energyParts = ENERGY_KEYS
    .filter((biome) => validation.energyByBiome[biome] > 0)
    .map((biome) => `${BIOMES[biome].label} ×${validation.energyByBiome[biome]}`);
  document.querySelector("#builder-energy-info").textContent =
    `Energias: ${validation.energyCount}${energyParts.length ? ` (${energyParts.join(", ")})` : ""}`;
  const curveParts = Object.entries(validation.curve)
    .sort(([left], [right]) => Number(left) - Number(right))
    .map(([cost, amount]) => `custo ${cost}: ${amount}`);
  document.querySelector("#builder-curve").textContent =
    curveParts.length ? `Curva de custo — ${curveParts.join(" · ")}` : "Curva de custo — vazia";
  const warningsBox = document.querySelector("#builder-warnings");
  warningsBox.replaceChildren();
  [...validation.errors, ...validation.warnings].forEach((text) => {
    warningsBox.append(createElement("p", "builder-warning", text));
  });
  const list = document.querySelector("#builder-deck-list");
  list.replaceChildren();
  [...builderCounts().entries()]
    .map(([id, copies]) => ({ card: CARDS_BY_ID.get(id), copies }))
    .filter(({ card }) => card)
    .sort((left, right) => left.card.name.localeCompare(right.card.name, "pt-BR"))
    .forEach(({ card, copies }) => {
      list.append(createElement("li", "", `${copies}× ${card.name}`));
    });
  document.querySelector("#save-deck").disabled = !validation.valid;
}

document.querySelector("#open-deck-builder").addEventListener("click", () => {
  const current = selectedDeck(document.querySelector("#duel-player-deck"));
  builderDeckIds = [...current.cards];
  document.querySelector("#builder-deck-name").value =
    current.preset ? "" : current.name.replace(" (meu baralho)", "");
  document.querySelector("#builder-message").textContent =
    `Começando a partir de “${current.name}”. Ajuste as cópias e salve com um nome seu.`;
  showOnlyScreen(builderScreen);
  renderBuilder();
});
document.querySelector("#back-to-duel").addEventListener("click", () => {
  showOnlyScreen(duelScreen);
  refreshDuelScreen();
});
document.querySelector("#builder-search").addEventListener("input", renderBuilder);
["#builder-type", "#builder-biome"].forEach((selector) => {
  document.querySelector(selector).addEventListener("change", renderBuilder);
});
document.querySelector("#builder-grid").addEventListener("click", (event) => {
  const add = event.target.closest("[data-builder-add]");
  const remove = event.target.closest("[data-builder-remove]");
  if (add) {
    const card = CARDS_BY_ID.get(add.dataset.builderAdd);
    const copies = builderCounts().get(card.id) || 0;
    if (card.type === ENERGY_CARD_TYPE || copies < MAX_COPIES_PER_CARD) {
      builderDeckIds.push(card.id);
      renderBuilder();
    }
  } else if (remove) {
    const index = builderDeckIds.lastIndexOf(remove.dataset.builderRemove);
    if (index >= 0) builderDeckIds.splice(index, 1);
    renderBuilder();
  }
});
document.querySelector("#clear-deck").addEventListener("click", () => {
  builderDeckIds = [];
  renderBuilder();
});
document.querySelector("#save-deck").addEventListener("click", () => {
  const name = document.querySelector("#builder-deck-name").value.trim();
  const message = document.querySelector("#builder-message");
  const validation = validateDeck(builderDeckIds);
  if (!validation.valid) {
    message.textContent = validation.errors.join(" ");
    return;
  }
  if (!name) {
    message.textContent = "Dê um nome ao baralho para salvar.";
    document.querySelector("#builder-deck-name").focus();
    return;
  }
  const decks = loadSavedDecks().filter((deck) => deck.name !== name);
  decks.push({ name, cards: [...builderDeckIds] });
  if (!storeSavedDecks(decks)) {
    message.textContent = "Não consegui salvar neste navegador.";
    return;
  }
  message.textContent = `Baralho “${name}” salvo. Ele já aparece na tela do Duelo.`;
  showOnlyScreen(duelScreen);
  refreshDuelScreen();
  const playerDeck = document.querySelector("#duel-player-deck");
  fillDeckSelect(playerDeck, `salvo-${decks.length - 1}`);
  refreshDuelScreen();
  document.querySelector("#duel-message").textContent =
    `Baralho “${name}” salvo e selecionado. Bom duelo!`;
});

// Menu principal (tela de abertura)
[["#open-classic", classicScreen, "#start-game"],
 ["#open-campaign", campaignScreen, "#back-from-campaign"],
 ["#open-options", optionsScreen, "#back-from-options"],
 ["#open-credits", creditsScreen, "#back-from-credits"]
].forEach(([selector, screen, focusSelector]) => {
  document.querySelector(selector)?.addEventListener("click", () => {
    showMenuScreen(screen);
    document.querySelector(focusSelector)?.focus();
  });
});
[["#back-from-classic", "#open-classic"],
 ["#back-from-campaign", "#open-campaign"],
 ["#back-from-options", "#open-options"],
 ["#back-from-credits", "#open-credits"]
].forEach(([selector, focusSelector]) => {
  document.querySelector(selector)?.addEventListener("click", () => {
    showMenuScreen(startScreen);
    document.querySelector(focusSelector)?.focus();
  });
});
document.querySelector(".menu-grid")?.addEventListener("keydown", (event) => {
  const cards = [...document.querySelectorAll(".menu-card")];
  const index = cards.indexOf(document.activeElement);
  if (index < 0) return;
  const columns = Math.max(1, getComputedStyle(document.querySelector(".menu-grid"))
    .gridTemplateColumns.split(" ").filter(Boolean).length);
  const moves = {
    ArrowRight: index + 1, ArrowLeft: index - 1,
    ArrowDown: index + columns, ArrowUp: index - columns,
    Home: 0, End: cards.length - 1
  };
  if (event.key in moves) {
    event.preventDefault();
    cards[Math.min(cards.length - 1, Math.max(0, moves[event.key]))]?.focus();
  }
});

if (window.location.protocol === "file:") {
  document.querySelector("#local-launch-message").hidden = false;
  document.querySelector("#start-game").disabled = true;
  document.querySelector("#start-game").textContent = "Abra iniciar-jogo.bat";
}
