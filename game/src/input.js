// EMBERFALL — keyboard and mouse input. One job: turn raw events into a
// stable, per-frame view of what the player is asking for.
export const KEYS = {
  up: ['KeyW', 'ArrowUp'],
  down: ['KeyS', 'ArrowDown'],
  left: ['KeyA', 'ArrowLeft'],
  right: ['KeyD', 'ArrowRight'],
  gather: ['KeyE'],
  feed: ['KeyF'],
  buildCycle: ['KeyQ'],
  build: ['KeyB'],
  attack: ['Space'],
  cook: ['KeyC'],
  eat: ['KeyV'],
  pause: ['KeyP'],
  confirm: ['Enter'],
  restart: ['KeyR'],
};

export class Input {
  constructor(canvas) {
    this.down = new Set();
    this.pressed = new Set();
    this.mouse = { x: 0, y: 0, clicked: false, worldX: 0, worldY: 0 };
    this.canvas = canvas;
    this.onKeyDown = (event) => {
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) event.preventDefault();
      if (!this.down.has(event.code)) this.pressed.add(event.code);
      this.down.add(event.code);
    };
    this.onKeyUp = (event) => {
      this.down.delete(event.code);
    };
    this.onMouseMove = (event) => {
      const rect = canvas.getBoundingClientRect();
      this.mouse.x = event.clientX - rect.left;
      this.mouse.y = event.clientY - rect.top;
    };
    this.onMouseDown = (event) => {
      this.onMouseMove(event);
      this.mouse.clicked = true;
    };
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    canvas.addEventListener('mousemove', this.onMouseMove);
    canvas.addEventListener('mousedown', this.onMouseDown);
  }

  held(action) {
    return KEYS[action].some((code) => this.down.has(code));
  }

  /** True once, on the frame the key went down. */
  hit(action) {
    return KEYS[action].some((code) => this.pressed.has(code));
  }

  axis() {
    const x = (this.held('right') ? 1 : 0) - (this.held('left') ? 1 : 0);
    const y = (this.held('down') ? 1 : 0) - (this.held('up') ? 1 : 0);
    return { x, y };
  }

  /** Call at the end of each frame: pressed keys and clicks are one-frame events. */
  endFrame() {
    this.pressed.clear();
    this.mouse.clicked = false;
  }

  destroy() {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    this.canvas.removeEventListener('mousemove', this.onMouseMove);
    this.canvas.removeEventListener('mousedown', this.onMouseDown);
  }
}
