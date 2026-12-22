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

export const BIOME_COLOR_THEMES = {
  amazonia: { label: "Verde profundo", color: "#bfe3c8", background: "rgba(30, 86, 49, 0.55)", frame: "#1e5631", frameDark: "#0d2f1a" },
  "mata-atlantica": { label: "Verde névoa", color: "#e6f2d8", background: "rgba(127, 174, 109, 0.45)", frame: "#7fae6d", frameDark: "#33512f" },
  caatinga: { label: "Ocre de barro", color: "#ffe3b3", background: "rgba(201, 138, 61, 0.45)", frame: "#c98a3d", frameDark: "#7a4a1d" },
  cerrado: { label: "Vermelho-terra", color: "#ffd9a8", background: "rgba(182, 80, 46, 0.45)", frame: "#b6502e", frameDark: "#5e2415" },
  pantanal: { label: "Azul de água", color: "#cfeaff", background: "rgba(46, 111, 158, 0.5)", frame: "#2e6f9e", frameDark: "#143d5c" },
  pampa: { label: "Dourado de campo", color: "#fff0c2", background: "rgba(215, 185, 107, 0.45)", frame: "#d7b96b", frameDark: "#8a6d2f" }
};

export const INVOKERS = {
  amazonia: { name: "Curupira", emoji: "🔥", title: "Guardião da Amazônia", biome: "amazonia",
    description: "Mata fechada e bichos espertos: começo rápido, venenos e muralhas de raiz. Bom para a primeira partida." },
  "amazonia-cuca": { name: "Cuca", emoji: "🐊", title: "Guardadora da Amazônia", biome: "amazonia",
    description: "Amazônia pesada: criaturas grandes e resistentes que demoram um pouco mais, mas aguentam o tranco." },
  "mata-atlantica": { name: "Iara", emoji: "🌊", title: "Guardiã da Mata Atlântica", biome: "mata-atlantica",
    description: "Águas da serra: muitos bichos baratos e voadores, enxame e regeneração. Enche o campo cedo." },
  caatinga: { name: "Comadre Fulozinha", emoji: "🌿", title: "Invocadora da Caatinga", biome: "caatinga",
    description: "Sertão florido: espinhos, venenos e bichos teimosos que se defendem bem com pouca Energia." },
  cerrado: { name: "Saci", emoji: "🌪️", title: "Invocador do Cerrado", biome: "cerrado",
    description: "Capim dourado e redemoinho: ataque rápido, bote primeiro e truques que atordoam o rival." },
  pantanal: { name: "Boitatá", emoji: "🐍", title: "Serpente ígnea do Pantanal", biome: "pantanal",
    description: "Cheia e olhos de fogo: bichos de água grandes e muralhas de aguapé para segurar a marcha rival." },
  pampa: { name: "Caipora", emoji: "🦌", title: "Guardião dos Pampas", biome: "pampa",
    description: "Coxilhas do sul: defesa firme, muralha de espinilho e bichos de campo que não recuam." }
};

export const ENERGY_KEYS = Object.keys(BIOMES);
export const ENERGY_CARD_TYPE = "Energia";
export const GENERIC_COST_KEY = "generic";
export const GENERIC_COST_LABEL = "Energia Natural";
export const MIN_DECK_SIZE = 40;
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
  const card = { ...rawCard };
  delete card.affinity;
  return {
    ...card,
    biomes: Array.isArray(rawCard.biomes) ? [...rawCard.biomes] : [],
    visualScale: rawCard.visualScale || "Visível a olho nu",
    guide: rawCard.guide || null,
    cost: { ...NEUTRAL_COST, ...(rawCard.cost || {}) },
    abilities: Array.isArray(rawCard.abilities)
      ? rawCard.abilities.map((ability) => ({ ...ability }))
      : [],
    attack: rawCard.attack ?? null,
    defense: rawCard.defense ?? null,
    image: globalThis.__CARD_ART__?.[rawCard.id] || rawCard.image || `imagens/cartas/${rawCard.id}.webp`,
    emoji: rawCard.emoji || "✦"
  };
}

const creatureDescriptions = {
  bonusAttack: (value) => `Investida: recebe +${value} de ataque quando ataca.`,
  bonusDefense: (value) => `Olho aberto: recebe +${value} de defesa quando bloqueia.`,
  damage: (value) => `Golpe preciso: causa ${value} de dano adicional ao atingir uma rival.`,
  firstStrike: () => "Bote primeiro: ataca primeiro no combate. Se derrotar a rival, ela não revida.",
  flying: () => "Voa; só pode ser interceptada por criaturas com Voar ou Alcance.",
  reach: () => "Alcance: pode bloquear criaturas voadoras.",
  regeneration: () => "Regeneração: pode ser ativada para evitar dano letal.",
  shield: (value) => `Carapaça: entra em campo com ${value} de escudo.`,
  swarm: (value) => `Bando: recebe +${value} de ataque quando outra aliada ataca.`,
  trample: () => "Passa por cima: se derrotar quem a bloqueou, o dano que sobrar atinge o Equilíbrio rival. Exemplo: ataque 4 contra defesa 2, sobram 2 de dano no Equilíbrio.",
  venom: (value) => `Veneno: acrescenta ${value} de dano ao ferir uma rival.`,
  wall: () => "Muralha: pode se mover e bloquear, mas não pode atacar o invocador rival nem atingir o Equilíbrio dele."
};

