export const TAXONOMIC_GROUPS = {
  invertebrados: { label: "Invertebrados Bizarros", color: "invertebrados" },
  "anfibios-repteis": { label: "Anfíbios & Répteis", color: "anfibios-repteis" },
  "aves-mamiferos": { label: "Aves & Mamíferos", color: "aves-mamiferos" },
  "outros-organismos": { label: "Outros Organismos Visíveis", color: "folclore" },
  folclore: { label: "Folclore", symbol: "L", color: "folclore" }
};

export const FOLKLORE_GUIDES = {
  curupira: { name: "Curupira", theme: "Invertebrados rasteiros e povo miúdo da mata" },
  saci: { name: "Saci-Pererê", theme: "Bichos rápidos, saltadores e cheios de truques" },
  caipora: { name: "Caipora", theme: "Mamíferos estranhos e guardiões da floresta" },
  boitatá: { name: "Boitatá", theme: "Anfíbios, répteis e criaturas noturnas ou úmidas" },
  fulozinha: { name: "Comadre Fulozinha", theme: "Flora viva, seres encantados e organismos da Caatinga" }
};

export const BIOMES = {
  amazonia: { label: "Amazônia", symbol: "A", color: "amazonia" },
  "mata-atlantica": { label: "Mata Atlântica", symbol: "M", color: "mata-atlantica" },
  caatinga: { label: "Caatinga", symbol: "C", color: "caatinga" },
  cerrado: { label: "Cerrado", symbol: "E", color: "cerrado" },
  pantanal: { label: "Pantanal", symbol: "T", color: "pantanal" },
  pampa: { label: "Pampa", symbol: "P", color: "pampa" }
};

export const INVOKERS = {
  amazonia: { name: "Curupira", emoji: "🔥", title: "Guardião da Amazônia", biome: "amazonia" },
  "amazonia-cuca": { name: "Cuca", emoji: "🐊", title: "Guardadora da Amazônia", biome: "amazonia" },
  "mata-atlantica": { name: "Iara", emoji: "🌊", title: "Guardiã da Mata Atlântica", biome: "mata-atlantica" },
  caatinga: { name: "Comadre Fulozinha", emoji: "🌿", title: "Invocadora da Caatinga", biome: "caatinga" },
  cerrado: { name: "Saci", emoji: "🌪️", title: "Invocador do Cerrado", biome: "cerrado" },
  pantanal: { name: "Boitatá", emoji: "🐍", title: "Serpente ígnea do Pantanal", biome: "pantanal" },
  pampa: { name: "Caipora", emoji: "🦌", title: "Guardião dos Pampas", biome: "pampa" }
};

export const ENERGY_KEYS = Object.keys(BIOMES);
export const ENERGY_CARD_TYPE = "Energia";
export const GENERIC_COST_KEY = "generic";
export const GENERIC_COST_LABEL = "Energia Natural";
export const MIN_DECK_SIZE = 41;
const NEUTRAL_COST = Object.fromEntries([...ENERGY_KEYS, GENERIC_COST_KEY].map((key) => [key, 0]));
const VALID_CARD_TYPES = new Set([
  "Criatura",
  "Muralha",
  ENERGY_CARD_TYPE,
  "Acessório",
  "Efeito",
  "Fenômeno"
]);

export function normalizeCard(rawCard) {
  return {
    ...rawCard,
    biomes: Array.isArray(rawCard.biomes) ? [...rawCard.biomes] : [],
    visualScale: rawCard.visualScale || "Visível a olho nu",
    guide: rawCard.guide || null,
    cost: { ...NEUTRAL_COST, ...(rawCard.cost || {}) },
    abilities: Array.isArray(rawCard.abilities)
      ? rawCard.abilities.map((ability) => ({ ...ability }))
      : [],
    attack: rawCard.attack ?? null,
    defense: rawCard.defense ?? null,
    image: rawCard.image || "",
    emoji: rawCard.emoji || "✦"
  };
}

