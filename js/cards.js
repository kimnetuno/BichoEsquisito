export const TAXONOMIC_GROUPS = {
  invertebrados: { label: "Invertebrados Bizarros", color: "invertebrados" },
  "anfibios-repteis": { label: "Anfíbios & Répteis", color: "anfibios-repteis" },
  "aves-mamiferos": { label: "Aves & Mamíferos", color: "aves-mamiferos" },
  folclore: { label: "Folclore", symbol: "L", color: "folclore" }
};

export const BIOMES = {
  amazonia: { label: "Amazônia", symbol: "A", color: "amazonia" },
  "mata-atlantica": { label: "Mata Atlântica", symbol: "M", color: "mata-atlantica" },
  caatinga: { label: "Caatinga", symbol: "C", color: "caatinga" },
  cerrado: { label: "Cerrado", symbol: "E", color: "cerrado" },
  pantanal: { label: "Pantanal", symbol: "T", color: "pantanal" },
  pampa: { label: "Pampa", symbol: "P", color: "pampa" }
};

export const ENERGY_KEYS = Object.keys(BIOMES);
export const ENERGY_CARD_TYPE = "Energia";
export const GENERIC_COST_KEY = "generic";
export const GENERIC_COST_LABEL = "Energia Natural";
export const MIN_DECK_SIZE = 41;
const NEUTRAL_COST = Object.fromEntries([...ENERGY_KEYS, GENERIC_COST_KEY].map((key) => [key, 0]));