function createCreature(spec) {
  const [
    id, name, scientificName, biomes, group, attack, defense,
    biomeCost, genericCost, abilityKind, abilityValue, emoji
  ] = spec;
  const ability = { kind: abilityKind };
  if (abilityValue) ability.value = abilityValue;
  if (abilityKind === "bonusAttack") ability.trigger = "attack";
  if (abilityKind === "bonusDefense") ability.trigger = "block";
  if (abilityKind === "swarm") ability.trigger = "allyAttack";
  if (abilityKind === "shield") ability.trigger = "enter";

  const cost = { generic: genericCost };
  if (biomeCost > 0) cost[biomes[0]] = biomeCost;

  return {
    id,
    name,
    scientificName,
    group,
    biomes,
    cost,
    type: "Criatura",
    attack,
    defense,
    abilities: [ability],
    description: creatureDescriptions[abilityKind](abilityValue),
    image: "",
    emoji
  };
}

// id, name, scientific name, biomes, group, attack, defense, biome cost, generic cost, ability, value, emoji
const creatures = [
  ["tamandua-bandeira", "Tamanduá-bandeira", "Myrmecophaga tridactyla", ["cerrado"], "aves-mamiferos", 2, 5, 1, 1, "bonusDefense", 1, "🐜"],
  ["tatu-canastra", "Tatu-canastra", "Priodontes maximus", ["pantanal"], "aves-mamiferos", 2, 6, 1, 2, "wall", 0, "🦔"],
  ["arara-azul-grande", "Arara-azul-grande", "Anodorhynchus hyacinthinus", ["pantanal"], "aves-mamiferos", 3, 3, 1, 2, "flying", 0, "🦜"],
  ["jabuti-piranga", "Jabuti-piranga", "Chelonoidis carbonarius", ["caatinga"], "anfibios-repteis", 1, 5, 1, 1, "shield", 1, "🐢"],
  ["mutum-de-penacho", "Mutum-de-penacho", "Crax fasciolata", ["cerrado"], "aves-mamiferos", 2, 4, 1, 1, "bonusDefense", 1, "🐦"],
  ["veado-campeiro", "Veado-campeiro", "Ozotoceros bezoarticus", ["pampa"], "aves-mamiferos", 3, 4, 1, 2, "regeneration", 0, "🦌"],
  ["peixe-boi-da-amazonia", "Peixe-boi-da-Amazônia", "Trichechus inunguis", ["amazonia"], "aves-mamiferos", 1, 6, 1, 2, "shield", 2, "🦭"],
  ["bugio-ruivo", "Bugio-ruivo", "Alouatta guariba", ["mata-atlantica"], "aves-mamiferos", 2, 4, 1, 1, "swarm", 1, "🐒"],

  ["boto-cor-de-rosa", "Boto-cor-de-rosa", "Inia geoffrensis", ["amazonia"], "aves-mamiferos", 3, 4, 1, 2, "reach", 0, "🐬"],
  ["ariranha", "Ariranha", "Pteronura brasiliensis", ["pantanal"], "aves-mamiferos", 3, 4, 1, 2, "swarm", 1, "🦦"],
  ["garca-moura", "Garça-moura", "Ardea cocoi", ["pantanal"], "aves-mamiferos", 2, 4, 1, 1, "flying", 0, "🪶"],
  ["martim-pescador-grande", "Martim-pescador-grande", "Megaceryle torquata", ["mata-atlantica"], "aves-mamiferos", 3, 2, 1, 1, "flying", 0, "🐦"],
  ["libelula-pantaneira", "Libélula-pantaneira", "Pantala flavescens", ["pantanal"], "invertebrados", 2, 2, 1, 0, "flying", 0, "🪰"],
  ["pirarucu", "Pirarucu", "Arapaima gigas", ["amazonia"], "anfibios-repteis", 4, 6, 1, 3, "reach", 0, "🐟"],
  ["surubim-pintado", "Surubim-pintado", "Pseudoplatystoma corruscans", ["pantanal"], "anfibios-repteis", 4, 4, 1, 2, "firstStrike", 0, "🐟"],
  ["tracaja", "Tracajá", "Podocnemis unifilis", ["amazonia"], "anfibios-repteis", 1, 4, 1, 1, "regeneration", 0, "🐢"],
  ["biguá", "Biguá", "Nannopterum brasilianum", ["pantanal"], "aves-mamiferos", 2, 3, 1, 1, "flying", 0, "🐦"],
  ["socoboia", "Socó-boi", "Tigrisoma lineatum", ["pantanal"], "aves-mamiferos", 2, 4, 1, 1, "reach", 0, "🪶"],
  ["cachara", "Cachara", "Pseudoplatystoma reticulatum", ["pantanal"], "anfibios-repteis", 3, 5, 1, 2, "bonusDefense", 1, "🐟"],
  ["perereca-de-vidro", "Perereca-de-vidro", "Vitreorana uranoscopa", ["mata-atlantica"], "anfibios-repteis", 1, 3, 1, 0, "reach", 0, "🐸"],

  ["cascavel", "Cascavel", "Crotalus durissus", ["cerrado"], "anfibios-repteis", 3, 2, 1, 1, "venom", 1, "🐍"],
  ["jararacucu", "Jararacuçu", "Bothrops jararacussu", ["mata-atlantica"], "anfibios-repteis", 4, 3, 1, 2, "venom", 1, "🐍"],
  ["coral-verdadeira", "Coral-verdadeira", "Micrurus corallinus", ["mata-atlantica"], "anfibios-repteis", 2, 2, 1, 1, "firstStrike", 0, "🐍"],
  ["escorpiao-amarelo", "Escorpião-amarelo", "Tityus serrulatus", ["cerrado"], "invertebrados", 2, 2, 1, 0, "venom", 1, "🦂"],
  ["aranha-marrom", "Aranha-marrom", "Loxosceles intermedia", ["mata-atlantica"], "invertebrados", 2, 2, 1, 0, "venom", 1, "🕷️"],
  ["piranha-vermelha", "Piranha-vermelha", "Pygocentrus nattereri", ["pantanal"], "anfibios-repteis", 3, 2, 1, 1, "swarm", 1, "🐟"],
  ["morcego-vampiro", "Morcego-vampiro", "Desmodus rotundus", ["cerrado"], "aves-mamiferos", 2, 2, 1, 1, "flying", 0, "🦇"],
  ["mosquito-palha", "Mosquito-palha", "Lutzomyia longipalpis", ["caatinga"], "invertebrados", 1, 1, 1, 0, "venom", 1, "🦟"],
  ["formiga-lava-pes", "Formiga-lava-pés", "Solenopsis invicta", ["cerrado"], "invertebrados", 1, 2, 1, 0, "swarm", 1, "🐜"],
  ["urutu-cruzeiro", "Urutu-cruzeiro", "Bothrops alternatus", ["pampa"], "anfibios-repteis", 3, 3, 1, 1, "venom", 1, "🐍"],
  ["candiru", "Candiru", "Vandellia cirrhosa", ["amazonia"], "anfibios-repteis", 1, 1, 1, 0, "firstStrike", 0, "🐟"],
  ["surucucu-pico-de-jaca", "Surucucu-pico-de-jaca", "Lachesis muta", ["amazonia"], "anfibios-repteis", 4, 4, 1, 2, "venom", 1, "🐍"],
  ["lagarta-de-fogo", "Lagarta-de-fogo", "Lonomia obliqua", ["mata-atlantica"], "invertebrados", 2, 2, 1, 0, "venom", 1, "🐛"],
  ["jararaca-do-norte", "Jararaca-do-norte", "Bothrops atrox", ["amazonia"], "anfibios-repteis", 3, 3, 1, 1, "venom", 1, "🐍"],
  ["cobra-cipo", "Cobra-cipó", "Philodryas olfersii", ["amazonia"], "anfibios-repteis", 2, 3, 1, 1, "reach", 0, "🐍"],
  ["aranha-de-alcapao", "Aranha-de-alçapão", "Actinopus robustus", ["mata-atlantica"], "invertebrados", 2, 3, 1, 1, "firstStrike", 0, "🕷️"],
  ["vespa-caçadora", "Vespa-caçadora", "Pepsis decorata", ["caatinga"], "invertebrados", 3, 2, 1, 1, "flying", 0, "🐝"],

  ["onca-parda", "Onça-parda", "Puma concolor", ["cerrado"], "aves-mamiferos", 4, 4, 1, 2, "bonusAttack", 1, "🐆"],
  ["cachorro-do-mato", "Cachorro-do-mato", "Cerdocyon thous", ["caatinga"], "aves-mamiferos", 3, 3, 1, 1, "bonusAttack", 1, "🦊"],
  ["gato-mourisco", "Gato-mourisco", "Herpailurus yagouaroundi", ["cerrado"], "aves-mamiferos", 3, 2, 1, 1, "firstStrike", 0, "🐈"],
  ["seriema", "Seriema", "Cariama cristata", ["cerrado"], "aves-mamiferos", 3, 3, 1, 1, "firstStrike", 0, "🐦"],
  ["pica-pau-do-campo", "Pica-pau-do-campo", "Colaptes campestris", ["pampa"], "aves-mamiferos", 2, 3, 1, 1, "bonusAttack", 1, "🐦"],
  ["tucano-toco", "Tucano-toco", "Ramphastos toco", ["cerrado"], "aves-mamiferos", 3, 3, 1, 1, "flying", 0, "🦜"],
  ["macaco-prego-preto", "Macaco-prego-preto", "Sapajus nigritus", ["mata-atlantica"], "aves-mamiferos", 3, 3, 1, 1, "swarm", 1, "🐒"],
  ["quati", "Quati", "Nasua nasua", ["cerrado"], "aves-mamiferos", 2, 3, 1, 1, "bonusAttack", 1, "🦝"],
  ["jacu", "Jacu", "Penelope obscura", ["mata-atlantica"], "aves-mamiferos", 3, 3, 1, 1, "firstStrike", 0, "🐦"],
  ["gavião-carijo", "Gavião-carijó", "Rupornis magnirostris", ["cerrado"], "aves-mamiferos", 3, 2, 1, 1, "flying", 0, "🦅"],
  ["coruja-buraqueira", "Coruja-buraqueira", "Athene cunicularia", ["pampa"], "aves-mamiferos", 2, 3, 1, 1, "flying", 0, "🦉"],
  ["veado-catingueiro", "Veado-catingueiro", "Subulo gouazoubira", ["caatinga"], "aves-mamiferos", 3, 3, 1, 1, "bonusAttack", 1, "🦌"],
  ["perdiz", "Perdiz", "Rhynchotus rufescens", ["pampa"], "aves-mamiferos", 2, 3, 1, 1, "firstStrike", 0, "🐦"],
  ["cachorro-vinagre", "Cachorro-vinagre", "Speothos venaticus", ["amazonia"], "aves-mamiferos", 3, 4, 1, 2, "trample", 0, "🐾"],
  ["carcara", "Carcará", "Caracara plancus", ["caatinga"], "aves-mamiferos", 3, 3, 1, 1, "flying", 0, "🦅"],

  ["cutia", "Cutia", "Dasyprocta azarae", ["amazonia"], "aves-mamiferos", 2, 3, 1, 1, "swarm", 1, "🐿️"],
  ["paca", "Paca", "Cuniculus paca", ["amazonia"], "aves-mamiferos", 2, 4, 1, 1, "bonusDefense", 1, "🐹"],
  ["tapiti", "Tapiti", "Sylvilagus brasiliensis", ["mata-atlantica"], "aves-mamiferos", 1, 3, 1, 0, "regeneration", 0, "🐇"],
  ["caititu", "Caititu", "Pecari tajacu", ["caatinga"], "aves-mamiferos", 3, 4, 1, 2, "swarm", 1, "🐗"],
  ["queixada", "Queixada", "Tayassu pecari", ["amazonia"], "aves-mamiferos", 4, 4, 1, 2, "swarm", 1, "🐗"],
  ["tatu-peba", "Tatu-peba", "Euphractus sexcinctus", ["cerrado"], "aves-mamiferos", 2, 4, 1, 1, "shield", 1, "🦔"],
  ["coendu", "Coandu", "Coendou prehensilis", ["amazonia"], "aves-mamiferos", 2, 4, 1, 1, "bonusDefense", 1, "🦔"],
  ["preguica-comum", "Preguiça-comum", "Bradypus variegatus", ["mata-atlantica"], "aves-mamiferos", 1, 5, 1, 1, "regeneration", 0, "🦥"],
  ["sagui-de-tufo-branco", "Sagui-de-tufo-branco", "Callithrix jacchus", ["mata-atlantica"], "aves-mamiferos", 2, 2, 1, 0, "swarm", 1, "🐒"],
  ["bugio-preto", "Bugio-preto", "Alouatta caraya", ["pantanal"], "aves-mamiferos", 3, 4, 1, 2, "swarm", 1, "🐒"],
  ["veado-mateiro", "Veado-mateiro", "Mazama americana", ["amazonia"], "aves-mamiferos", 3, 4, 1, 2, "bonusDefense", 1, "🦌"],
  ["cagado-de-barbicha", "Cágado-de-barbicha", "Phrynops geoffroanus", ["pantanal"], "anfibios-repteis", 1, 5, 1, 1, "shield", 1, "🐢"],
  ["jabuti-tinga", "Jabuti-tinga", "Chelonoidis denticulatus", ["amazonia"], "anfibios-repteis", 2, 5, 1, 2, "shield", 1, "🐢"],
  ["jacu-acu", "Jacupemba", "Penelope superciliaris", ["mata-atlantica"], "aves-mamiferos", 2, 4, 1, 1, "swarm", 1, "🐦"],
  ["papagaio-verdadeiro", "Papagaio-verdadeiro", "Amazona aestiva", ["cerrado"], "aves-mamiferos", 2, 3, 1, 1, "flying", 0, "🦜"],
  ["periquito-rico", "Periquito-rico", "Brotogeris tirica", ["mata-atlantica"], "aves-mamiferos", 1, 2, 1, 0, "flying", 0, "🦜"],
  ["curio", "Curió", "Sporophila angolensis", ["pantanal"], "aves-mamiferos", 1, 2, 1, 0, "swarm", 1, "🐦"],
  ["capivara", "Capivara", "Hydrochoerus hydrochaeris", ["pantanal"], "aves-mamiferos", 2, 5, 1, 2, "bonusDefense", 1, "🦫"],
  ["muriqui-do-norte", "Muriqui-do-norte", "Brachyteles hypoxanthus", ["mata-atlantica"], "aves-mamiferos", 3, 4, 1, 2, "swarm", 1, "🐒"],
  ["aracari-poca", "Araçari-poca", "Selenidera maculirostris", ["mata-atlantica"], "aves-mamiferos", 2, 3, 1, 1, "flying", 0, "🦜"],

  ["gato-maracaja", "Gato-maracajá", "Leopardus wiedii", ["amazonia", "cerrado"], "aves-mamiferos", 3, 4, 0, 2, "firstStrike", 0, "🐈"],
  ["tartaruga-da-amazonia", "Tartaruga-da-amazônia", "Podocnemis expansa", ["amazonia", "pantanal"], "anfibios-repteis", 3, 5, 0, 3, "regeneration", 0, "🐢"],
  ["tatu-de-rabo-mole", "Tatu-de-rabo-mole", "Cabassous unicinctus", ["pampa", "cerrado"], "aves-mamiferos", 4, 4, 0, 3, "trample", 0, "🦔"],
  ["ourico-cacheiro", "Ouriço-cacheiro", "Coendou spinosus", ["pampa", "mata-atlantica"], "aves-mamiferos", 3, 5, 0, 3, "bonusDefense", 1, "🦔"],
  ["jacare-tinga", "Jacaré-tinga", "Caiman crocodilus", ["amazonia", "pantanal"], "anfibios-repteis", 3, 4, 0, 3, "reach", 0, "🐊"],
  ["urutau", "Urutau", "Nyctibius griseus", ["amazonia", "mata-atlantica"], "aves-mamiferos", 2, 4, 0, 2, "flying", 0, "🦉"],
  ["sucuri-amarela", "Sucuri-amarela", "Eunectes notaeus", ["pantanal"], "anfibios-repteis", 5, 6, 0, 4, "trample", 0, "🐍"],
  ["samauma", "Samaúma", "Ceiba pentandra", ["amazonia", "mata-atlantica"], "outros-organismos", 2, 6, 0, 3, "shield", 2, "🌳"],
  ["xique-xique", "Xique-xique", "Pilosocereus gounellei", ["caatinga", "cerrado"], "outros-organismos", 2, 7, 0, 3, "wall", 0, "🌵"],
  ["samambaia-acu", "Samambaia-açu", "Cyathea delgadii", ["mata-atlantica", "pampa"], "outros-organismos", 2, 5, 0, 3, "regeneration", 0, "🌿"],
  ["taquara", "Taquara", "Guadua angustifolia", ["amazonia", "cerrado", "mata-atlantica"], "outros-organismos", 3, 5, 0, 3, "swarm", 1, "🎋"]
].map(createCreature);

