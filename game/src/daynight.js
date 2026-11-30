// EMBERFALL — the day/night cycle and the weather. One job: answer "what
// time is it, how dark is it, is it raining" from the world's clock.
import { DAY_LENGTH, DAYLIGHT, RAIN } from './config.js';

export const PHASE = {
  DAY: 'day',
  DUSK: 'dusk',
  NIGHT: 'night',
  DAWN: 'dawn',
};

export class DayNight {
  constructor() {
    this.elapsed = 0;
    this.day = 1;
  }

  /** Seconds into the current day, 0..DAY_LENGTH. */
  get timeOfDay() {
    return this.elapsed % DAY_LENGTH;
  }

  get isNight() {
    return this.timeOfDay >= DAYLIGHT;
  }

  get phase() {
    const t = this.timeOfDay;
    if (t < DAYLIGHT - 10) return PHASE.DAY;
    if (t < DAYLIGHT) return PHASE.DUSK;
    if (t < DAY_LENGTH - 8) return PHASE.NIGHT;
    return PHASE.DAWN;
  }

  /** 0 in full daylight, 1 in the dead of night. */
  get darkness() {
    const t = this.timeOfDay;
    if (t < DAYLIGHT - 10) return 0;
    if (t < DAYLIGHT) return (t - (DAYLIGHT - 10)) / 10;
    if (t < DAYLIGHT + 12) return 1;
    if (t < DAY_LENGTH - 8) return 1;
    return 1 - (t - (DAY_LENGTH - 8)) / 8;
  }

  /** Rain runs in bursts from day 2 on, on a fixed schedule off the clock. */
  get raining() {
    if (this.day < RAIN.firstDay) return false;
    const cycle = RAIN.burstSeconds + RAIN.gapSeconds;
    return (this.elapsed % cycle) < RAIN.burstSeconds;
  }

  /** Human clock for the HUD: 06:00 at dawn, 24:00 at midnight. */
  get clockText() {
    const minutes = Math.floor((this.timeOfDay / DAY_LENGTH) * 24 * 60) + 6 * 60;
    const h = Math.floor(minutes / 60) % 24;
    const m = minutes % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }

  step(dt) {
    this.elapsed += dt;
    this.day = 1 + Math.floor(this.elapsed / DAY_LENGTH);
  }
}
