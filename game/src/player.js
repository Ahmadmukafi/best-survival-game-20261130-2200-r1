// EMBERFALL — the build mode: which blueprint is selected, where its ghost
// sits, and what the player can do right here, right now.
import { TILE, COSTS } from './config.js';

export const BLUEPRINTS = ['fence', 'torch', 'spear'];

export const BLUEPRINT_LABEL = {
  fence: 'Fence — 2 wood, blocks lurkers',
  torch: 'Torch — 1 wood + 1 stone, light',
  spear: 'Spear — 2 wood + 1 stone, fight back',
};

export class BuildMode {
  constructor() {
    this.index = 0;
    this.open = false;
  }

  get selected() {
    return BLUEPRINTS[this.index];
  }

  cycle() {
    this.index = (this.index + 1) % BLUEPRINTS.length;
  }

  /** The tile in front of the player where a fence or torch would land. */
  ghostTile(player) {
    const tx = Math.floor((player.x + Math.cos(player.facing) * TILE * 1.4) / TILE);
    const ty = Math.floor((player.y + Math.sin(player.facing) * TILE * 1.4) / TILE);
    return { x: tx * TILE + TILE / 2, y: ty * TILE + TILE / 2, tx, ty };
  }

  /** One line telling the player what they can do where they stand. */
  hint(world) {
    const p = world.state.player;
    const fire = world.state.fire;
    const nearFire = Math.hypot(p.x - fire.x, p.y - fire.y) < 130;
    const res = world.nearestResource(p.x, p.y, 56);
    if (res) return `E — gather ${res.kind}`;
    if (nearFire && p.inventory.wood > 0 && world.state.fire.fuel < 100) return 'F — feed the fire  •  C — cook mushroom';
    if (nearFire && p.inventory.mushroom > 0) return 'C — cook a mushroom at the fire';
    if (this.open) return `B — build ${this.selected}  •  Q — next blueprint`;
    if (p.hasSpear) return 'SPACE — spear attack  •  Q — build';
    return 'Q — build menu  •  gather wood, stone, mushrooms';
  }
}