function createWall([id, name, biomes, biomeCost, genericCost, defense, emoji]) {
  return {
    id, name, group: "outros-organismos", biomes,
    cost: { ...(biomeCost ? { [biomes[0]]: biomeCost } : {}), generic: genericCost },
    type: "Muralha", attack: 0, defense, abilities: [{ kind: "wall" }],
    description: "Muralha: pode se mover e bloquear, mas não pode atacar o invocador rival nem atingir o Equilíbrio dele.",
    image: "", emoji
  };
}

const walls = [
  ["muralha-de-xaxim", "Muralha de Xaxim", ["mata-atlantica"], 1, 1, 6, "🌿"],
  ["cerca-de-carnauba", "Cerca de Carnaúba", ["caatinga"], 1, 1, 5, "🌴"],
  ["raizes-do-buriti", "Raízes do Buriti", ["cerrado"], 1, 2, 7, "🌴"],
  ["barreira-de-samauma", "Barreira de Samaúma", ["amazonia"], 1, 2, 7, "🌳"],
  ["muro-de-pedra-sabao", "Muro de Pedra-sabão", ["cerrado"], 1, 1, 6, "🪨"],
  ["esteio-de-imbuia", "Esteio de Imbuia", ["mata-atlantica"], 1, 1, 5, "🌲"],
  ["cerco-de-aguape", "Cerco de Aguapé", ["pantanal"], 1, 1, 5, "🪷"],
  ["labirinto-de-tabua", "Labirinto de Tábua", ["pantanal"], 1, 2, 6, "🌾"],
  ["coroa-de-mandacaru", "Coroa de Mandacaru", ["caatinga"], 1, 1, 5, "🌵"],
  ["trincheira-de-capim-dourado", "Trincheira de Capim-dourado", ["cerrado"], 1, 1, 5, "🌾"],
  ["cortina-de-samambaia", "Cortina de Samambaia", ["mata-atlantica"], 1, 1, 6, "🌿"],
  ["muralha-de-espinilho", "Muralha de Espinilho", ["pampa"], 1, 2, 7, "🌵"]
].map(createWall);

