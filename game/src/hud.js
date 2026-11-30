// EMBERFALL — the HUD: health, hunger, fire fuel, the clock, the inventory
// and the hints. One job: everything the player needs to know, in the same
// art as the world.
import { COLORS } from './config.js';
import { BLUEPRINT_LABEL, BLUEPRINTS } from './player.js';
import { costText } from './crafting.js';

function bar(ctx, x, y, w, h, frac, fill, label) {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = fill;
  ctx.fillRect(x + 2, y + 2, Math.max(0, (w - 4) * Math.max(0, Math.min(1, frac))), h - 4);
  ctx.fillStyle = COLORS.hudText;
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(label, x + 6, y + h - 4);
}

export function drawHud(ctx, W, H, world, screen, buildMode) {
  const s = world.state;
  const p = s.player;
  const clock = world.clock;

  // Top bar.
  ctx.fillStyle = COLORS.hudBg;
  ctx.fillRect(0, 0, W, 64);
  ctx.fillStyle = COLORS.hudText;
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('EMBERFALL', 16, 26);
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillStyle = '#cfc4a8';
  ctx.fillText('Bertahan di Rawa Cahaya', 16, 46);

  // Day and clock, with a sun or moon.
  const dayText = `Day ${clock.day}  •  ${clock.clockText}`;
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillStyle = COLORS.hudText;
  ctx.textAlign = 'center';
  const sunX = W / 2 - 60;
  const sunY = 32;
  if (clock.isNight) {
    ctx.fillStyle = '#e8e4c8';
    ctx.beginPath();
    ctx.arc(sunX, sunY, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COLORS.hudBg;
    ctx.beginPath();
    ctx.arc(sunX + 5, sunY - 3, 9, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = COLORS.hudAccent;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 11, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = COLORS.hudText;
  ctx.fillText(dayText, W / 2 + 16, 38);

  // Health, hunger, fire fuel.
  bar(ctx, W - 560, 12, 160, 18, p.health / 100, p.health > 30 ? '#5cb85c' : '#d9534f', `HP ${Math.ceil(p.health)}`);
  bar(ctx, W - 390, 12, 160, 18, p.hunger / 100, '#e8a33d', `Food ${Math.ceil(p.hunger)}`);
  bar(ctx, W - 220, 12, 160, 18, s.fire.fuel / 100, '#ff8c1a', `Fire ${Math.ceil(s.fire.fuel)}`);
  ctx.font = '13px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillStyle = '#cfc4a8';
  ctx.fillText(`Score ${world.score}  •  Day ${clock.day}`, W - 16, 52);

  // Inventory slots, bottom left.
  const inv = p.inventory;
  const slots = [
    ['Wood', inv.wood, '#8a6a42'],
    ['Stone', inv.stone, '#9aa0a3'],
    ['Mushroom', inv.mushroom, '#d95f4b'],
    ['Roasted', inv.roasted, '#e8a33d'],
    ['Torch', inv.torch, '#ffd23f'],
  ];
  ctx.font = 'bold 14px system-ui, sans-serif';
  let sx = 16;
  for (const [name, count, color] of slots) {
    ctx.fillStyle = COLORS.hudBg;
    ctx.fillRect(sx, H - 56, 122, 42);
    ctx.fillStyle = color;
    ctx.fillRect(sx + 8, H - 46, 12, 12);
    ctx.fillStyle = COLORS.hudText;
    ctx.textAlign = 'left';
    ctx.fillText(`${name} ×${count}`, sx + 26, H - 34);
    sx += 130;
  }
  if (p.hasSpear) {
    ctx.fillStyle = COLORS.hudBg;
    ctx.fillRect(sx, H - 56, 122, 42);
    ctx.fillStyle = '#c8ccd2';
    ctx.fillRect(sx + 8, H - 46, 12, 12);
    ctx.fillStyle = COLORS.hudText;
    ctx.fillText('Spear ✓', sx + 26, H - 34);
  }

  // Build menu, bottom centre, when open.
  if (buildMode.open) {
    ctx.fillStyle = COLORS.hudBg;
    const bw = 460;
    ctx.fillRect(W / 2 - bw / 2, H - 108, bw, 46);
    ctx.fillStyle = COLORS.hudText;
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    const sel = buildMode.selected;
    ctx.fillText(`${BLUEPRINT_LABEL[sel]}  —  B builds, Q next`, W / 2, H - 90);
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillStyle = '#cfc4a8';
    ctx.fillText(BLUEPRINTS.map((b) => (b === sel ? `[${b}]` : b)).join('   '), W / 2, H - 70);
  }

  // Hint line, bottom right.
  ctx.font = '13px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillStyle = '#e8e0c8';
  ctx.fillText(buildMode.hint(world), W - 16, H - 66);

  // Messages above the hint.
  ctx.textAlign = 'right';
  let my = H - 88;
  for (const m of [...s.messages].reverse()) {
    ctx.globalAlpha = Math.max(0, Math.min(1, m.life));
    ctx.fillStyle = '#fff6d8';
    ctx.fillText(m.text, W - 16, my);
    my -= 18;
  }
  ctx.globalAlpha = 1;

  // Rain note.
  if (clock.raining) {
    ctx.fillStyle = '#bcd2e8';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('☂ rain — the fire burns twice as fast', 16, 84);
  }

  // Screens over the game.
  if (screen === 'title') {
    ctx.fillStyle = 'rgba(8, 12, 8, 0.72)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.hudAccent;
    ctx.font = 'bold 64px Georgia, serif';
    ctx.fillText('EMBERFALL', W / 2, H / 2 - 90);
    ctx.fillStyle = COLORS.hudText;
    ctx.font = '22px Georgia, serif';
    ctx.fillText('Bertahan di Rawa Cahaya', W / 2, H / 2 - 52);
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillStyle = '#cfc4a8';
    ctx.fillText('Gather by day. Keep the fire alive. The Lurkers come out at night.', W / 2, H / 2 - 12);
    ctx.fillText('WASD move  •  E gather  •  F feed fire  •  Q build  •  SPACE spear  •  C cook  •  V eat', W / 2, H / 2 + 22);
    ctx.fillStyle = COLORS.hudText;
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText('Press ENTER to survive', W / 2, H / 2 + 66);
  } else if (screen === 'pause') {
    ctx.fillStyle = 'rgba(8, 12, 8, 0.6)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.hudText;
    ctx.font = 'bold 40px Georgia, serif';
    ctx.fillText('Paused', W / 2, H / 2 - 10);
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillText('Press P to keep going', W / 2, H / 2 + 24);
  } else if (screen === 'over') {
    ctx.fillStyle = 'rgba(20, 6, 6, 0.78)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ff8c7a';
    ctx.font = 'bold 52px Georgia, serif';
    ctx.fillText('The marsh takes you', W / 2, H / 2 - 60);
    ctx.fillStyle = COLORS.hudText;
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillText(`You survived ${clock.day} day${clock.day === 1 ? '' : 's'}  •  ${world.lurkersBeaten} lurkers beaten  •  Score ${world.score}`, W / 2, H / 2 - 16);
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.fillText('Press R to try again', W / 2, H / 2 + 28);
  }
}
