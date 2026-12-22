import {
  BIOMES,
  CARD_DATA,
  CARDS_BY_ID,
  ENERGY_CARD_TYPE,
  ENERGY_KEYS,
  GENERIC_COST_KEY,
  INVOKERS
} from "./cards.js";

// Regras do modo Duelo: baralho de 40 cartas, no máximo 4 cópias de cada
// carta e Energias sem limite de cópias, como terreno básico.
export const DUEL_DECK_SIZE = 40;
export const MAX_COPIES_PER_CARD = 4;
export const RECOMMENDED_ENERGY_COUNT = 17;
export const LOW_ENERGY_WARNING = 12;

export function cardTotalCost(card) {
  return [...ENERGY_KEYS, GENERIC_COST_KEY]
    .reduce((total, key) => total + (card.cost[key] || 0), 0);
}

export function countDeckCards(deckIds) {
  const counts = new Map();
  deckIds.forEach((id) => counts.set(id, (counts.get(id) || 0) + 1));
  return counts;
}

// Valida um baralho do Duelo. Erros impedem jogar/salvar; avisos (pouca
// Energia, custo de bioma sem fonte) só alertam, sem bloquear.
export function validateDeck(deckIds) {
  const errors = [];
  const warnings = [];
  const counts = countDeckCards(deckIds);
  let energyCount = 0;
  const energyByBiome = Object.fromEntries(ENERGY_KEYS.map((key) => [key, 0]));
  const biomeCostCards = Object.fromEntries(ENERGY_KEYS.map((key) => [key, 0]));
  const curve = {};

  if (deckIds.length !== DUEL_DECK_SIZE) {
    errors.push(
      `O baralho do Duelo precisa ter ${DUEL_DECK_SIZE} cartas (agora tem ${deckIds.length}).`
    );
  }

  counts.forEach((copies, id) => {
    const card = CARDS_BY_ID.get(id);
    if (!card) {
      errors.push(`Carta desconhecida no baralho: ${id}.`);
      return;
    }
    if (card.type === ENERGY_CARD_TYPE) {
      energyCount += copies;
      if (card.produces) energyByBiome[card.produces] += copies;
      return;
    }
    if (copies > MAX_COPIES_PER_CARD) {
      errors.push(
        `${card.name} tem ${copies} cópias; o limite é ${MAX_COPIES_PER_CARD} por carta.`
      );
    }
    const cost = cardTotalCost(card);
    curve[cost] = (curve[cost] || 0) + copies;
    ENERGY_KEYS.forEach((biome) => {
      if ((card.cost[biome] || 0) > 0) biomeCostCards[biome] += copies;
    });
  });

  if (energyCount === 0) {
    errors.push("O baralho precisa de cartas de Energia para conjurar os bichos.");
  } else if (energyCount < LOW_ENERGY_WARNING) {
    warnings.push(
      `Pouca Energia: ${energyCount} fontes. O recomendado é perto de ${RECOMMENDED_ENERGY_COUNT} em ${DUEL_DECK_SIZE} cartas.`
    );
  }
  ENERGY_KEYS.forEach((biome) => {
    if (biomeCostCards[biome] > 0 && energyByBiome[biome] === 0) {
      warnings.push(
        `${biomeCostCards[biome]} carta(s) pedem semente de ${BIOMES[biome].label}, mas o baralho não tem Energia desse bioma.`
      );
    }
  });

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    size: deckIds.length,
    energyCount,
    energyByBiome,
    curve
  };
}

function pickPresetCards(biome, offset = 0) {
  const byType = (type) => CARD_DATA
    .filter((card) => card.type === type && card.biomes.includes(biome)
      // Só cartas pagáveis com a Energia do próprio bioma (+ naturais).
      && ENERGY_KEYS.every((key) => key === biome || !(card.cost[key] > 0)))
    .sort((left, right) =>
      (left.biomes.length - right.biomes.length)
      || (cardTotalCost(left) - cardTotalCost(right))
      || left.name.localeCompare(right.name, "pt-BR")
    );
  const rotate = (list) => (list.length
    ? list.slice(offset % list.length).concat(list.slice(0, offset % list.length))
    : list);
  const chosen = [];
  const take = (type, amount) => {
    rotate(byType(type)).slice(0, amount).forEach((card) => chosen.push(card.id));
  };
  take("Criatura", 16);
  take("Muralha", 2);
  take("Acessório", 2);
  take("Efeito", 2);
  take("Fenômeno", 1);
  // Completa com criaturas do bioma se algum tipo faltar (ex.: Pampa).
  const creatures = rotate(byType("Criatura"));
  let index = 0;
  while (chosen.length < DUEL_DECK_SIZE - RECOMMENDED_ENERGY_COUNT && creatures.length) {
    const candidate = creatures[index % creatures.length].id;
    if (chosen.filter((id) => id === candidate).length < MAX_COPIES_PER_CARD) {
      chosen.push(candidate);
    }
    index += 1;
  }
  return chosen.slice(0, DUEL_DECK_SIZE - RECOMMENDED_ENERGY_COUNT);
}

// Um baralho pronto por invocador, montado com cartas do bioma dele:
// 23 cartas do bioma + 17 Energias desse bioma = 40.
export const PRESET_DECKS = Object.entries(INVOKERS).map(([invokerId, invoker], index) => {
  const energyCard = CARD_DATA.find(
    (card) => card.type === ENERGY_CARD_TYPE && card.produces === invoker.biome
  );
  const cards = [
    ...pickPresetCards(invoker.biome, invokerId === "amazonia-cuca" ? 7 : 0),
    ...Array(RECOMMENDED_ENERGY_COUNT).fill(energyCard.id)
  ];
  return {
    id: `pronto-${invokerId}`,
    name: `${invoker.name} — ${BIOMES[invoker.biome].label}`,
    description: invoker.description || "",
    invokerId,
    biome: invoker.biome,
    cards,
    preset: true,
    order: index
  };
});

export function presetDeckForInvoker(invokerId) {
  return PRESET_DECKS.find((deck) => deck.invokerId === invokerId) || PRESET_DECKS[0];
}