function createAccessory([id, name, biomes, biomeCost, genericCost, attackBonus, defenseBonus, emoji]) {
  const abilities = [];
  return {
    id, name, group: "outros-organismos", biomes,
    cost: { ...(biomeCost ? { [biomes[0]]: biomeCost } : {}), generic: genericCost },
    type: "Acessório", target: "ally", attackBonus, defenseBonus, abilities,
    description: [
      attackBonus ? `+${attackBonus} de ataque` : "",
      defenseBonus ? `+${defenseBonus} de defesa` : ""
    ].filter(Boolean).join(" e ") + " enquanto estiver equipado.",
    image: "", emoji
  };
}

const accessories = [
  ["escudo-de-casca", "Escudo de Casca", ["amazonia"], 1, 1, 0, 2, "🛡️"],
  ["capa-de-folhas-prateadas", "Capa de Folhas-prateadas", ["mata-atlantica"], 1, 1, 0, 1, "🍃"],
  ["lente-de-agua-clara", "Lente de Água Clara", ["pantanal"], 1, 1, 1, 0, "💧"],
  ["rede-de-fibras", "Rede de Fibras", ["amazonia"], 1, 1, 0, 2, "🕸️"],
  ["espinho-de-jurema", "Espinho de Jurema", ["caatinga"], 1, 1, 2, 0, "🌵"],
  ["garra-de-ferro", "Garra de Ferro", ["cerrado"], 1, 1, 2, 0, "🦴"],
  ["brasa-de-candeia", "Brasa de Candeia", ["cerrado"], 1, 1, 2, 0, "🔥"],
  ["bico-de-arara", "Bico de Arara", ["amazonia"], 1, 1, 1, 1, "🪶"],
  ["cipó-de-ancoragem", "Cipó de Ancoragem", ["amazonia"], 1, 1, 0, 2, "🌿"],
  ["musgo-de-pedra", "Musgo de Pedra", ["pampa"], 1, 1, 0, 2, "🪨"],
  ["sementes-de-urucum", "Sementes de Urucum", ["mata-atlantica"], 1, 1, 1, 1, "🌱"],
  ["amuleto-de-seis-rios", "Amuleto de Seis Rios", ["amazonia", "pantanal"], 0, 2, 1, 1, "🔶"],
  ["manto-de-nevoa", "Manto de Névoa", ["mata-atlantica", "pampa"], 0, 2, 0, 2, "🌫️"]
].map(createAccessory);

