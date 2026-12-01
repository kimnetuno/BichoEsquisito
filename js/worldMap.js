// js/worldMap.js
export const BIOME_REGIONS = {
  amazonia: { color: "#2d5a27", label: "Amazônia", cities: ["manaus", "belem", "sao-luis", "porto-velho"] },
  "mata-atlantica": { color: "#1b4d3e", label: "Mata Atlântica", cities: ["recife", "salvador", "vitoria", "riodejaneiro", "saopaulo", "curitiba", "florianopolis"] },
  caatinga: { color: "#8b6914", label: "Caatinga", cities: ["fortaleza", "natal", "teresina", "aracaju", "maceio", "joao-pessoa"] },
  cerrado: { color: "#a67c2a", label: "Cerrado", cities: ["brasilia", "goiania", "cuiaba", "palmas", "campo-grande"] },
  pantanal: { color: "#2a6b8f", label: "Pantanal", cities: ["corumba", "coxipo"] },
  pampa: { color: "#5a7d3a", label: "Pampa", cities: ["porto-alegre", "pelotas", "santa-maria", "uruguaiana"] }
};

export const CITY_DATA = {
  manaus: { name: "Manaus", biome: "amazonia", x: 180, y: 160, type: "capital", services: ["shop", "heal", "rumor"] },
  belem: { name: "Belém", biome: "amazonia", x: 280, y: 200, type: "port", services: ["shop", "heal"] },
  "sao-luis": { name: "São Luís", biome: "amazonia", x: 340, y: 220, type: "port", services: ["shop", "heal"] },
  "porto-velho": { name: "Porto Velho", biome: "amazonia", x: 140, y: 280, type: "frontier", services: ["shop", "rumor"] },

  recife: { name: "Recife", biome: "mata-atlantica", x: 460, y: 300, type: "capital", services: ["shop", "heal", "rumor"] },
  salvador: { name: "Salvador", biome: "mata-atlantica", x: 440, y: 360, type: "capital", services: ["shop", "heal"] },
  vitoria: { name: "Vitória", biome: "mata-atlantica", x: 480, y: 400, type: "port", services: ["shop", "heal"] },
  riodejaneiro: { name: "Rio de Janeiro", biome: "mata-atlantica", x: 500, y: 420, type: "capital", services: ["shop", "heal", "rumor"] },
  saopaulo: { name: "São Paulo", biome: "mata-atlantica", x: 520, y: 440, type: "mega", services: ["shop", "heal", "rumor", "premium"] },
  curitiba: { name: "Curitiba", biome: "mata-atlantica", x: 500, y: 480, type: "capital", services: ["shop", "heal"] },
  florianopolis: { name: "Florianópolis", biome: "mata-atlantica", x: 510, y: 500, type: "island", services: ["shop", "heal", "rumor"] },

  fortaleza: { name: "Fortaleza", biome: "caatinga", x: 420, y: 200, type: "capital", services: ["shop", "heal", "rumor"] },
  natal: { name: "Natal", biome: "caatinga", x: 480, y: 240, type: "port", services: ["shop", "heal"] },
  teresina: { name: "Teresina", biome: "caatinga", x: 360, y: 260, type: "inland", services: ["shop", "heal"] },
  aracaju: { name: "Aracaju", biome: "caatinga", x: 440, y: 320, type: "port", services: ["shop", "heal"] },
  maceio: { name: "Maceió", biome: "caatinga", x: 440, y: 300, type: "port", services: ["shop", "heal"] },
  "joao-pessoa": { name: "João Pessoa", biome: "caatinga", x: 460, y: 280, type: "port", services: ["shop", "heal"] },

  brasilia: { name: "Brasília", biome: "cerrado", x: 420, y: 380, type: "capital", services: ["shop", "heal", "rumor", "premium"] },
  goiania: { name: "Goiânia", biome: "cerrado", x: 440, y: 400, type: "city", services: ["shop", "heal"] },
  cuiaba: { name: "Cuiabá", biome: "cerrado", x: 340, y: 360, type: "capital", services: ["shop", "heal", "rumor"] },
  palmas: { name: "Palmas", biome: "cerrado", x: 380, y: 300, type: "capital", services: ["shop", "heal"] },
  "campo-grande": { name: "Campo Grande", biome: "cerrado", x: 380, y: 420, type: "capital", services: ["shop", "heal", "rumor"] },

  corumba: { name: "Corumbá", biome: "pantanal", x: 320, y: 420, type: "port", services: ["shop", "heal", "rumor"] },
  coxipo: { name: "Coxipó", biome: "pantanal", x: 300, y: 380, type: "frontier", services: ["shop", "rumor"] },

  "porto-alegre": { name: "Porto Alegre", biome: "pampa", x: 480, y: 540, type: "capital", services: ["shop", "heal", "rumor", "premium"] },
  pelotas: { name: "Pelotas", biome: "pampa", x: 500, y: 580, type: "city", services: ["shop", "heal"] },
  "santa-maria": { name: "Santa Maria", biome: "pampa", x: 460, y: 560, type: "city", services: ["shop", "heal", "rumor"] },
  uruguaiana: { name: "Uruguaiana", biome: "pampa", x: 400, y: 520, type: "border", services: ["shop", "heal", "rumor"] }
};

