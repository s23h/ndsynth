import { ctx } from './audio-context.js';
import { playDrum } from './synth-engine.js';
import { recordHit } from './sequencer.js';
import { state } from './state.js';

const $ = id => document.getElementById(id);

export function rebuildPads() {
  const padsEl = $('pads');
  padsEl.innerHTML = '';

  state.drums.forEach((drum, row) => {
    const pad = document.createElement('div');
    pad.className = 'pad';
    pad.style.setProperty('--color', drum.color);
    pad.innerHTML = `<span class="pad-key">${drum.key ? drum.key.toUpperCase() : ''}</span><span class="pad-name">${drum.name}</span>`;
    pad.addEventListener('pointerdown', () => triggerPad(row));
    padsEl.appendChild(pad);
  });
}

export function triggerPad(row) {
  if (ctx.state === 'suspended') ctx.resume();
  playDrum(state.drums[row], ctx.currentTime);
  recordHit(row);
  // Flash the pad if visible
  const padsEl = $('pads');
  const pad = padsEl.children[row];
  if (pad) {
    pad.classList.add('hit');
    setTimeout(() => pad.classList.remove('hit'), 100);
  }
  // Flash the inline key badge on the row
  const grid = $('grid');
  const keyBadges = grid.querySelectorAll('.key');
  if (keyBadges[row]) {
    keyBadges[row].classList.add('hit');
    setTimeout(() => keyBadges[row].classList.remove('hit'), 120);
  }
}