function createEffect([id, name, biomes, biomeCost, genericCost, target, kind, value, emoji]) {
  const description = kind === "damage"
    ? `Efeito imediato: causa ${value} de dano a uma criatura rival.`
    : `Efeito imediato: concede ${value} de escudo a uma criatura aliada.`;
  return {
    id, name, group: "outros-organismos", biomes,
    scientificName: id === "casca-de-castanheira" ? "Bertholletia excelsa" : "",
    cost: { ...(biomeCost ? { [biomes[0]]: biomeCost } : {}), generic: genericCost },
    type: "Efeito", target, abilities: [{ kind, value }],
    description, image: "", emoji
  };
}

const effects = [
  ["casca-de-castanheira", "Casca de Castanheira", ["amazonia"], 1, 1, "ally", "shield", 2, "🌰"],
  ["espelho-do-remanso", "Espelho do Remanso", ["pantanal"], 1, 1, "ally", "shield", 2, "🪞"],
  ["sopro-do-brejo", "Sopro do Brejo", ["mata-atlantica"], 1, 1, "enemy", "damage", 1, "🌫️"],
  ["mordida-da-sombra", "Mordida da Sombra", ["amazonia"], 1, 1, "enemy", "damage", 2, "🌑"],
  ["farpa-de-xique-xique", "Farpa de Xique-xique", ["caatinga"], 1, 1, "enemy", "damage", 1, "🌵"],
  ["nuvem-de-marimbondos", "Nuvem de Marimbondos", ["cerrado"], 1, 2, "enemy", "damage", 2, "🐝"],
  ["eco-do-urutu", "Eco do Urutu", ["pampa"], 1, 1, "enemy", "damage", 2, "🐍"],
  ["lodo-escuro", "Lodo Escuro", ["pantanal"], 1, 1, "enemy", "damage", 1, "🫧"],
  ["sussurro-das-raizes", "Sussurro das Raízes", ["mata-atlantica"], 1, 1, "enemy", "damage", 2, "🌱"],
  ["estouro-de-taquara", "Estouro de Taquara", ["cerrado"], 1, 1, "enemy", "damage", 2, "🎋"],
  ["pedra-de-fogo", "Pedra de Fogo", ["caatinga"], 1, 1, "enemy", "damage", 2, "🔥"],
  ["correnteza-rapida", "Correnteza Rápida", ["pantanal"], 1, 1, "enemy", "damage", 1, "🌊"],
  ["voo-da-seriema", "Voo da Seriema", ["pampa"], 1, 1, "ally", "shield", 1, "🪶"],
  ["impacto-do-jatoba", "Impacto do Jatobá", ["amazonia"], 1, 2, "enemy", "damage", 3, "🌳"],
  ["chamada-do-bando", "Chamada do Bando", ["cerrado"], 1, 1, "ally", "shield", 1, "🐦"],
  ["casulo-protetor", "Casulo Protetor", ["mata-atlantica"], 1, 1, "ally", "shield", 2, "🪺"],
  ["folha-de-buriti", "Folha de Buriti", ["pantanal", "cerrado"], 0, 2, "ally", "shield", 1, "🌴"],
  ["orvalho-da-madrugada", "Orvalho da Madrugada", ["amazonia", "pampa"], 0, 2, "ally", "shield", 2, "💧"]
].map(createEffect);

