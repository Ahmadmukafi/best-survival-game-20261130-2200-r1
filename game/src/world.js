// EMBERFALL — the world: terrain, resources, the campfire, fences, torches
// and the night's Lurkers. One job: hold the state and step it forward.
import {
  TILE, WORLD_TILES, WORLD_PX, FIRE, LURKER, YIELD, SCORES,
  HUNGER_DRAIN, STARVE_DAMAGE,
} from './config.js';
import { mulberry32, rollInt, makeNoise } from './random.js';
import { DayNight } from './daynight.js';
import { spawnPoint, nightCap, speedInLight } from './enemies.js';
import { payCost } from './crafting.js';

export const EVENT_OVER = 1;
export const EVENT_PICKUP = 2;
export const EVENT_HIT = 4;

export const KIND_TREE = 'tree';
export const KIND_MUSHROOM = 'mushroom';
export const KIND_ROCK = 'rock';

export class World {
  constructor(seed) {
    this.seed = seed;
    this.rng = mulberry32(seed);
    this.noise = makeNoise(seed + 7);
    this.clock = new DayNight();
    this.time = 0;
    this.score = 0;
    this.lurkersBeaten = 0;
    this.gathered = 0;
    this.state = this.freshState();
    this.buildWorld();
  }

  freshState() {
    return {
      player: {
        x: WORLD_PX / 2, y: WORLD_PX / 2 + 96,
        vx: 0, vy: 0, facing: 0,
        health: 100, hunger: 100,
        invulnerable: 0, gatherTimer: 0, attackTimer: 0,
        hasSpear: false,
        inventory: { wood: 0, stone: 0, mushroom: 0, roasted: 0, torch: 0 },
      },
      fire: { x: WORLD_PX / 2, y: WORLD_PX / 2, fuel: FIRE.startFuel },
      resources: [],
      fences: [],
      torches: [],
      lurkers: [],
      particles: [],
      floaters: [],
      messages: [],
      rainDrops: [],
      fireflies: [],
      spawnDebt: 0,
      gameOver: false,
      lurkerSeq: 0,
    };
  }

  buildWorld() {
    const s = this.state;
    // Camp clearing: a mud circle around the fire so the camp reads at a glance.
    this.clearing = { x: WORLD_PX / 2, y: WORLD_PX / 2, r: TILE * 4 };
    for (let i = 0; i < 90; i += 1) {
      const kind = this.rng() < 0.5 ? KIND_TREE : this.rng() < 0.6 ? KIND_MUSHROOM : KIND_ROCK;
      const x = TILE * 2 + this.rng() * (WORLD_PX - TILE * 4);
      const y = TILE * 2 + this.rng() * (WORLD_PX - TILE * 4);
      if (Math.hypot(x - this.clearing.x, y - this.clearing.y) < this.clearing.r + TILE) continue;
      s.resources.push({ kind, x, y, amount: kind === KIND_TREE ? 2 : 1, bob: this.rng() * Math.PI * 2 });
    }
    for (let i = 0; i < 70; i += 1) {
      s.fireflies.push({ x: this.rng() * WORLD_PX, y: this.rng() * WORLD_PX, phase: this.rng() * Math.PI * 2, speed: 0.3 + this.rng() * 0.5 });
    }
    for (let i = 0; i < 90; i += 1) {
      s.rainDrops.push({ x: this.rng() * WORLD_PX, y: this.rng() * WORLD_PX, speed: 500 + this.rng() * 260 });
    }
  }

  tileAt(px, py) {
    const tx = Math.floor(px / TILE);
    const ty = Math.floor(py / TILE);
    if (tx < 0 || ty < 0 || tx >= WORLD_TILES || ty >= WORLD_TILES) return 'void';
    const d = Math.hypot(px - this.clearing.x, py - this.clearing.y);
    if (d < this.clearing.r) return 'mud';
    const n = this.noise(tx * 0.35, ty * 0.35);
    if (n > 0.72) return 'marsh';
    return 'grass';
  }

  tileShade(tx, ty) {
    const n = this.noise(tx * 0.9 + 40, ty * 0.9 + 40);
    return Math.floor(n * 4);
  }

  /** The fire's light radius right now. */
  fireRadius() {
    return FIRE.baseRadius + this.state.fire.fuel * FIRE.radiusPerFuel;
  }

  fireLightAt(x, y) {
    const fr = this.fireRadius();
    const d = Math.hypot(x - this.state.fire.x, y - this.state.fire.y);
    if (d >= fr) return 0;
    return 1 - d / fr;
  }

  torchLightAt(x, y) {
    let best = 0;
    for (const t of this.state.torches) {
      const d = Math.hypot(x - t.x, y - t.y);
      if (d < 130) best = Math.max(best, 1 - d / 130);
    }
    return best;
  }

  /** How lit a point is: 1 in daylight, fire/torch light at night. */
  lightAt(x, y) {
    const dark = this.clock.darkness;
    if (dark <= 0) return 1;
    const lit = Math.max(this.fireLightAt(x, y), this.torchLightAt(x, y));
    return Math.max(0.12, 1 - dark * (1 - lit));
  }

