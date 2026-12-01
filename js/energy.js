import { ENERGY_KEYS, GENERIC_COST_KEY } from "./cards.js";

export function canPay(player, cost) {
  const genericCost = cost[GENERIC_COST_KEY] || 0;
  const specificCost = ENERGY_KEYS.reduce((total, key) => total + (cost[key] || 0), 0);
  const availableEnergy = ENERGY_KEYS.reduce((total, key) => total + player.energy[key], 0);

  return ENERGY_KEYS.every((key) => player.energy[key] >= (cost[key] || 0))
    && availableEnergy >= specificCost + genericCost;
}

export function spendEnergy(player, cost) {
  ENERGY_KEYS.forEach((key) => {
    player.energy[key] -= cost[key] || 0;
  });

  let genericRemaining = cost[GENERIC_COST_KEY] || 0;
  ENERGY_KEYS.forEach((key) => {
    const spent = Math.min(player.energy[key], genericRemaining);
    player.energy[key] -= spent;
    genericRemaining -= spent;
  });
}