function createPhenomenon([id, name, biomes, biomeCost, genericCost, durationMs, emoji]) {
  return {
    id, name, group: "outros-organismos", biomes,
    cost: { ...(biomeCost ? { [biomes[0]]: biomeCost } : {}), generic: genericCost },
    type: "Fenômeno", durationMs, abilities: [{ kind: "slowEnemy", value: 0.5 }],
    description: `Fenômeno persistente: criaturas rivais avançam com metade da velocidade por ${Math.ceil(durationMs / 1000)} segundos.`,
    image: "", emoji
  };
}

const phenomena = [
  ["nevoa-da-serra", "Névoa da Serra", ["mata-atlantica"], 1, 1, 7000, "🌫️"],
  ["chuva-de-estrelas-dagua", "Chuva de Estrelas-d'água", ["pantanal"], 1, 2, 9000, "🌧️"],
  ["bruma-do-igarape", "Bruma do Igarapé", ["amazonia"], 1, 1, 8000, "🌁"],
  ["noite-sem-lua", "Noite sem Lua", ["caatinga"], 1, 1, 7000, "🌑"],
  ["fumaca-de-queimada-distante", "Fumaça Distante", ["cerrado"], 1, 2, 9000, "🌫️"],
  ["silencio-do-mangue", "Silêncio do Mangue", ["mata-atlantica"], 1, 1, 8000, "🌘"],
  ["aguas-paradas", "Águas Paradas", ["pantanal"], 1, 2, 10000, "🫧"],
  ["vento-de-temporal", "Vento de Temporal", ["pampa"], 1, 1, 7000, "🌬️"],
  ["calor-de-meio-dia", "Calor de Meio-dia", ["caatinga"], 1, 2, 9000, "☀️"]
].map(createPhenomenon);


