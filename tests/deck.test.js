import test from "node:test";
import assert from "node:assert/strict";
import { CARD_DATA, ENERGY_CARD_TYPE, INVOKERS } from "../js/cards.js";
import {
  DUEL_DECK_SIZE,
  MAX_COPIES_PER_CARD,
  PRESET_DECKS,
  presetDeckForInvoker,
  validateDeck
} from "../js/deck.js";

globalThis.window = {
  setTimeout: () => 1,
  clearTimeout: () => {}
};
const { GameEngine } = await import("../js/gameEngine.js");

test("baralhos prontos: um por invocador, 40 cartas, válidos e sem avisos", () => {
  assert.equal(PRESET_DECKS.length, Object.keys(INVOKERS).length);
  PRESET_DECKS.forEach((deck) => {
    assert.equal(deck.cards.length, DUEL_DECK_SIZE, deck.name);
    const validation = validateDeck(deck.cards);
    assert.deepEqual(validation.errors, [], deck.name);
    assert.deepEqual(validation.warnings, [], deck.name);
    assert.equal(validation.energyCount, 17, deck.name);
  });
  assert.equal(presetDeckForInvoker("pantanal").invokerId, "pantanal");
});

test("validação exige 40 cartas e no máximo 4 cópias, Energias sem limite", () => {
  const preset = [...PRESET_DECKS[0].cards];
  assert.equal(validateDeck(preset.slice(0, 39)).valid, false);
  assert.equal(validateDeck([...preset, preset[0]]).valid, false);

  const fiveCopies = [...preset];
  const creature = preset.find((id) => id !== preset[preset.length - 1]);
  for (let index = 0; index < MAX_COPIES_PER_CARD + 1; index += 1) {
    fiveCopies[index] = creature;
  }
  const copiesResult = validateDeck(fiveCopies);
  assert.equal(copiesResult.valid, false);
  assert.ok(copiesResult.errors.some((error) => error.includes("limite é 4")));

  const manyEnergies = [
    ...Array(30).fill("clareira-da-amazonia"),
    ...preset.filter((id) => id !== "clareira-da-amazonia").slice(0, 10)
  ];
  assert.equal(manyEnergies.length, DUEL_DECK_SIZE);
  assert.equal(validateDeck(manyEnergies).valid, true);
});

test("pouca Energia avisa sem bloquear; custo sem fonte também avisa", () => {
  const preset = PRESET_DECKS.find((deck) => deck.invokerId === "pantanal");
  const lowEnergy = [
    ...preset.cards.filter((id) => id !== "baia-pantaneira"),
    ...Array(6).fill("baia-pantaneira"),
    ...Array(11).fill("clareira-da-amazonia")
  ];
  assert.equal(lowEnergy.length, DUEL_DECK_SIZE);
  const result = validateDeck(lowEnergy);
  assert.equal(result.valid, true);
  assert.equal(result.energyCount, 17);

  const noPantanalEnergy = preset.cards.map(
    (id) => (id === "baia-pantaneira" ? "clareira-da-amazonia" : id)
  );
  const warningResult = validateDeck(noPantanalEnergy);
  assert.equal(warningResult.valid, true);
  assert.ok(warningResult.warnings.some((warning) => warning.includes("Pantanal")));

  const fewSources = [
    ...CARD_DATA.filter((card) => card.type !== ENERGY_CARD_TYPE)
      .slice(0, DUEL_DECK_SIZE - 5)
      .map((card) => card.id),
    ...Array(5).fill("baia-pantaneira")
  ];
  const fewResult = validateDeck(fewSources);
  assert.equal(fewResult.energyCount, 5);
  assert.ok(fewResult.warnings.some((warning) => warning.includes("Pouca Energia")));
});

test("duelo começa com os baralhos e invocadores escolhidos", () => {
  const engine = new GameEngine({ random: () => 0.42 });
  const playerDeck = presetDeckForInvoker("caatinga");
  const computerDeck = presetDeckForInvoker("pampa");
  engine.startGame({
    playerInvoker: "caatinga",
    computerInvoker: "pampa",
    playerDeck: playerDeck.cards,
    computerDeck: computerDeck.cards,
    allowMulligan: true
  });
  assert.equal(engine.state.players.player.invoker.name, "Comadre Fulozinha");
  assert.equal(engine.state.players.computer.invoker.name, "Caipora");
  assert.equal(engine.state.players.player.hand.length, 5);
  assert.equal(engine.state.players.player.deck.length, DUEL_DECK_SIZE - 5);
  assert.equal(engine.state.mulliganAvailable, true);
});

test("Trocar a mão funciona uma única vez e só no modo Duelo", () => {
  const duel = new GameEngine({ random: () => 0.42 });
  duel.startGame({
    playerDeck: presetDeckForInvoker("amazonia").cards,
    computerDeck: presetDeckForInvoker("cerrado").cards,
    allowMulligan: true
  });
  assert.equal(duel.swapOpeningHand(), true);
  assert.equal(duel.state.players.player.hand.length, 5);
  assert.equal(duel.state.players.player.deck.length, DUEL_DECK_SIZE - 5);
  assert.equal(duel.state.mulliganAvailable, false);
  assert.equal(duel.swapOpeningHand(), false);

  const classic = new GameEngine({ random: () => 0.42 });
  classic.startGame();
  assert.equal(classic.state.mulliganAvailable, false);
  assert.equal(classic.swapOpeningHand(), false);
});
