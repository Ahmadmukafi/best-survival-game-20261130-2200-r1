// EMBERFALL — crafting: the recipes, what they cost, and whether the player
// can pay. The world holds the built things; this file decides the rules.
import { COSTS } from './config.js';

export const RECIPES = {
  fence: {
    name: 'Fence',
    cost: COSTS.fence,
    text: '2 wood — a post that blocks lurkers',
  },
  torch: {
    name: 'Torch',
    cost: COSTS.torch,
    text: '1 wood + 1 stone — a point of light',
  },
  spear: {
    name: 'Spear',
    cost: COSTS.spear,
    text: '2 wood + 1 stone — SPACE to strike',
  },
};

/** True when the inventory covers the recipe's cost. */
export function canCraft(inventory, kind) {
  const cost = RECIPES[kind].cost;
  return Object.entries(cost).every(([key, amount]) => (inventory[key] || 0) >= amount);
}

/** Remove the cost from the inventory. Returns false when it cannot pay. */
export function payCost(inventory, kind) {
  if (!canCraft(inventory, kind)) return false;
  for (const [key, amount] of Object.entries(RECIPES[kind].cost)) inventory[key] -= amount;
  return true;
}

/** A short cost label for the HUD: "2 wood" or "1 wood + 1 stone". */
export function costText(kind) {
  return Object.entries(RECIPES[kind].cost)
    .map(([key, amount]) => `${amount} ${key}`)
    .join(' + ');
}
