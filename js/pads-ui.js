import { ctx } from './audio-context.js';
import { playDrum } from './synth-engine.js';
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
    pad.addEventListener('mousedown', () => triggerPad(row));
    padsEl.appendChild(pad);
  });
}

export function triggerPad(row) {
  if (ctx.state === 'suspended') ctx.resume();
  playDrum(state.drums[row], ctx.currentTime);
  const padsEl = $('pads');
  const pad = padsEl.children[row];
  if (pad) {
    pad.classList.add('hit');
    setTimeout(() => pad.classList.remove('hit'), 100);
  }
}
