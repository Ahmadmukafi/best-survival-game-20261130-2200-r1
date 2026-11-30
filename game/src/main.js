// EMBERFALL — the game loop: screens, input, the world step and the draw.
// One job: run the game. Screens: title -> play <-> pause -> over.
import { World, EVENT_OVER } from './world.js';
import { Renderer, SCREEN_TITLE, SCREEN_PLAY, SCREEN_PAUSE, SCREEN_OVER } from './render.js';
import { Input } from './input.js';
import { BuildMode } from './player.js';
import { drawHud } from './hud.js';
import { Sound } from './audio.js';
import { stageShot } from './shots.js';
import { VIEW_W, VIEW_H } from './config.js';

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || 7);
const shotName = params.get('shot');

const canvas = document.getElementById('game');
const renderer = new Renderer(canvas);
const world = new World(seed);
const input = new Input(canvas);
const buildMode = new BuildMode();
const sound = new Sound();

let screen = SCREEN_TITLE;
let staged = false;

function fitCanvas() {
  renderer.resize(window.innerWidth, window.innerHeight);
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

if (shotName) {
  // Screenshot staging: one fixed frame, no loop, no wall-clock dependence.
  // Re-draw on resize: resizing a canvas clears it, and a screenshot tool
  // may resize the viewport after load.
  const stagedShot = stageShot(shotName, world);
  screen = stagedShot.screen;
  // The build shot shows the open build menu over the finished fences.
  if (shotName === 'build') {
    buildMode.open = true;
    buildMode.index = 0; // fence selected
  }
  const drawStaged = () => {
    fitCanvas();
    renderer.follow(world.state.player, 2688);
    renderer.draw(world, screen, buildMode, world.time);
    drawHud(renderer.ctx, renderer.canvas.width, renderer.canvas.height, world, screen, buildMode);
  };
  drawStaged();
  window.addEventListener('resize', drawStaged);
  document.title = `EMBERFALL — ${shotName}`;
  staged = true;
}

let last = performance.now();
let accumulated = 0;

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (staged) return;

  sound.unlock();

  if (screen === SCREEN_TITLE) {
    if (input.hit('confirm')) {
      screen = SCREEN_PLAY;
      sound.build();
    }
  } else if (screen === SCREEN_PLAY) {
    if (input.hit('pause')) {
      screen = SCREEN_PAUSE;
    } else {
      if (input.hit('buildCycle')) {
        buildMode.open = true;
        buildMode.cycle();
      }
      if (input.hit('build') && buildMode.open) {
        const kind = buildMode.selected;
        if (kind === 'spear') {
          if (world.build('spear', world.state.player.x, world.state.player.y)) {
            sound.build();
            world.say('spear crafted — SPACE to strike');
          } else {
            world.say('need 2 wood + 1 stone for a spear');
          }
        } else {
          const ghost = buildMode.ghostTile(world.state.player);
          if (world.build(kind, ghost.x, ghost.y)) {
            sound.build();
            world.say(`${kind} built`);
          } else {
            world.say(`cannot build ${kind} here — need ${kind === 'fence' ? '2 wood' : '1 wood + 1 stone'}`);
          }
        }
      }
      if (input.mouse.clicked && buildMode.open) {
        const kind = buildMode.selected;
        if (kind !== 'spear') {
          const wx = input.mouse.x + renderer.camera.x;
          const wy = input.mouse.y + renderer.camera.y;
          if (world.build(kind, wx, wy)) {
            sound.build();
            world.say(`${kind} built`);
          }
        }
      }
      const before = world.state.player.health;
      const events = world.step(dt, input);
      if (world.state.player.health < before) sound.hit();
      if (events & EVENT_OVER) {
        screen = SCREEN_OVER;
        sound.gameOver();
      }
    }
  } else if (screen === SCREEN_PAUSE) {
    if (input.hit('pause') || input.hit('confirm')) screen = SCREEN_PLAY;
  } else if (screen === SCREEN_OVER) {
    if (input.hit('restart')) {
      world.reset();
      screen = SCREEN_TITLE;
    }
  }

  accumulated += dt;
  renderer.follow(world.state.player, 2688);
  renderer.draw(world, screen, buildMode, accumulated);
  drawHud(renderer.ctx, renderer.canvas.width, renderer.canvas.height, world, screen, buildMode);
  input.endFrame();
}

if (!staged) requestAnimationFrame(frame);
