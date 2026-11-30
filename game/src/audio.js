// EMBERFALL — sound: tiny WebAudio blips, synthesized, no audio files.
// One job: short feedback sounds. Silent until the first key or click.
export class Sound {
  constructor() {
    this.ctx = null;
    this.enabled = true;
  }

  unlock() {
    if (this.ctx) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
    } catch {
      this.ctx = null;
    }
  }

  blip(freq, dur, type, gain) {
    if (!this.ctx || !this.enabled) return;
    try {
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(gain || 0.06, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(g);
      g.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + dur);
    } catch {
      // Sound never breaks the game.
    }
  }

  pickup() {
    this.blip(660, 0.09, 'sine', 0.05);
    setTimeout(() => this.blip(880, 0.08, 'sine', 0.04), 60);
  }

  hit() {
    this.blip(140, 0.16, 'sawtooth', 0.07);
  }

  build() {
    this.blip(330, 0.08, 'triangle', 0.06);
    setTimeout(() => this.blip(440, 0.1, 'triangle', 0.05), 70);
  }

  cook() {
    this.blip(520, 0.12, 'sine', 0.05);
  }

  gameOver() {
    this.blip(220, 0.3, 'sine', 0.06);
    setTimeout(() => this.blip(165, 0.4, 'sine', 0.06), 220);
  }
}