export const ROADS = [
  ["manaus", "belem"], ["manaus", "porto-velho"], ["belem", "sao-luis"], ["sao-luis", "fortaleza"],
  ["fortaleza", "natal"], ["natal", "joao-pessoa"], ["joao-pessoa", "recife"], ["recife", "maceio"],
  ["maceio", "aracaju"], ["aracaju", "salvador"], ["salvador", "teresina"], ["teresina", "fortaleza"],
  ["salvador", "vitoria"], ["vitoria", "riodejaneiro"], ["riodejaneiro", "saopaulo"],
  ["saopaulo", "curitiba"], ["curitiba", "florianopolis"], ["saopaulo", "campo-grande"],
  ["campo-grande", "cuiaba"], ["cuiaba", "porto-velho"], ["cuiaba", "corumba"],
  ["corumba", "coxipo"], ["corumba", "uruguaiana"], ["brasilia", "goiania"], ["brasilia", "palmas"],
  ["brasilia", "teresina"], ["goiania", "palmas"], ["palmas", "porto-velho"],
  ["porto-alegre", "pelotas"], ["porto-alegre", "santa-maria"], ["santa-maria", "uruguaiana"],
  ["florianopolis", "porto-alegre"], ["saopaulo", "uruguaiana"]
];

export const GUARDIAN_LAIRS = {
  iara: { name: "Reino da Iara", biome: "amazonia", x: 160, y: 200, summoner: "Iara", reward: "amuleto-iara" },
  curupira: { name: "Trilha do Curupira", biome: "mata-atlantica", x: 450, y: 380, summoner: "Curupira", reward: "amuleto-curupira" },
  mapinguari: { name: "Covil do Mapinguari", biome: "caatinga", x: 380, y: 220, summoner: "Mapinguari", reward: "amuleto-mapinguari" },
  caipora: { name: "Domínio da Caipora", biome: "cerrado", x: 360, y: 340, summoner: "Caipora", reward: "amuleto-caipora" },
  boitata: { name: "Fogo do Boitatá", biome: "pantanal", x: 310, y: 400, summoner: "Boitatá", reward: "amuleto-boitata" },
  saci: { name: "Redemoinho do Saci", biome: "pampa", x: 440, y: 550, summoner: "Saci", reward: "amuleto-saci" }
};

export const SUMMONER_START_CITY = {
  Iara: "manaus",
  Curupira: "recife",
  Mapinguari: "fortaleza",
  Caipora: "brasilia",
  Boitatá: "corumba",
  Saci: "porto-alegre"
};

export class WorldMap {
  constructor({ onDuel, onEnterTown, onEnterDungeon, onOpenGrimorio, onSave } = {}) {
    this.onDuel = onDuel;
    this.onEnterTown = onEnterTown;
    this.onEnterDungeon = onEnterDungeon;
    this.onOpenGrimorio = onOpenGrimorio;
    this.onSave = onSave;

    this.player = {
      summoner: null,
      position: null,
      equilibrium: 20,
      currency: { sementes: 50, penas: 10, escamas: 2 },
      grimorio: [], // deck atual (IDs de cartas)
      collection: [], // todas as cartas possuídas
      amulets: [], // amuletos conquistados
      defeatedGuardians: []
    };

    this.selectedCity = null;
    this.traveling = false;
    this.travelProgress = 0;
    this.travelFrom = null;
    this.travelTo = null;
    this.travelSpeed = 0.02;
    this.encounterChance = 0.35;
  }

  // Inicializa novo jogo com summoner escolhido
  newGame(summonerName) {
    this.player.summoner = summonerName;
    this.player.position = SUMMONER_START_CITY[summonerName];
    this.player.equilibrium = 20;
    this.player.currency = { sementes: 50, penas: 10, escamas: 2 };
    this.player.grimorio = [...STARTER_DECK]; // importar de cards.js
    this.player.collection = [...STARTER_DECK];
    this.player.amulets = [];
    this.player.defeatedGuardians = [];
    this.save();
    this.emitUpdate();
  }

  // Carrega do localStorage
  load() {
    const data = localStorage.getItem("bichoEsquisito_save");
    if (data) {
      this.player = JSON.parse(data);
      this.emitUpdate();
      return true;
    }
    return false;
  }

