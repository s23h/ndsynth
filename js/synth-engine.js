// Standalone synth adapter delegating to the shared headless engine
import { engine } from './state.js';

export function playDrum(drum, time, velocity = 1.0, toneOffset = 0) {
  engine.trigger(drum, { time, velocity, toneOffset });
}