// Cartas novas da revisão de 16/12/2026: bichos, plantas e fenômenos brasileiros.
// Entidades do folclore são invocadores usados pelos jogadores, não cartas.
const newCards = [
  {
    id: "besouro-bombardeiro", name: "Besouro-bombardeiro", scientificName: "Brachinus sp.",
    group: "invertebrados", biomes: ["cerrado"], cost: { cerrado: 1, generic: 1 },
    type: "Criatura", attack: 2, defense: 2,
    abilities: [{ kind: "haste" }, { kind: "firstStrike" }],
    description: "Sai correndo: pode atacar no turno em que entra em campo. Bote primeiro: ataca primeiro no combate; se derrotar a rival, ela não revida.",
    image: "", emoji: "🪲"
  },
  {
    id: "ra-ponta-de-flecha", name: "Rã-ponta-de-flecha", scientificName: "Dendrobates tinctorius",
    group: "anfibios-repteis", biomes: ["amazonia"], cost: { amazonia: 1, generic: 1 },
    type: "Criatura", attack: 1, defense: 2,
    abilities: [{ kind: "deathtouch" }],
    description: "Veneno certeiro: qualquer quantidade de dano que a Rã-ponta-de-flecha cause a uma criatura rival é suficiente para derrotá-la.",
    image: "", emoji: "🐸"
  },
  {
    id: "ipe-amarelo", name: "Ipê-amarelo", scientificName: "Handroanthus albus",
    group: "outros-organismos", biomes: ["cerrado"], cost: { cerrado: 1, generic: 1 },
    type: "Criatura", attack: 1, defense: 4,
    abilities: [{ kind: "lifelink" }],
    description: "Cura da mata: sempre que o Ipê-amarelo causar dano, você recupera essa mesma quantidade de Equilíbrio.",
    image: "", emoji: "🌼"
  },
  {
    id: "jacare-acu", name: "Jacaré-açu", scientificName: "Melanosuchus niger",
    group: "anfibios-repteis", biomes: ["amazonia"], cost: { amazonia: 2, generic: 2 },
    type: "Criatura", attack: 5, defense: 5,
    abilities: [{ kind: "menace" }],
    description: "Medo do bicho: só pode ser bloqueado por duas ou mais criaturas ao mesmo tempo.",
    image: "", emoji: "🐊"
  },
  {
    id: "cavalo-pantaneiro", name: "Cavalo-pantaneiro", scientificName: "",
    group: "aves-mamiferos", biomes: ["pantanal"], cost: { pantanal: 1, generic: 2 },
    type: "Criatura", attack: 3, defense: 3,
    abilities: [{ kind: "haste" }, { kind: "trample" }],
    description: "Sai correndo: pode atacar no turno em que entra em campo. Passa por cima: se derrotar quem o bloqueou, o dano que sobrar atinge o Equilíbrio rival.",
    image: "", emoji: "🐴"
  },
  {
    id: "gaviao-real", name: "Gavião-real", scientificName: "Harpia harpyja",
    group: "aves-mamiferos", biomes: ["amazonia"], cost: { amazonia: 1, generic: 2 },
    type: "Criatura", attack: 3, defense: 3,
    abilities: [{ kind: "flying" }, { kind: "vigilance" }],
    description: "Voar. Olho aberto: atacar não deixa o Gavião-real exposto; ele continua podendo bloquear normalmente.",
    image: "", emoji: "🦅"
  },
  {
    id: "bicho-pau", name: "Bicho-pau", scientificName: "Phibalosoma phyllinum",
    group: "invertebrados", biomes: ["mata-atlantica"], cost: { "mata-atlantica": 1, generic: 1 },
    type: "Criatura", attack: 1, defense: 3,
    abilities: [{ kind: "hexproof" }],
    description: "Camuflagem: o Bicho-pau não pode ser alvo de Efeitos nem de Acessórios do rival.",
    image: "", emoji: "🌿"
  },
  {
    id: "mare-do-rio-paraguai", name: "Maré do Rio Paraguai", scientificName: "",
    group: "outros-organismos", biomes: ["pantanal"], cost: { pantanal: 1, generic: 1 },
    type: "Efeito", target: "enemy", abilities: [{ kind: "bounce" }],
    description: "Efeito imediato: devolve uma criatura rival para a mão do dono dela.",
    image: "", emoji: "🌊"
  },
  {
    id: "canto-da-cigarra", name: "Canto da Cigarra", scientificName: "",
    group: "outros-organismos", biomes: ["cerrado"], cost: { cerrado: 1, generic: 1 },
    type: "Efeito", target: "enemy", abilities: [{ kind: "stun", value: 1 }],
    description: "Efeito imediato: atordoa uma criatura rival; ela fica sem agir até o fim do próximo turno do dono dela.",
    image: "", emoji: "🦗"
  },
  {
    id: "chuva-de-sementes", name: "Chuva de Sementes", scientificName: "",
    group: "outros-organismos", biomes: ["mata-atlantica"],
    cost: { "mata-atlantica": 1, generic: 2 },
    type: "Fenômeno", durationMs: 0, abilities: [{ kind: "draw", value: 2 }],
    description: "Fenômeno: compre 2 cartas.",
    image: "", emoji: "🌱"
  },
  {
    id: "raizes-que-escutam", name: "Raízes que Escutam", scientificName: "",
    group: "outros-organismos", biomes: ["amazonia"], cost: { amazonia: 1 },
    type: "Efeito", abilities: [{ kind: "scry", value: 3 }],
    description: "Efeito imediato: olhe as 3 cartas do topo do seu baralho, coloque-as de volta na ordem que quiser e compre 1 carta.",
    image: "", emoji: "🌳"
  },
  {
    id: "despertar-da-muralha", name: "Despertar da Muralha", scientificName: "",
    group: "outros-organismos", biomes: [...ENERGY_KEYS], cost: { generic: 1 },
    type: "Efeito", target: "ally", targetKind: "wall",
    abilities: [{ kind: "awakenWall" }],
    description: "Encantamento: uma Muralha aliada pode atacar o invocador rival e atingir o Equilíbrio dele.",
    image: "", emoji: "✨"
  }
];