  blockedAt(x, y, radius) {
    if (x < TILE || y < TILE || x > WORLD_PX - TILE || y > WORLD_PX - TILE) return true;
    for (const f of this.state.fences) {
      if (Math.hypot(x - f.x, y - f.y) < radius + 14) return true;
    }
    for (const r of this.state.resources) {
      if (r.kind === KIND_TREE && Math.hypot(x - r.x, y - r.y) < radius + 13) return true;
      if (r.kind === KIND_ROCK && Math.hypot(x - r.x, y - r.y) < radius + 12) return true;
    }
    return false;
  }

  nearestResource(x, y, range) {
    let best = null;
    let bestD = range;
    for (const r of this.state.resources) {
      const d = Math.hypot(x - r.x, y - r.y);
      if (d < bestD) {
        best = r;
        bestD = d;
      }
    }
    return best;
  }

  gather(player) {
    const r = this.nearestResource(player.x, player.y, 56);
    if (!r) return null;
    const gain = YIELD[r.kind];
    for (const [key, amount] of Object.entries(gain)) {
      player.inventory[key] = (player.inventory[key] || 0) + amount;
    }
    this.state.resources = this.state.resources.filter((item) => item !== r);
    this.gathered += 1;
    this.score += SCORES.gather;
    this.burst(r.x, r.y, '#b9e39a', 8);
    this.floater(r.x, r.y - 20, `+${gain.wood ? gain.wood + ' wood' : gain.mushroom ? '1 mushroom' : '1 stone'}`);
    return r;
  }

  feedFire(player) {
    if (player.inventory.wood < 1) return false;
    if (this.state.fire.fuel >= FIRE.maxFuel) return false;
    player.inventory.wood -= 1;
    this.state.fire.fuel = Math.min(FIRE.maxFuel, this.state.fire.fuel + FIRE.feedWood);
    this.burst(this.state.fire.x, this.state.fire.y - 10, '#ffd23f', 10);
    this.floater(this.state.fire.x, this.state.fire.y - 46, '+fire');
    return true;
  }

  cook(player) {
    if (player.inventory.mushroom < 1) return false;
    if (Math.hypot(player.x - this.state.fire.x, player.y - this.state.fire.y) > 130) return false;
    player.inventory.mushroom -= 1;
    player.inventory.roasted += 1;
    this.floater(player.x, player.y - 30, 'roasted +1');
    return true;
  }

  eat(player) {
    if (player.inventory.roasted > 0) {
      player.inventory.roasted -= 1;
      player.hunger = Math.min(100, player.hunger + 30);
      player.health = Math.min(100, player.health + 5);
      this.floater(player.x, player.y - 30, '+30 food');
      return true;
    }
    if (player.inventory.mushroom > 0) {
      player.inventory.mushroom -= 1;
      player.hunger = Math.min(100, player.hunger + 8);
      this.floater(player.x, player.y - 30, '+8 food');
      return true;
    }
    return false;
  }

  build(kind, x, y) {
    const inv = this.state.player.inventory;
    if (kind === 'fence' || kind === 'torch') {
      if (Math.hypot(x - this.state.fire.x, y - this.state.fire.y) < 70) return false;
      if (this.blockedAt(x, y, 6)) return false;
    }
    if (!payCost(inv, kind)) return false;
    if (kind === 'fence') this.state.fences.push({ x, y });
    if (kind === 'torch') this.state.torches.push({ x, y });
    if (kind === 'spear') this.state.player.hasSpear = true;
    this.burst(x, y, '#e8c15a', 8);
    return true;
  }

  spawnLurker() {
    const s = this.state;
    const at = spawnPoint(this.rng);
    s.lurkers.push({
      id: s.lurkerSeq,
      x: at.x,
      y: at.y,
      attackTimer: 0,
      wobble: this.rng() * Math.PI * 2,
    });
    s.lurkerSeq += 1;
  }

