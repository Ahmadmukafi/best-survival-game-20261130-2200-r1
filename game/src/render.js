// EMBERFALL — rendering: the marsh, the camp, the creatures, the fire and
// the night itself. One job: turn a world state into a picture.
import { TILE, WORLD_TILES, VIEW_W, VIEW_H, COLORS } from './config.js';
import { KIND_TREE, KIND_MUSHROOM, KIND_ROCK } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSE = 'pause';
export const SCREEN_OVER = 'over';

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.light = document.createElement('canvas');
    this.light.width = VIEW_W;
    this.light.height = VIEW_H;
    this.camera = { x: 0, y: 0 };
  }

  resize(w, h) {
    this.canvas.width = w;
    this.canvas.height = h;
  }

  follow(player, worldPx) {
    const w = this.canvas.width;
    const h = this.canvas.height;
    this.camera.x = Math.max(0, Math.min(worldPx - w, player.x - w / 2));
    this.camera.y = Math.max(0, Math.min(worldPx - h, player.y - h / 2));
  }

  draw(world, screen, buildMode, time) {
    const ctx = this.ctx;
    const s = world.state;
    const p = s.player;
    const cam = this.camera;
    const W = this.canvas.width;
    const H = this.canvas.height;

    ctx.save();
    ctx.clearRect(0, 0, W, H);

    // Terrain: one tile at a time, shaded by the world's noise.
    const tx0 = Math.max(0, Math.floor(cam.x / TILE));
    const ty0 = Math.max(0, Math.floor(cam.y / TILE));
    const tx1 = Math.min(WORLD_TILES - 1, Math.ceil((cam.x + W) / TILE));
    const ty1 = Math.min(WORLD_TILES - 1, Math.ceil((cam.y + H) / TILE));
    for (let ty = ty0; ty <= ty1; ty += 1) {
      for (let tx = tx0; tx <= tx1; tx += 1) {
        const px = tx * TILE - cam.x;
        const py = ty * TILE - cam.y;
        const kind = world.tileAt(tx * TILE + TILE / 2, ty * TILE + TILE / 2);
        const shade = world.tileShade(tx, ty);
        ctx.fillStyle = kind === 'marsh' ? COLORS.marsh[shade % 2] : kind === 'mud' ? COLORS.mud : COLORS.grass[shade];
        ctx.fillRect(px, py, TILE + 1, TILE + 1);
        if (kind === 'marsh') {
          ctx.fillStyle = 'rgba(120, 170, 140, 0.25)';
          ctx.fillRect(px + 8, py + 12, 20, 4);
          ctx.fillRect(px + 22, py + 30, 16, 4);
        }
        if (kind === 'mud') {
          ctx.fillStyle = 'rgba(0, 0, 0, 0.08)';
          ctx.beginPath();
          ctx.arc(px + 14, py + 30, 5, 0, Math.PI * 2);
          ctx.arc(px + 34, py + 14, 4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // Camp path: a worn ring around the fire.
    ctx.strokeStyle = COLORS.path;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(s.fire.x - cam.x, s.fire.y - cam.y, TILE * 3.4, 0, Math.PI * 2);
    ctx.stroke();

    // Resources.
    for (const r of s.resources) {
      const x = r.x - cam.x;
      const y = r.y - cam.y + Math.sin(time * 1.4 + r.bob) * 2;
      if (x < -60 || y < -60 || x > W + 60 || y > H + 60) continue;
      if (r.kind === KIND_TREE) this.drawTree(ctx, x, y, time);
      else if (r.kind === KIND_ROCK) this.drawRock(ctx, x, y);
      else this.drawMushroom(ctx, x, y);
    }

    // Fences and torches.
    for (const f of s.fences) this.drawFence(ctx, f.x - cam.x, f.y - cam.y);
    for (const t of s.torches) this.drawTorch(ctx, t.x - cam.x, t.y - cam.y, time);

    // The campfire: stones, logs and a flickering flame.
    this.drawFire(ctx, s.fire.x - cam.x, s.fire.y - cam.y, world.fireRadius(), time, world.clock.raining);

    // Lurkers: dark bodies, glowing eyes, a wobble as they stalk.
    for (const l of s.lurkers) this.drawLurker(ctx, l.x - cam.x, l.y - cam.y, time + l.wobble);

    // The player: a hooded forager with a lantern glow at night.
    this.drawPlayer(ctx, p, cam, time);

    // Particles and floating numbers.
    for (const pt of s.particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.max);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x - cam.x, pt.y - cam.y, pt.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    for (const f of s.floaters) {
      ctx.globalAlpha = Math.max(0, f.life);
      ctx.fillStyle = '#fff6d8';
      ctx.fillText(f.text, f.x - cam.x, f.y - cam.y);
    }
    ctx.globalAlpha = 1;

    // Rain: slanted streaks across the whole view.
    if (world.clock.raining) {
      ctx.strokeStyle = 'rgba(180, 200, 220, 0.35)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (const d of s.rainDrops) {
        const dx = d.x - cam.x;
        const dy = d.y - cam.y;
        if (dx < 0 || dy < 0 || dx > W || dy > H) continue;
        ctx.moveTo(dx, dy);
        ctx.lineTo(dx - 6, dy + 16);
      }
      ctx.stroke();
    }

    // Night: a dark veil with holes of light cut around fire, torches, player.
    const dark = world.clock.darkness;
    if (dark > 0.02) {
      const lc = this.light.getContext('2d');
      lc.clearRect(0, 0, VIEW_W, VIEW_H);
      lc.fillStyle = `rgba(6, 8, 26, ${0.82 * dark})`;
      lc.fillRect(0, 0, VIEW_W, VIEW_H);
      lc.globalCompositeOperation = 'destination-out';
      const holes = [];
      holes.push({ x: s.fire.x - cam.x, y: s.fire.y - cam.y, r: world.fireRadius() });
      for (const t of s.torches) holes.push({ x: t.x - cam.x, y: t.y - cam.y, r: 130 });
      holes.push({ x: p.x - cam.x, y: p.y - cam.y, r: 90 });
      for (const h of holes) {
        const g = lc.createRadialGradient(h.x, h.y, 0, h.x, h.y, h.r);
        g.addColorStop(0, 'rgba(0,0,0,1)');
        g.addColorStop(0.7, 'rgba(0,0,0,0.85)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        lc.fillStyle = g;
        lc.beginPath();
        lc.arc(h.x, h.y, h.r, 0, Math.PI * 2);
        lc.fill();
      }
      lc.globalCompositeOperation = 'source-over';
      // Fireflies: tiny lights drifting in the dark.
      for (const f of s.fireflies) {
        const fx = f.x - cam.x;
        const fy = f.y - cam.y;
        if (fx < 0 || fy < 0 || fx > W || fy > H) continue;
        const glow = 0.5 + 0.5 * Math.sin(time * f.speed * 2 + f.phase);
        ctx.fillStyle = `rgba(190, 255, 140, ${0.75 * glow})`;
        ctx.beginPath();
        ctx.arc(fx, fy, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.drawImage(this.light, 0, 0, W, H);
    }

    ctx.restore();
  }

  drawTree(ctx, x, y, time) {
    ctx.fillStyle = '#5a3d24';
    ctx.fillRect(x - 4, y - 6, 8, 16);
    const sway = Math.sin(time * 0.9 + x * 0.01) * 2;
    ctx.fillStyle = COLORS.tree;
    ctx.beginPath();
    ctx.arc(x + sway, y - 22, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COLORS.treeTop;
    ctx.beginPath();
    ctx.arc(x - 6 + sway, y - 28, 13, 0, Math.PI * 2);
    ctx.arc(x + 8 + sway, y - 26, 11, 0, Math.PI * 2);
    ctx.fill();
  }

  drawRock(ctx, x, y) {
    ctx.fillStyle = COLORS.rock;
    ctx.beginPath();
    ctx.moveTo(x - 13, y + 8);
    ctx.lineTo(x - 8, y - 10);
    ctx.lineTo(x + 6, y - 12);
    ctx.lineTo(x + 14, y + 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.beginPath();
    ctx.moveTo(x - 8, y - 10);
    ctx.lineTo(x + 6, y - 12);
    ctx.lineTo(x + 2, y - 2);
    ctx.closePath();
    ctx.fill();
  }

  drawMushroom(ctx, x, y) {
    ctx.fillStyle = '#e8dcc0';
    ctx.fillRect(x - 2, y - 4, 4, 10);
    ctx.fillStyle = COLORS.mushroom;
    ctx.beginPath();
    ctx.arc(x, y - 5, 9, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(x - 3, y - 8, 1.6, 0, Math.PI * 2);
    ctx.arc(x + 3, y - 10, 1.4, 0, Math.PI * 2);
    ctx.fill();
  }

  drawFence(ctx, x, y) {
    ctx.fillStyle = '#7a5a34';
    ctx.fillRect(x - 14, y - 12, 6, 24);
    ctx.fillRect(x + 8, y - 12, 6, 24);
    ctx.fillRect(x - 16, y - 8, 32, 5);
    ctx.fillRect(x - 16, y + 3, 32, 5);
    ctx.fillStyle = '#8f6d40';
    ctx.fillRect(x - 14, y - 14, 6, 4);
    ctx.fillRect(x + 8, y - 14, 6, 4);
  }

  drawTorch(ctx, x, y, time) {
    ctx.fillStyle = '#5a3d24';
    ctx.fillRect(x - 3, y - 4, 6, 18);
    const flick = Math.sin(time * 9 + x) * 2;
    ctx.fillStyle = COLORS.fireMid;
    ctx.beginPath();
    ctx.ellipse(x, y - 12, 5 + flick * 0.3, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COLORS.fireCore;
    ctx.beginPath();
    ctx.ellipse(x, y - 10, 2.6, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  drawFire(ctx, x, y, radius, time, raining) {
    ctx.fillStyle = '#6f6f72';
    for (let i = 0; i < 7; i += 1) {
      const a = (i / 7) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(x + Math.cos(a) * 22, y + Math.sin(a) * 14, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#4a2f18';
    ctx.fillRect(x - 14, y - 2, 28, 5);
    ctx.fillRect(x - 12, y + 2, 24, 5);
    const fuel = Math.max(0.15, radius / 285);
    const fl = Math.sin(time * 11) * 2 + Math.sin(time * 23) * 1.2;
    const h = (46 + fl) * fuel + 10;
    const grad = ctx.createRadialGradient(x, y - 10, 2, x, y - 10, 34 * fuel + 10);
    grad.addColorStop(0, COLORS.fireCore);
    grad.addColorStop(0.55, COLORS.fireMid);
    grad.addColorStop(1, 'rgba(230, 61, 18, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(x, y - h / 2, 19 * fuel + 5, h / 2 + 7, 0, 0, Math.PI * 2);
    ctx.fill();
    if (raining) {
      ctx.fillStyle = 'rgba(200, 220, 240, 0.5)';
      ctx.font = '11px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('rain — the fire burns faster', x, y - 52);
    }
  }

  drawLurker(ctx, x, y, time) {
    const bob = Math.sin(time * 3) * 2;
    ctx.fillStyle = COLORS.lurker;
    ctx.beginPath();
    ctx.ellipse(x, y + bob, 16, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(x - 8, y + 8 + bob, 7, 5, -0.4, 0, Math.PI * 2);
    ctx.ellipse(x + 8, y + 8 + bob, 7, 5, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COLORS.lurkerEye;
    ctx.beginPath();
    ctx.arc(x - 5, y - 3 + bob, 2.6, 0, Math.PI * 2);
    ctx.arc(x + 5, y - 3 + bob, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }

  drawPlayer(ctx, p, cam, time) {
    const x = p.x - cam.x;
    const y = p.y - cam.y;
    const blink = p.invulnerable > 0 && Math.floor(time * 10) % 2 === 0;
    if (blink) ctx.globalAlpha = 0.45;
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(x, y + 14, 14, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Cloak.
    ctx.fillStyle = COLORS.cloak;
    ctx.beginPath();
    ctx.moveTo(x, y - 18);
    ctx.lineTo(x - 13, y + 12);
    ctx.lineTo(x + 13, y + 12);
    ctx.closePath();
    ctx.fill();
    // Head and hood.
    ctx.fillStyle = '#e8b98a';
    ctx.beginPath();
    ctx.arc(x, y - 16, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COLORS.cloak;
    ctx.beginPath();
    ctx.arc(x, y - 18, 10, Math.PI, 0);
    ctx.fill();
    // Spear in hand.
    if (p.hasSpear) {
      ctx.strokeStyle = '#8a6a42';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x + 12, y + 10);
      ctx.lineTo(x + 12 + Math.cos(p.facing) * 26, y + 10 + Math.sin(p.facing) * 26);
      ctx.stroke();
      ctx.fillStyle = '#c8ccd2';
      ctx.beginPath();
      ctx.moveTo(x + 12 + Math.cos(p.facing) * 34, y + 10 + Math.sin(p.facing) * 34);
      ctx.lineTo(x + 12 + Math.cos(p.facing) * 24, y + 10 + Math.sin(p.facing) * 24 - 4);
      ctx.lineTo(x + 12 + Math.cos(p.facing) * 24, y + 10 + Math.sin(p.facing) * 24 + 4);
      ctx.closePath();
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}