const ADDITIONAL_CARD_DATA = [
  ...creatures,
  ...walls,
  ...accessories,
  ...effects,
  ...phenomena,
  ...newCards
];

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
    image: "imagens/cartas/besouro-hercules.webp",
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
    group: "outros-organismos",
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
    description: "Acrescenta 1 de Energia da Amazônia.",
    produces: "amazonia",
    image: "",
    emoji: "☀️"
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
    description: "Acrescenta 1 de Energia do Cerrado.",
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
    description: "Passa por cima: se derrotar quem a bloqueou, o dano que sobrar atinge o Equilíbrio rival. Exemplo: ataque 4 contra defesa 2, sobram 2 de dano no Equilíbrio.",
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
    description: "Bote primeiro: ataca primeiro no combate. Se derrotar a rival, ela não revida.",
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
    description: "Muralha: pode se mover e bloquear, mas não pode atacar o invocador rival nem atingir o Equilíbrio dele.",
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
    description: "Acrescenta 1 de Energia da Mata Atlântica.",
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
    description: "Acrescenta 1 de Energia da Caatinga.",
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
    description: "Acrescenta 1 de Energia do Pantanal.",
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
    description: "Acrescenta 1 de Energia do Pampa.",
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
    description: "Voar e Bote primeiro: voa e ataca primeiro no combate. Se derrotar a rival, ela não revida.",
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
    name: "Cogumelo véu-de-noiva",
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
    description: "Bote primeiro: ataca primeiro no combate. Se derrotar a rival, ela não revida.",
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
    description: "Bote primeiro: ataca primeiro no combate. Se derrotar a rival, ela não revida.",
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
    name: "Mandacaru",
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
    description: "Muralha: pode se mover e bloquear, mas não pode atacar o invocador rival nem atingir o Equilíbrio dele.",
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
    id: "drosera",
    name: "Drosera",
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
    name: "Vitória-régia",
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
    description: "Muralha: pode se mover e bloquear, mas não pode atacar o invocador rival nem atingir o Equilíbrio dele.",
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
    description: "Voar e Bote primeiro: voa e ataca primeiro no combate. Se derrotar a rival, ela não revida.",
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
    description: "Muralha: pode se mover e bloquear, mas não pode atacar o invocador rival nem atingir o Equilíbrio dele.",
    image: "",
    emoji: "🌾"
  }
];

export const CARD_DATA = [...RAW_CARD_DATA, ...ADDITIONAL_CARD_DATA].map(normalizeCard);

export function filterCardCatalog(cards = CARD_DATA, filters = {}) {
  const { query = "", type = "", biome = "" } = filters;
  const normalizedQuery = query.trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("pt-BR");

  return cards.filter((card) => {
    if (type && card.type !== type) return false;
    if (biome && !card.biomes.includes(biome)) return false;
    if (!normalizedQuery) return true;

    const searchableText = [
      card.name,
      card.scientificName || "",
      card.description,
      card.biomes.map((key) => `${BIOMES[key].label} ${BIOME_COLOR_THEMES[key].label}`).join(" ")
    ].join(" ").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("pt-BR");
    return searchableText.includes(normalizedQuery);
  });
}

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
      if (!BIOME_COLOR_THEMES[biome]) {
        throw new Error(`${card.name} (${card.id}): referência de cor ausente para "${biome}".`);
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
  // Uma única carta de Energia por bioma, repetida em cópias como terreno básico.
  ...Array(13).fill("clareira-da-amazonia"),
  ...Array(4).fill("vereda-do-cerrado")
];

validateCardCatalog(CARD_DATA, STARTER_DECK);
