import { ctx } from './audio-context.js';
import { playDrum } from './synth-engine.js';
import { humanize, shouldInsertGhost, ghostVelocity } from './humanizer.js';
import { state } from './state.js';

let timerId = null;
let nextStepTime = 0;
let lastGhost = {}; // row → bool, prevent consecutive ghosts

function stepInterval() { return 60 / state.bpm / 4; }

export function effectiveProb(row, step) {
  const v = state.pattern[row][step];
  if (v === 0) return 0;
  if (v === -1) return state.drums[row].prob || 100;
  return v;
}

function scheduler() {
  while (nextStepTime < ctx.currentTime + 0.05) {
    state.currentStep = (state.currentStep + 1) % 16;
    const time = nextStepTime;
    const h = state.humanize;

    state.drums.forEach((drum, row) => {
      const eff = effectiveProb(row, state.currentStep);
      if (eff > 0 && Math.random() * 100 < eff) {
        const mod = humanize(h, 1.0);
        playDrum(drum, time + mod.timingOffset, mod.velocity, mod.toneOffset);
        lastGhost[row] = false;
      } else if (drum.ghostEnabled && h.ghostNoteProb > 0 && !lastGhost[row] && shouldInsertGhost(h)) {
        const mod = humanize(h, ghostVelocity());
        playDrum(drum, time + mod.timingOffset, mod.velocity, mod.toneOffset);
        lastGhost[row] = true;
      } else {
        lastGhost[row] = false;
      }
    });

    // Update playhead
    for (const ph of state.playheadEls) ph.remove();
    state.playheadEls = [];
    for (let row = 0; row < state.drums.length; row++) {
      if (state.cellEls[row] && state.cellEls[row][state.currentStep]) {
        const ph = document.createElement('div');
        ph.className = 'playhead';
        state.cellEls[row][state.currentStep].appendChild(ph);
        state.playheadEls.push(ph);
      }
    }

    nextStepTime += stepInterval();
  }
  timerId = setTimeout(scheduler, 20);
}

export function togglePlay() {
  const playBtn = document.getElementById('playBtn');
  if (state.playing) {
    state.playing = false;
    clearTimeout(timerId);
    playBtn.textContent = 'Play';
    playBtn.classList.remove('active');
    for (const ph of state.playheadEls) ph.remove();
    state.playheadEls = [];
    state.currentStep = -1;
  } else {
    if (ctx.state === 'suspended') ctx.resume();
    state.playing = true;
    state.currentStep = -1;
    nextStepTime = ctx.currentTime;
    lastGhost = {};
    playBtn.textContent = 'Stop';
    playBtn.classList.add('active');
    scheduler();
  }
}
