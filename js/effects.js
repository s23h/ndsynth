// Standalone effects adapter delegating to the shared headless engine
import { engine } from './state.js';

export function initEffects() {
  return engine.ready;
}

export function setSaturation(amount) {
  engine.setEffects({ saturation: amount });
}

export function setReverbLevel(level) {
  engine.setEffects({ reverb: level });
}

export function getSaturation() {
  return engine.state.effects.saturation;
}

export function getReverbLevel() {
  return engine.state.effects.reverb;
}