export const CARD_DATA = [
  {
    id: "besouro-hercules",
    name: "Besouro-hércules",
    scientificName: "Dynastes hercules",
    group: "invertebrados",
    biomes: ["amazonia"],
    cost: { ...NEUTRAL_COST, generic: 1, amazonia: 1 },
    type: "Criatura",
    attack: 3,
    defense: 4,
    abilities: [{ trigger: "attack", kind: "bonusAttack", value: 1 }],
    description: "Chifre colossal: recebe +1 de ataque quando ataca.",
    image: "imagens/besouro-hercules.webp",
    emoji: "🪲"
  },
  {
    id: "formiga-tocandira",
    name: "Formiga-tocandira",
    scientificName: "Paraponera clavata",
    group: "invertebrados",
    biomes: ["amazonia"],
    cost: { ...NEUTRAL_COST, amazonia: 2 },
    type: "Criatura",
    attack: 2,
    defense: 3,
    abilities: [{ trigger: "allyAttack", kind: "swarm", value: 1 }],
    description: "Marcha em grupo: ganha +1 de ataque se outra criatura aliada atacar.",
    image: "",
    emoji: "🐜"
  },
  {
    id: "onca-pintada",
    name: "Onça-pintada",
    scientificName: "Panthera onca",
    group: "aves-mamiferos",
    biomes: ["amazonia", "mata-atlantica", "caatinga", "cerrado", "pantanal"],
    cost: { ...NEUTRAL_COST, generic: 3 },
    type: "Criatura",
    attack: 4,
    defense: 5,
    abilities: [{ trigger: "attack", kind: "bonusAttack", value: 1 }],
    description: "Investida: recebe +1 de ataque quando ataca.",
    image: "",
    emoji: "🐆"
  },
  {
    id: "ema",
    name: "Ema",
    scientificName: "Rhea americana",
    group: "aves-mamiferos",
    biomes: ["cerrado", "pantanal", "pampa"],
    cost: { ...NEUTRAL_COST, generic: 1, cerrado: 1 },
    type: "Criatura",
    attack: 2,
    defense: 3,
    abilities: [],
    description: "Passo ligeiro: criatura equilibrada, capaz de avançar cedo na batalha.",
    image: "",
    emoji: "🪶"
  },
  {
    id: "lobo-guara",
    name: "Lobo-guará",
    scientificName: "Chrysocyon brachyurus",
    group: "aves-mamiferos",
    biomes: ["cerrado", "pantanal", "mata-atlantica"],
    cost: { ...NEUTRAL_COST, generic: 2, cerrado: 1 },
    type: "Criatura",
    attack: 3,
    defense: 4,
    abilities: [{ trigger: "block", kind: "bonusDefense", value: 1 }],
    description: "Vigilante: recebe +1 de defesa quando bloqueia.",
    image: "",
    emoji: "🐺"
  },
  {
    id: "cipo-de-travessia",
    name: "Cipó de Travessia",
    biomes: ["amazonia", "cerrado"],
    cost: { ...NEUTRAL_COST, generic: 1 },
    type: "Acessório",
    target: "ally",
    attackBonus: 1,
    abilities: [],
    description: "Equipamento vegetal: a criatura aliada recebe +1 de ataque enquanto o cipó estiver ligado a ela.",
    image: "",
    emoji: "🌿"
  },
  {
    id: "rajada-de-poeira",
    name: "Rajada de Poeira",
    biomes: ["cerrado"],
    cost: { ...NEUTRAL_COST, generic: 1, cerrado: 1 },
    type: "Efeito",
    target: "enemy",
    abilities: [{ kind: "damage", value: 2 }],
    description: "Efeito imediato: causa 2 de dano a uma criatura rival.",
    image: "",
    emoji: "🌪️"
  },
  {
    id: "neblina-do-cerrado",
    name: "Neblina do Cerrado",
    biomes: ["cerrado"],
    cost: { ...NEUTRAL_COST, generic: 1, cerrado: 1 },
    type: "Fenômeno",
    durationMs: 8000,
    abilities: [{ kind: "slowEnemy", value: 0.5 }],
    description: "Por 8 segundos, as criaturas rivais avançam com metade da velocidade.",
    image: "",
    emoji: "🌫️"
  },
  {
    id: "jaguatirica",
    name: "Jaguatirica",
    scientificName: "Leopardus pardalis",
    group: "aves-mamiferos",
    biomes: ["amazonia"],
    cost: { ...NEUTRAL_COST, generic: 1, amazonia: 1 },
    type: "Criatura",
    attack: 2,
    defense: 3,
    abilities: [{ trigger: "block", kind: "bonusDefense", value: 1 }],
    description: "Passos silenciosos: recebe +1 de defesa quando bloqueia.",
    image: "",
    emoji: "🐈"
  },
  {
    id: "aranha-armadeira",
    name: "Aranha-armadeira",
    scientificName: "Phoneutria",
    group: "invertebrados",
    biomes: ["amazonia"],
    cost: { ...NEUTRAL_COST, generic: 1, amazonia: 1 },
    type: "Criatura",
    attack: 3,
    defense: 2,
    abilities: [{ trigger: "combat", kind: "venom", value: 1 }],
    description: "Veneno: criaturas feridas por ela recebem 1 de dano adicional.",
    image: "",
    emoji: "🕷️"
  },
  {
    id: "caranguejeira-golias",
    name: "Caranguejeira-golias",
    scientificName: "Theraphosa blondi",
    group: "invertebrados",
    biomes: ["amazonia"],
    cost: { ...NEUTRAL_COST, generic: 2, amazonia: 1 },
    type: "Criatura",
    attack: 4,
    defense: 5,
    abilities: [{ trigger: "enter", kind: "shield", value: 1 }],
    description: "Pelos protetores: entra em campo com 1 ponto de escudo.",
    image: "",
    emoji: "🕸️"
  },
  {
    id: "curupira",
    name: "Curupira",
    group: "folclore",
    biomes: ["amazonia"],
    cost: { ...NEUTRAL_COST, generic: 2 },
    type: "Fenômeno",
    target: "ally",
    attack: null,
    defense: null,
    abilities: [{ trigger: "target", kind: "shield", value: 2 }],
    description: "Proteção da mata: escolha uma criatura aliada para receber 2 de escudo.",
    image: "",
    emoji: "🔥"
  },
  {
    id: "clareira-da-amazonia",
    name: "Clareira da Amazônia",
    group: "invertebrados",
    biomes: ["amazonia"],
    cost: { ...NEUTRAL_COST },
    type: ENERGY_CARD_TYPE,
    attack: null,
    defense: null,
    abilities: [],
    description: "Adiciona Energia da Amazônia e aumenta sua capacidade; a Energia volta gradualmente.",
    produces: "amazonia",
    image: "",
    emoji: "☀️"
  },
  {
    id: "formigueiro-da-mata",
    name: "Formigueiro da Mata",
    group: "invertebrados",
    biomes: ["amazonia"],
    cost: { ...NEUTRAL_COST },
    type: ENERGY_CARD_TYPE,
    attack: null,
    defense: null,
    abilities: [],
    description: "Adiciona Energia da Amazônia e aumenta sua capacidade; a Energia volta gradualmente.",
    produces: "amazonia",
    image: "",
    emoji: "🐜"
  },
  {
    id: "trilha-dourada",
    name: "Trilha Dourada",
    group: "aves-mamiferos",
    biomes: ["amazonia"],
    cost: { ...NEUTRAL_COST },
    type: ENERGY_CARD_TYPE,
    attack: null,
    defense: null,
    abilities: [],
    description: "Adiciona Energia da Amazônia e aumenta sua capacidade; a Energia volta gradualmente.",
    produces: "amazonia",
    image: "",
    emoji: "🐾"
  },
  {
    id: "teia-entre-raizes",
    name: "Teia entre Raízes",
    group: "invertebrados",
    biomes: ["amazonia"],
    cost: { ...NEUTRAL_COST },
    type: ENERGY_CARD_TYPE,
    attack: null,
    defense: null,
    abilities: [],
    description: "Adiciona Energia da Amazônia e aumenta sua capacidade; a Energia volta gradualmente.",
    produces: "amazonia",
    image: "",
    emoji: "🕸️"
  },
  {
    id: "vereda-do-cerrado",
    name: "Vereda do Cerrado",
    biomes: ["cerrado"],
    cost: { ...NEUTRAL_COST },
    type: ENERGY_CARD_TYPE,
    attack: null,
    defense: null,
    abilities: [],
    description: "Adiciona Energia do Cerrado e aumenta sua capacidade; a Energia volta gradualmente.",
    produces: "cerrado",
    image: "",
    emoji: "🌾"
  }
];

export const STARTER_DECK = [
  ...["besouro-hercules", "formiga-tocandira", "jaguatirica"]
    .flatMap((id) => [id, id, id]),
  "onca-pintada",
  "onca-pintada",
  ...["aranha-armadeira", "caranguejeira-golias", "ema", "lobo-guara"]
    .flatMap((id) => [id, id]),
  "curupira",
  "curupira",
  "cipo-de-travessia",
  "rajada-de-poeira",
  "neblina-do-cerrado",
  ...[
    "clareira-da-amazonia",
    "clareira-da-amazonia",
    "clareira-da-amazonia",
    "clareira-da-amazonia"
  ],
  ...["formigueiro-da-mata", "trilha-dourada", "teia-entre-raizes"]
    .flatMap((id) => [id, id, id]),
  ...["vereda-do-cerrado", "vereda-do-cerrado", "vereda-do-cerrado", "vereda-do-cerrado"]
];
