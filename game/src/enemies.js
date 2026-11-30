// EMBERFALL — the Lurker: where it appears, how it moves, what it fears.
// The simulation in world.js calls these; the drawing in render.js reads them.
import { WORLD_PX, TILE, LURKER } from './config.js';

/** A spawn point on the far edge of the world, in a random direction. */
export function spawnPoint(rng) {
  const angle = rng() * Math.PI * 2;
  const r = WORLD_PX * 0.48;
  const x = WORLD_PX / 2 + Math.cos(angle) * r;
  const y = WORLD_PX / 2 + Math.sin(angle) * r;
  return {
    x: Math.max(TILE, Math.min(WORLD_PX - TILE, x)),
    y: Math.max(TILE, Math.min(WORLD_PX - TILE, y)),
  };
}

/** How many lurkers the night may hold on a given day. */
export function nightCap(day) {
  return 2 + day;
}

/** Lurkers slow to a crawl inside strong firelight — the fire is safety. */
export function speedInLight(light) {
  if (light <= 0.4) return LURKER.speed;
  return LURKER.speed * LURKER.lightFear * 0.4;
}

/** Steering: toward the player, with a wobble so they never march in a line. */
export function steer(lurker, player, dt) {
  const dx = player.x - lurker.x;
  const dy = player.y - lurker.y;
  const d = Math.hypot(dx, dy) || 1;
  return {
    x: (dx / d) + Math.cos(lurker.wobble) * 0.12,
    y: (dy / d) + Math.sin(lurker.wobble) * 0.12,
  };
}