const RAW_CARD_DATA = [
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
    id: "manto-da-floresta",
    name: "Manto da Floresta",
    group: "folclore",
    biomes: ["amazonia"],
    cost: { ...NEUTRAL_COST, generic: 2 },
    type: "Efeito",
    target: "ally",
    attack: null,
    defense: null,
    abilities: [{ trigger: "target", kind: "shield", value: 2 }],
    description: "Efeito de proteção: jogue a carta e depois escolha uma criatura aliada para receber 2 de escudo.",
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
    description: "Adiciona Energia da Amazônia e aumenta sua capacidade; a Energia gasta só é renovada no início do seu próximo turno.",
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
    description: "Adiciona Energia da Amazônia e aumenta sua capacidade; a Energia gasta só é renovada no início do seu próximo turno.",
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
    description: "Adiciona Energia da Amazônia e aumenta sua capacidade; a Energia gasta só é renovada no início do seu próximo turno.",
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
    description: "Adiciona Energia da Amazônia e aumenta sua capacidade; a Energia gasta só é renovada no início do seu próximo turno.",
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
    description: "Adiciona Energia do Cerrado e aumenta sua capacidade; a Energia gasta só é renovada no início do seu próximo turno.",
    produces: "cerrado",
    image: "",
    emoji: "🌾"
  },
  {
    id: "harpia",
    name: "Harpia",
    scientificName: "Harpia harpyja",
    group: "aves-mamiferos",
    biomes: ["amazonia", "mata-atlantica"],
    cost: { ...NEUTRAL_COST, generic: 2, amazonia: 1 },
    type: "Criatura",
    attack: 3,
    defense: 3,
    abilities: [{ kind: "flying" }],
    description: "Voar: só pode ser interceptada ou bloqueada por criaturas com Voar ou Alcance.",
    image: "",
    emoji: "🦅"
  },
  {
    id: "sucuri-verde",
    name: "Sucuri-verde",
    scientificName: "Eunectes murinus",
    group: "anfibios-repteis",
    biomes: ["amazonia", "pantanal", "cerrado"],
    cost: { ...NEUTRAL_COST, generic: 2, amazonia: 1 },
    type: "Criatura",
    attack: 3,
    defense: 5,
    abilities: [{ kind: "reach" }],
    description: "Alcance: pode interceptar e bloquear criaturas com Voar.",
    image: "",
    emoji: "🐍"
  },
  {
    id: "anta-brasileira",
    name: "Anta-brasileira",
    scientificName: "Tapirus terrestris",
    group: "aves-mamiferos",
    biomes: ["amazonia", "cerrado", "mata-atlantica", "pantanal"],
    cost: { ...NEUTRAL_COST, generic: 2, amazonia: 1 },
    type: "Criatura",
    attack: 4,
    defense: 4,
    abilities: [{ kind: "trample" }],
    description: "Atropelar: o dano excedente ao derrotar um bloqueador atinge o Equilíbrio rival.",
    image: "",
    emoji: "🐗"
  },
  {
    id: "lagarto-teiu",
    name: "Lagarto-teiú",
    scientificName: "Salvator merianae",
    group: "anfibios-repteis",
    biomes: ["cerrado", "caatinga", "mata-atlantica", "pampa"],
    cost: { ...NEUTRAL_COST, generic: 1, cerrado: 1 },
    type: "Criatura",
    attack: 2,
    defense: 3,
    abilities: [{ kind: "regeneration" }],
    description: "Regeneração: ative para sobreviver a dano letal e retornar para perto do invocador.",
    image: "",
    emoji: "🦎"
  },
  {
    id: "jararaca",
    name: "Jararaca",
    scientificName: "Bothrops jararaca",
    group: "anfibios-repteis",
    biomes: ["mata-atlantica", "cerrado"],
    cost: { ...NEUTRAL_COST, generic: 1, cerrado: 1 },
    type: "Criatura",
    attack: 3,
    defense: 2,
    abilities: [{ kind: "firstStrike" }],
    description: "Iniciativa: causa dano antes no confronto; se derrotar a rival, evita o contra-ataque.",
    image: "",
    emoji: "🐍"
  },
  {
    id: "barreira-de-taquara",
    name: "Barreira de Taquara",
    scientificName: "Guadua weberbaueri",
    biomes: ["amazonia", "cerrado", "mata-atlantica"],
    cost: { ...NEUTRAL_COST, generic: 1 },
    type: "Muralha",
    attack: 0,
    defense: 6,
    abilities: [{ kind: "wall" }],
    description: "Muralha: permanece imóvel no campo e serve como bloqueadora resistente.",
    image: "",
    emoji: "🎋"
  },
  {
    id: "cachoeira-da-serra",
    name: "Cachoeira da Serra",
    biomes: ["mata-atlantica"],
    cost: { ...NEUTRAL_COST },
    type: ENERGY_CARD_TYPE,
    attack: null,
    defense: null,
    abilities: [],
    description: "Adiciona Energia da Mata Atlântica e aumenta sua capacidade; a Energia gasta só é renovada no início do seu próximo turno.",
    produces: "mata-atlantica",
    image: "",
    emoji: "💧"
  },
  {
    id: "mico-leao-dourado",
    name: "Mico-leão-dourado",
    scientificName: "Leontopithecus rosalia",
    group: "aves-mamiferos",
    biomes: ["mata-atlantica"],
    cost: { ...NEUTRAL_COST, generic: 1, "mata-atlantica": 1 },
    type: "Criatura",
    attack: 2,
    defense: 3,
    abilities: [{ kind: "reach" }],
    description: "Alcance: ágil entre as copas, pode interceptar criaturas voadoras.",
    image: "",
    emoji: "🐒"
  },
  {
    id: "cacto-mandacaru",
    name: "Cacto Mandacaru",
    biomes: ["caatinga"],
    cost: { ...NEUTRAL_COST },
    type: ENERGY_CARD_TYPE,
    attack: null,
    defense: null,
    abilities: [],
    description: "Adiciona Energia da Caatinga e aumenta sua capacidade; a Energia gasta só é renovada no início do seu próximo turno.",
    produces: "caatinga",
    image: "",
    emoji: "🌵"
  },
  {
    id: "tatu-bola",
    name: "Tatu-bola",
    scientificName: "Tolypeutes tricinctus",
    group: "aves-mamiferos",
    biomes: ["caatinga", "cerrado"],
    cost: { ...NEUTRAL_COST, generic: 1, caatinga: 1 },
    type: "Criatura",
    attack: 2,
    defense: 4,
    abilities: [{ trigger: "enter", kind: "shield", value: 1 }],
    description: "Carapaça fechada: entra em campo com 1 ponto de escudo.",
    image: "",
    emoji: "🦔"
  },
  {
    id: "baia-pantaneira",
    name: "Baía Pantaneira",
    biomes: ["pantanal"],
    cost: { ...NEUTRAL_COST },
    type: ENERGY_CARD_TYPE,
    attack: null,
    defense: null,
    abilities: [],
    description: "Adiciona Energia do Pantanal e aumenta sua capacidade; a Energia gasta só é renovada no início do seu próximo turno.",
    produces: "pantanal",
    image: "",
    emoji: "🪷"
  },
  {
    id: "tuiuiu",
    name: "Tuiuiú",
    scientificName: "Jabiru mycteria",
    group: "aves-mamiferos",
    biomes: ["pantanal", "cerrado"],
    cost: { ...NEUTRAL_COST, generic: 1, pantanal: 1 },
    type: "Criatura",
    attack: 3,
    defense: 3,
    abilities: [{ kind: "flying" }],
    description: "Voar: cruza os céus do Pantanal e só é bloqueado por Voar ou Alcance.",
    image: "",
    emoji: "🦢"
  },
  {
    id: "jacare-do-pantanal",
    name: "Jacaré-do-pantanal",
    scientificName: "Caiman yacare",
    group: "anfibios-repteis",
    biomes: ["pantanal"],
    cost: { ...NEUTRAL_COST, generic: 2, pantanal: 1 },
    type: "Criatura",
    attack: 4,
    defense: 5,
    abilities: [{ trigger: "block", kind: "bonusDefense", value: 1 }],
    description: "Couro blindado: recebe +1 de defesa quando bloqueia.",
    image: "",
    emoji: "🐊"
  },
  {
    id: "coxilha-dos-pampas",
    name: "Coxilha dos Pampas",
    biomes: ["pampa"],
    cost: { ...NEUTRAL_COST },
    type: ENERGY_CARD_TYPE,
    attack: null,
    defense: null,
    abilities: [],
    description: "Adiciona Energia do Pampa e aumenta sua capacidade; a Energia gasta só é renovada no início do seu próximo turno.",
    produces: "pampa",
    image: "",
    emoji: "🌿"
  },
  {
    id: "quero-quero",
    name: "Quero-quero",
    scientificName: "Vanellus chilensis",
    group: "aves-mamiferos",
    biomes: ["pampa", "mata-atlantica", "pantanal"],
    cost: { ...NEUTRAL_COST, generic: 1, pampa: 1 },
    type: "Criatura",
    attack: 2,
    defense: 2,
    abilities: [{ kind: "flying" }, { kind: "firstStrike" }],
    description: "Voar e Iniciativa: ataca pelos ares e golpeia antes no confronto.",
    image: "",
    emoji: "🐦"
  },
  {
    id: "escorpiao-amazonico",
    name: "Escorpião-amazônico",
    scientificName: "Tityus obscurus",
    group: "invertebrados",
    guide: "curupira",
    visualScale: "Visível a olho nu",
    biomes: ["amazonia"],
    cost: { ...NEUTRAL_COST, generic: 1, amazonia: 1 },
    type: "Criatura",
    attack: 2,
    defense: 2,
    abilities: [{ kind: "venom", value: 1 }],
    description: "Veneno: causa 1 de dano extra ao ferir além da defesa do alvo.",
    image: "",
    emoji: "🦂"
  },
  {
    id: "perereca-sapo-da-mao",
    name: "Perereca-de-mão",
    scientificName: "Cophomantinae",
    group: "anfibios-repteis",
    guide: "boitatá",
    visualScale: "Visível a olho nu",
    biomes: ["amazonia", "mata-atlantica"],
    cost: { ...NEUTRAL_COST, generic: 1, amazonia: 1 },
    type: "Criatura",
    attack: 1,
    defense: 3,
    abilities: [{ kind: "flying" }],
    description: "Salto noturno: voa sobre o campo e só pode ser bloqueada por Voar ou Alcance.",
    image: "",
    emoji: "🐸"
  },
  {
    id: "tamandua-colar",
    name: "Tamanduá-mirim",
    scientificName: "Tamandua tetradactyla",
    group: "aves-mamiferos",
    guide: "caipora",
    visualScale: "Visível a olho nu",
    biomes: ["amazonia", "cerrado", "pantanal"],
    cost: { ...NEUTRAL_COST, generic: 2, amazonia: 1 },
    type: "Criatura",
    attack: 3,
    defense: 4,
    abilities: [{ trigger: "block", kind: "bonusDefense", value: 1 }],
    description: "Guarda da copa: recebe +1 de defesa ao bloquear.",
    image: "",
    emoji: "🐾"
  },
  {
    id: "cogumelo-fantasma",
    name: "Cogumelo-fantasma",
    scientificName: "Dictyophora indusiata",
    group: "outros-organismos",
    guide: "fulozinha",
    visualScale: "Visível a olho nu",
    biomes: ["amazonia", "mata-atlantica"],
    cost: { ...NEUTRAL_COST, generic: 1, amazonia: 1 },
    type: "Criatura",
    attack: 1,
    defense: 4,
    abilities: [{ kind: "regeneration" }],
    description: "Rede viva: pode regenerar-se quando a Defesa seria reduzida a zero.",
    image: "",
    emoji: "🍄"
  },
  {
    id: "lacraia-bicolor",
    name: "Lacraia-bicolor",
    scientificName: "Scolopendra viridicornis",
    group: "invertebrados",
    guide: "curupira",
    visualScale: "Visível a olho nu",
    biomes: ["mata-atlantica"],
    cost: { ...NEUTRAL_COST, generic: 1, "mata-atlantica": 1 },
    type: "Criatura",
    attack: 3,
    defense: 2,
    abilities: [{ kind: "firstStrike" }],
    description: "Ataque veloz: causa dano antes no confronto.",
    image: "",
    emoji: "🐛"
  },
  {
    id: "sapo-martelo",
    name: "Sapo-martelo",
    scientificName: "Boana faber",
    group: "anfibios-repteis",
    guide: "boitatá",
    visualScale: "Visível a olho nu",
    biomes: ["mata-atlantica", "cerrado"],
    cost: { ...NEUTRAL_COST, generic: 1, "mata-atlantica": 1 },
    type: "Criatura",
    attack: 2,
    defense: 3,
    abilities: [{ kind: "reach" }],
    description: "Canto profundo: possui Alcance contra criaturas voadoras.",
    image: "",
    emoji: "🐸"
  },
  {
    id: "muriqui-do-sul",
    name: "Muriqui-do-sul",
    scientificName: "Brachyteles arachnoides",
    group: "aves-mamiferos",
    guide: "caipora",
    visualScale: "Visível a olho nu",
    biomes: ["mata-atlantica"],
    cost: { ...NEUTRAL_COST, generic: 3, "mata-atlantica": 1 },
    type: "Criatura",
    attack: 4,
    defense: 5,
    abilities: [{ trigger: "allyAttack", kind: "swarm", value: 1 }],
    description: "Bando guardião: ganha +1 de ataque enquanto outra aliada ataca.",
    image: "",
    emoji: "🐒"
  },
  {
    id: "bromelia-cobra",
    name: "Bromélia-cobra",
    scientificName: "Hohenbergia stellata",
    group: "outros-organismos",
    guide: "fulozinha",
    visualScale: "Visível a olho nu",
    biomes: ["mata-atlantica", "caatinga"],
    cost: { ...NEUTRAL_COST, generic: 1, "mata-atlantica": 1 },
    type: "Acessório",
    target: "ally",
    attackBonus: 1,
    defenseBonus: 1,
    abilities: [],
    description: "Espiral botânica: equipa uma aliada com +1 de ataque e defesa.",
    image: "",
    emoji: "🌿"
  },
  {
    id: "besouro-saltador",
    name: "Besouro-saltador",
    scientificName: "Graphipterus sp.",
    group: "invertebrados",
    guide: "saci",
    visualScale: "Visível a olho nu",
    biomes: ["caatinga", "cerrado"],
    cost: { ...NEUTRAL_COST, generic: 1, caatinga: 1 },
    type: "Criatura",
    attack: 2,
    defense: 1,
    abilities: [{ kind: "firstStrike" }],
    description: "Truque veloz: golpeia antes e surpreende bloqueadores.",
    image: "",
    emoji: "🪲"
  },
  {
    id: "lagartixa-da-pedra",
    name: "Lagartixa-da-pedra",
    scientificName: "Tropidurus semitaeniatus",
    group: "anfibios-repteis",
    guide: "boitatá",
    visualScale: "Visível a olho nu",
    biomes: ["caatinga"],
    cost: { ...NEUTRAL_COST, caatinga: 1 },
    type: "Criatura",
    attack: 1,
    defense: 3,
    abilities: [{ trigger: "block", kind: "bonusDefense", value: 1 }],
    description: "Camuflagem rupestre: recebe +1 de defesa ao bloquear.",
    image: "",
    emoji: "🦎"
  },
  {
    id: "morcego-dedo",
    name: "Morcego-de-dedo",
    scientificName: "Leptonycteris curasoae",
    group: "aves-mamiferos",
    guide: "saci",
    visualScale: "Visível a olho nu",
    biomes: ["caatinga", "cerrado"],
    cost: { ...NEUTRAL_COST, generic: 1, caatinga: 1 },
    type: "Criatura",
    attack: 2,
    defense: 2,
    abilities: [{ kind: "flying" }],
    description: "Voo no breu: pode voar pelo campo e evitar bloqueadores terrestres.",
    image: "",
    emoji: "🦇"
  },
  {
    id: "mandacaru-fantasma",
    name: "Mandacaru-fantasma",
    scientificName: "Cereus jamacaru",
    group: "outros-organismos",
    guide: "fulozinha",
    visualScale: "Visível a olho nu",
    biomes: ["caatinga", "cerrado"],
    cost: { ...NEUTRAL_COST, generic: 2, caatinga: 1 },
    type: "Muralha",
    attack: 1,
    defense: 6,
    abilities: [{ kind: "wall" }],
    description: "Espinhos encantados: muralha resistente que permanece no campo.",
    image: "",
    emoji: "🌵"
  },
  {
    id: "cupim-rei",
    name: "Cupim-rei",
    scientificName: "Syntermes dirus",
    group: "invertebrados",
    guide: "curupira",
    visualScale: "Visível a olho nu",
    biomes: ["cerrado"],
    cost: { ...NEUTRAL_COST, cerrado: 1 },
    type: "Criatura",
    attack: 1,
    defense: 4,
    abilities: [{ trigger: "allyAttack", kind: "swarm", value: 1 }],
    description: "Colônia: ganha força quando outra criatura aliada ataca.",
    image: "",
    emoji: "🐜"
  },
  {
    id: "jararaca-cipo",
    name: "Jararaca-de-cipó",
    scientificName: "Bothrops bilineatus",
    group: "anfibios-repteis",
    guide: "boitatá",
    visualScale: "Visível a olho nu",
    biomes: ["cerrado", "amazonia"],
    cost: { ...NEUTRAL_COST, generic: 2, cerrado: 1 },
    type: "Criatura",
    attack: 4,
    defense: 2,
    abilities: [{ kind: "venom", value: 1 }],
    description: "Olhar de serpente: adiciona veneno ao dano que causa.",
    image: "",
    emoji: "🐍"
  },
  {
    id: "lobo-cerrado",
    name: "Lobo-guará jovem",
    scientificName: "Chrysocyon brachyurus",
    group: "aves-mamiferos",
    guide: "caipora",
    visualScale: "Visível a olho nu",
    biomes: ["cerrado", "pampa"],
    cost: { ...NEUTRAL_COST, generic: 2, cerrado: 1 },
    type: "Criatura",
    attack: 3,
    defense: 4,
    abilities: [{ trigger: "attack", kind: "bonusAttack", value: 1 }],
    description: "Corrida campestre: recebe +1 de ataque ao avançar.",
    image: "",
    emoji: "🐺"
  },
  {
    id: "planta-carnivora-saci",
    name: "Dioneia-encantada",
    scientificName: "Drosera burmannii",
    group: "outros-organismos",
    guide: "fulozinha",
    visualScale: "Visível a olho nu",
    biomes: ["cerrado", "caatinga"],
    cost: { ...NEUTRAL_COST, cerrado: 1 },
    type: "Criatura",
    attack: 2,
    defense: 2,
    abilities: [{ kind: "venom", value: 1 }],
    description: "Armadilha fascinante: criaturas feridas recebem dano extra de veneno.",
    image: "",
    emoji: "🪴"
  },
  {
    id: "aranha-dagua",
    name: "Aranha-d'água",
    scientificName: "Dolomedes triton",
    group: "invertebrados",
    guide: "saci",
    visualScale: "Visível a olho nu",
    biomes: ["pantanal"],
    cost: { ...NEUTRAL_COST, generic: 1, pantanal: 1 },
    type: "Criatura",
    attack: 2,
    defense: 2,
    abilities: [{ kind: "reach" }],
    description: "Na superfície: Alcance contra inimigos voadores.",
    image: "",
    emoji: "🕷️"
  },
  {
    id: "cobra-dagua",
    name: "Cobra-d'água",
    scientificName: "Hydrodynastes gigas",
    group: "anfibios-repteis",
    guide: "boitatá",
    visualScale: "Visível a olho nu",
    biomes: ["pantanal", "amazonia"],
    cost: { ...NEUTRAL_COST, generic: 2, pantanal: 1 },
    type: "Criatura",
    attack: 3,
    defense: 4,
    abilities: [{ kind: "venom", value: 1 }],
    description: "Emboscada pantaneira: seu veneno fere criaturas que bloqueiam.",
    image: "",
    emoji: "🐍"
  },
  {
    id: "lontra-pantaneira",
    name: "Lontra-pantaneira",
    scientificName: "Lontra longicaudis",
    group: "aves-mamiferos",
    guide: "caipora",
    visualScale: "Visível a olho nu",
    biomes: ["pantanal"],
    cost: { ...NEUTRAL_COST, generic: 2, pantanal: 1 },
    type: "Criatura",
    attack: 3,
    defense: 3,
    abilities: [{ kind: "swarm", trigger: "allyAttack", value: 1 }],
    description: "Nado em grupo: ganha +1 de ataque com outra criatura aliada.",
    image: "",
    emoji: "🦦"
  },
  {
    id: "nenufar-fantasma",
    name: "Ninfeia-fantasma",
    scientificName: "Victoria amazonica",
    group: "outros-organismos",
    guide: "fulozinha",
    visualScale: "Visível a olho nu",
    biomes: ["pantanal", "amazonia"],
    cost: { ...NEUTRAL_COST, pantanal: 1 },
    type: "Muralha",
    attack: 0,
    defense: 5,
    abilities: [{ kind: "wall" }],
    description: "Prancha encantada: muralha que cobre rios e baías.",
    image: "",
    emoji: "🪷"
  },
  {
    id: "tatu-pampa",
    name: "Tatu-pampa",
    scientificName: "Dasypus novemcinctus",
    group: "aves-mamiferos",
    guide: "caipora",
    visualScale: "Visível a olho nu",
    biomes: ["pampa", "cerrado"],
    cost: { ...NEUTRAL_COST, generic: 1, pampa: 1 },
    type: "Criatura",
    attack: 2,
    defense: 4,
    abilities: [{ trigger: "block", kind: "bonusDefense", value: 1 }],
    description: "Carapaça campestre: recebe +1 de defesa ao bloquear.",
    image: "",
    emoji: "🦔"
  },
  {
    id: "falso-cobra-cega",
    name: "Cobra-cega",
    scientificName: "Amphisbaena heterozonata",
    group: "anfibios-repteis",
    guide: "boitatá",
    visualScale: "Visível a olho nu",
    biomes: ["pampa", "cerrado"],
    cost: { ...NEUTRAL_COST, pampa: 1 },
    type: "Criatura",
    attack: 2,
    defense: 3,
    abilities: [{ kind: "regeneration" }],
    description: "Sob a terra: pode regenerar-se antes do dano letal.",
    image: "",
    emoji: "🐍"
  },
  {
    id: "joaninha-dos-pampas",
    name: "Joaninha-dos-pampas",
    scientificName: "Eriopis connexa",
    group: "invertebrados",
    guide: "saci",
    visualScale: "Visível a olho nu",
    biomes: ["pampa"],
    cost: { ...NEUTRAL_COST, pampa: 1 },
    type: "Criatura",
    attack: 2,
    defense: 1,
    abilities: [{ kind: "flying" }, { kind: "firstStrike" }],
    description: "Pontos ocultos: voa e causa dano antes no confronto.",
    image: "",
    emoji: "🐞"
  },
  {
    id: "grama-guardiã",
    name: "Grama-guardiã",
    scientificName: "Eryngium horridum",
    group: "outros-organismos",
    guide: "fulozinha",
    visualScale: "Visível a olho nu",
    biomes: ["pampa", "caatinga"],
    cost: { ...NEUTRAL_COST, generic: 1, pampa: 1 },
    type: "Criatura",
    attack: 1,
    defense: 5,
    abilities: [{ kind: "wall" }],
    description: "Muralha botânica: permanece imóvel protegendo o campo.",
    image: "",
    emoji: "🌾"
  }
];