  save() {
    localStorage.setItem("bichoEsquisito_save", JSON.stringify(this.player));
    this.onSave?.(this.player);
  }

  emitUpdate() {
    // Dispara evento para UI atualizar
    window.dispatchEvent(new CustomEvent("worldmap-update", { detail: this.getState() }));
  }

  getState() {
    return {
      player: { ...this.player },
      currentCity: this.player.position ? CITY_DATA[this.player.position] : null,
      selectedCity: this.selectedCity ? CITY_DATA[this.selectedCity] : null,
      traveling: this.traveling,
      travelProgress: this.travelProgress,
      canTravel: this.getConnectedCities(this.player.position)
    };
  }

  getConnectedCities(cityId) {
    if (!cityId) return [];
    return ROADS
      .filter(([a, b]) => a === cityId || b === cityId)
      .map(([a, b]) => a === cityId ? b : a)
      .map(id => CITY_DATA[id]);
  }

  selectCity(cityId) {
    if (this.traveling) return;
    this.selectedCity = cityId;
    this.emitUpdate();
  }

  confirmTravel() {
    if (!this.selectedCity || this.traveling || this.selectedCity === this.player.position) return;

    const connected = this.getConnectedCities(this.player.position).map(c => c.id);
    if (!connected.includes(this.selectedCity)) {
      alert("Cidade não conectada diretamente.");
      return;
    }

    this.traveling = true;
    this.travelFrom = this.player.position;
    this.travelTo = this.selectedCity;
    this.travelProgress = 0;
    this.selectedCity = null;
    this.emitUpdate();
    this.tickTravel();
  }

  tickTravel() {
    if (!this.traveling) return;

    this.travelProgress += this.travelSpeed;
    this.emitUpdate();

    if (this.travelProgress >= 1) {
      this.traveling = false;
      this.player.position = this.travelTo;
      this.checkEncounter();
      this.save();
      this.emitUpdate();
    } else {
      requestAnimationFrame(() => this.tickTravel());
    }
  }

  checkEncounter() {
    if (Math.random() < this.encounterChance) {
      const biome = CITY_DATA[this.travelFrom].biome;
      this.onDuel?.({ biome, isTravel: true, from: this.travelFrom, to: this.travelTo });
    } else {
      this.onEnterTown?.(this.player.position);
    }
  }

  enterCurrentTown() {
    if (!this.traveling) this.onEnterTown?.(this.player.position);
  }

  enterDungeon(lairId) {
    this.onEnterDungeon?.(lairId);
  }

  openGrimorio() {
    this.onOpenGrimorio?.();
  }

  addCardToCollection(cardId) {
    this.player.collection.push(cardId);
    this.save();
    this.emitUpdate();
  }

  addCurrency(rewards) {
    this.player.currency.sementes += rewards.sementes || 0;
    this.player.currency.penas += rewards.penas || 0;
    this.player.currency.escamas += rewards.escamas || 0;
    this.save();
    this.emitUpdate();
  }

  healEquilibrium(amount = 20) {
    this.player.equilibrium = Math.min(20, this.player.equilibrium + amount);
    this.save();
    this.emitUpdate();
  }

  addAmulet(amuletoId) {
    if (!this.player.amulets.includes(amuletoId)) {
      this.player.amulets.push(amuletoId);
      this.save();
      this.emitUpdate();
    }
  }

  defeatGuardian(lairId) {
    this.player.defeatedGuardians.push(lairId);
    this.save();
    this.emitUpdate();
  }
}

// STARTER_DECK importado de cards.js — placeholder
const STARTER_DECK = [
  "clareira-da-amazonia", "clareira-da-amazonia", "clareira-da-amazonia", "clareira-da-amazonia",
  "formigueiro-da-mata", "trilha-dourada", "teia-entre-raizes",
  "besouro-hercules", "formiga-tocandira", "jaguatirica",
  "aranha-armadeira", "caranguejeira-golias",
  "onca-pintada", "onca-pintada",
  "ema", "lobo-guara",
  "curupira", "curupira",
  "cipó-de-travessia",
  "rajada-de-poeira", "neblina-do-cerrado",
  "vereda-do-cerrado", "vereda-do-cerrado", "vereda-do-cerrado", "vereda-do-cerrado",
  // completar para 41+
  "bromelia-gigante", "cachoeira-cristalina", "ninho-tucano", "trilha-nevoa",
  "cacto-mandacaru", "olho-dagua-sertao", "ninho-joao-de-barro", "pedra-raio",
  "chapada-dos-veadeiros", "campo-de-sempre-vivas", "rio-preto",
  "baia-pantaneira", "ninhais-de-jacarés", "voadeira-pantaneira", "lagoa-dos-patis",
  "campo-de-butiazais", "cavalo-crioulo", "taim-banhado", "cerro-do-jarau"
];