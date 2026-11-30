// EMBERFALL — the screenshot scenes behind ?shot=day|gather|night|build.
// Each one plays the real rules forward from a fresh world for a fixed
// number of steps, so the frame is what a short game really looks like and
// the same seed always gives the same frame.
import { TILE } from './config.js';
import { SCREEN_PLAY } from './render.js';

const STEP = 1 / 60;

/** A fake input: the staging scripts drive the player, not a keyboard. */
function scriptedInput() {
  return {
    axis() {
      return { x: 0, y: 0 };
    },
    hit() {
      return false;
    },
  };
}

/**
 * Set `world` to the named scene and return the screen to draw over it.
 * day: a bright morning at camp, resources in view.
 * gather: the player walks to the nearest tree and gathers it.
 * night: deep night, the fire lit, lurkers closing in from the dark.
 * build: fences and a torch around a big fire, spear in hand.
 */
export function stageShot(name, world) {
  world.reset();
  const s = world.state;
  const p = s.player;

  if (name === 'night') {
    // Fast-forward to the middle of the first night.
    world.clock.elapsed = 75 + 22;
    world.time = world.clock.elapsed;
    p.inventory.wood = 6;
    p.inventory.stone = 2;
    p.inventory.mushroom = 2;
    // Feed the fire and place one torch so the light reads.
    world.feedFire(p);
    world.build('torch', s.fire.x + TILE * 3, s.fire.y + TILE);
    for (let i = 0; i < 3; i += 1) world.spawnLurker();
    // Let the lurkers close in for a few seconds.
    const input = scriptedInput([]);
    for (let i = 0; i < 8 / STEP; i += 1) world.step(STEP, input);
    return { screen: SCREEN_PLAY };
  }

  if (name === 'build') {
    p.inventory.wood = 14;
    p.inventory.stone = 4;
    p.inventory.mushroom = 3;
    p.inventory.roasted = 2;
    world.build('spear', p.x, p.y);
    // A ring of fence around the camp, a torch, a big fire.
    const fx = s.fire.x;
    const fy = s.fire.y;
    const spots = [
      [fx - TILE * 3, fy - TILE * 2], [fx - TILE * 3, fy], [fx - TILE * 3, fy + TILE * 2],
      [fx + TILE * 3, fy - TILE * 2], [fx + TILE * 3, fy], [fx + TILE * 3, fy + TILE * 2],
      [fx - TILE, fy - TILE * 3], [fx + TILE, fy - TILE * 3],
    ];
    for (const [x, y] of spots) world.build('fence', x, y);
    world.build('torch', fx - TILE * 2, fy + TILE * 2);
    world.feedFire(p);
    world.feedFire(p);
    const input = scriptedInput([]);
    for (let i = 0; i < 2 / STEP; i += 1) world.step(STEP, input);
    return { screen: SCREEN_PLAY };
  }

  if (name === 'gather') {
    // Morning light: walk to the nearest tree and gather it, steering live.
    const tree = world.nearestResource(p.x, p.y, 100000);
    for (let i = 0; i < 600; i += 1) {
      const dx = tree.x - p.x;
      const dy = tree.y - p.y;
      const d = Math.hypot(dx, dy) || 1;
      if (d < 30) break;
      const dir = { x: dx / d, y: dy / d };
      world.step(STEP, { axis: () => dir, hit: () => false });
    }
    world.gather(p);
    p.inventory.mushroom = 1;
    const idle = scriptedInput([]);
    for (let i = 0; i < 1.2 / STEP; i += 1) world.step(STEP, idle);
    return { screen: SCREEN_PLAY };
  }

  // Default: day. A bright morning at camp, a few seconds in, HUD showing.
  const input = scriptedInput([]);
  for (let i = 0; i < 5 / STEP; i += 1) world.step(STEP, input);
  return { screen: SCREEN_PLAY };
}