export const CARD_DATA = RAW_CARD_DATA.map(normalizeCard);
export const CARDS_BY_ID = new Map(CARD_DATA.map((card) => [card.id, card]));

export function validateCardCatalog(cards = CARD_DATA, deckIds = STARTER_DECK) {
  const validCostKeys = new Set([...ENERGY_KEYS, GENERIC_COST_KEY]);
  const seenIds = new Set();

  cards.forEach((card) => {
    if (!card.id || !card.name) {
      throw new Error("Toda carta precisa ter id e name definidos.");
    }
    if (seenIds.has(card.id)) {
      throw new Error(`ID de carta duplicado no catálogo: ${card.id}.`);
    }
    seenIds.add(card.id);

    if (!VALID_CARD_TYPES.has(card.type)) {
      throw new Error(`${card.name} (${card.id}): tipo inválido "${card.type}".`);
    }
    if (card.group && !TAXONOMIC_GROUPS[card.group]) {
      throw new Error(`${card.name} (${card.id}): grupo inválido "${card.group}".`);
    }
    if (card.guide && !FOLKLORE_GUIDES[card.guide]) {
      throw new Error(`${card.name} (${card.id}): narrador folclórico inválido "${card.guide}".`);
    }
    if (!Array.isArray(card.biomes) || card.biomes.length === 0) {
      throw new Error(`${card.name} (${card.id}): informe ao menos um bioma.`);
    }
    card.biomes.forEach((biome) => {
      if (!ENERGY_KEYS.includes(biome)) {
        throw new Error(`${card.name} (${card.id}): bioma inválido "${biome}".`);
      }
    });
    Object.entries(card.cost || {}).forEach(([key, amount]) => {
      if (!validCostKeys.has(key)) {
        throw new Error(`${card.name} (${card.id}): chave de custo inválida "${key}".`);
      }
      if (!Number.isFinite(amount) || amount < 0) {
        throw new Error(`${card.name} (${card.id}): custo inválido para "${key}".`);
      }
    });
    ENERGY_KEYS.forEach((biome) => {
      if ((card.cost[biome] || 0) > 0 && !card.biomes.includes(biome)) {
        throw new Error(`${card.name} (${card.id}): exige energia "${biome}" fora dos seus biomas.`);
      }
    });
    if (card.type === ENERGY_CARD_TYPE) {
      if (!ENERGY_KEYS.includes(card.produces) || !card.biomes.includes(card.produces)) {
        throw new Error(`${card.name} (${card.id}): fonte de energia deve produzir um de seus biomas.`);
      }
    }
    if ((card.type === "Criatura" || card.type === "Muralha")
      && (!Number.isFinite(card.attack) || !Number.isFinite(card.defense))) {
      throw new Error(`${card.name} (${card.id}): criaturas e muralhas precisam de attack e defense numéricos.`);
    }
  });

  deckIds.forEach((cardId) => {
    if (!seenIds.has(cardId)) {
      throw new Error(`Carta "${cardId}" presente no baralho não existe no catálogo.`);
    }
  });
}

export const STARTER_DECK = [
  "escorpiao-amazonico",
  "escorpiao-amazonico",
  "formiga-tocandira",
  "formiga-tocandira",
  "lagartixa-da-pedra",
  "lagartixa-da-pedra",
  "aranha-armadeira",
  "aranha-armadeira",
  "caranguejeira-golias",
  "lacraia-bicolor",
  "perereca-sapo-da-mao",
  "tamandua-colar",
  "barreira-de-taquara",
  "muriqui-do-sul",
  "ema",
  "ema",
  "lobo-guara",
  "lobo-guara",
  "lagarto-teiu",
  "jararaca",
  "manto-da-floresta",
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

validateCardCatalog(CARD_DATA, STARTER_DECK);