  burst(x, y, color, count) {
    for (let i = 0; i < count; i += 1) {
      const a = this.rng() * Math.PI * 2;
      const sp = 30 + this.rng() * 70;
      this.state.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.5 + this.rng() * 0.4, max: 0.9, color, size: 2 + this.rng() * 3 });
    }
  }

  floater(x, y, text) {
    this.state.floaters.push({ x, y, text, life: 1.1 });
  }

  say(text) {
    this.state.messages.push({ text, life: 2.4 });
    if (this.state.messages.length > 3) this.state.messages.shift();
  }

  reset() {
    this.rng = mulberry32(this.seed);
    this.noise = makeNoise(this.seed + 7);
    this.clock = new DayNight();
    this.time = 0;
    this.score = 0;
    this.lurkersBeaten = 0;
    this.gathered = 0;
    this.state = this.freshState();
    this.buildWorld();
  }

  step(dt, input) {
    const s = this.state;
    const p = s.player;
    if (s.gameOver) return 0;
    this.time += dt;
    this.clock.step(dt);

    // Hunger and starvation.
    p.hunger = Math.max(0, p.hunger - HUNGER_DRAIN * dt);
    if (p.hunger <= 0) {
      p.health -= STARVE_DAMAGE * dt;
      if (p.health <= 0) {
        p.health = 0;
        s.gameOver = true;
        return EVENT_OVER;
      }
    }
    if (p.invulnerable > 0) p.invulnerable -= dt;
    if (p.gatherTimer > 0) p.gatherTimer -= dt;
    if (p.attackTimer > 0) p.attackTimer -= dt;

    // The fire burns; rain makes it burn faster.
    const burn = this.clock.raining ? FIRE.burnRain : FIRE.burnPerSecond;
    s.fire.fuel = Math.max(0, s.fire.fuel - burn * dt);

    // Movement.
    const ax = input.axis();
    const len = Math.hypot(ax.x, ax.y);
    if (len > 0) {
      const nx = p.x + (ax.x / len) * 185 * dt;
      const ny = p.y + (ax.y / len) * 185 * dt;
      if (!this.blockedAt(nx, p.y, 15)) p.x = nx;
      if (!this.blockedAt(p.x, ny, 15)) p.y = ny;
      p.facing = Math.atan2(ax.y, ax.x);
    }

    // Gather.
    if (input.hit('gather') && p.gatherTimer <= 0) {
      p.gatherTimer = 0.35;
      const got = this.gather(p);
      if (got) this.say(`+${got.kind === 'tree' ? '2 wood' : got.kind === 'mushroom' ? '1 mushroom' : '1 stone'}`);
    }
    if (input.hit('feed')) {
      if (!this.feedFire(p)) this.say('need wood — or fire is full');
    }
    if (input.hit('cook')) {
      if (!this.cook(p)) this.say('need a mushroom near the fire');
    }
    if (input.hit('eat')) {
      if (!this.eat(p)) this.say('nothing to eat');
    }

    // Attack: a spear arc in front of the player.
    if (input.hit('attack') && p.attackTimer <= 0 && p.hasSpear) {
      p.attackTimer = 0.45;
      const px = p.x + Math.cos(p.facing) * 40;
      const py = p.y + Math.sin(p.facing) * 40;
      let hitAny = false;
      for (const l of [...s.lurkers]) {
        const d = Math.hypot(l.x - px, l.y - py);
        if (d < 78) {
          s.lurkers = s.lurkers.filter((item) => item !== l);
          this.lurkersBeaten += 1;
          this.score += SCORES.lurker;
          this.burst(l.x, l.y, '#8a7fd6', 14);
          this.floater(l.x, l.y - 20, 'lurker down!');
          hitAny = true;
        }
      }
      if (!hitAny) this.burst(px, py, '#cfc4a8', 4);
    }

    // Night spawns: one lurker every ~14 s of night, more on later days.
    if (this.clock.isNight) {
      s.spawnDebt += dt / 14;
      const cap = nightCap(this.clock.day);
      if (s.spawnDebt >= 1 && s.lurkers.length < cap) {
        s.spawnDebt -= 1;
        this.spawnLurker();
      }
    }

    // Lurkers hunt the player but fear the firelight.
    for (const l of s.lurkers) {
      l.wobble += dt * 2;
      const dx = p.x - l.x;
      const dy = p.y - l.y;
      const d = Math.hypot(dx, dy) || 1;
      const light = Math.max(this.fireLightAt(l.x, l.y), this.torchLightAt(l.x, l.y));
      const speed = speedInLight(light);
      const nx = l.x + (dx / d) * speed * dt + Math.cos(l.wobble) * 6 * dt;
      const ny = l.y + (dy / d) * speed * dt + Math.sin(l.wobble) * 6 * dt;
      let blocked = false;
      for (const f of s.fences) {
        if (Math.hypot(nx - f.x, ny - f.y) < 15 + 14) blocked = true;
      }
      if (!blocked) {
        l.x = nx;
        l.y = ny;
      }
      l.attackTimer -= dt;
      if (d < 32 && l.attackTimer <= 0) {
        l.attackTimer = LURKER.attackCooldown;
        if (p.invulnerable <= 0) {
          p.health -= LURKER.damage;
          p.invulnerable = 1.0;
          this.burst(p.x, p.y, '#ff5a4b', 10);
          this.say('a lurker bit you!');
          if (p.health <= 0) {
            p.health = 0;
            s.gameOver = true;
            return EVENT_OVER;
          }
        }
      }
    }

    // Particles, floaters, messages.
    for (const pt of s.particles) {
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.life -= dt;
    }
    s.particles = s.particles.filter((pt) => pt.life > 0);
    for (const f of s.floaters) {
      f.y -= 28 * dt;
      f.life -= dt;
    }
    s.floaters = s.floaters.filter((f) => f.life > 0);
    for (const m of s.messages) m.life -= dt;
    s.messages = s.messages.filter((m) => m.life > 0);
    if (this.clock.raining) {
      for (const drop of s.rainDrops) {
        drop.y += drop.speed * dt;
        if (drop.y > WORLD_PX) {
          drop.y = -10;
          drop.x = this.rng() * WORLD_PX;
        }
      }
    }
    return 0;
  }
}
