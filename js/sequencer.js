import { ctx } from './audio-context.js';
import { playDrum } from './synth-engine.js';
import { humanize, shouldInsertGhost, ghostVelocity } from './humanizer.js';
import { state } from './state.js';
import { updateCellVisual } from './grid-ui.js';

let timerId = null;
let playStartTime = 0;
let nextStepTime = 0;
let totalStepsScheduled = 0;
let lastGhost = {}; // row → bool, prevent consecutive ghosts
let rafId = null;

function stepInterval() { return 60 / state.bpm / 4; }

export function effectiveProb(row, step) {
  if (!state.pattern[row] || step >= state.pattern[row].length) return 0;
  const v = state.pattern[row][step];
  if (v === 0) return 0;
  if (v === -1) return state.drums[row].prob || 100;
  return v;
}

// Build humanize params from per-drum values
function drumHumanize(drum) {
  const amt = drum.humanize || 0;
  return {
    velocityJitter: amt,
    timingJitter: amt * 0.3,
    toneJitter: amt
  };
}

function triggerCellAnimation(row, step) {
  if (!state.cellEls[row] || !state.cellEls[row][step]) return;
  const cell = state.cellEls[row][step];
  cell.classList.remove('triggered');
  void cell.offsetWidth;
  cell.classList.add('triggered');
}

// Track the audio-time each step was scheduled at, for accurate recording quantization
let lastScheduledStepTime = 0;

export function rowStepCount(row) {
  return (state.stepCounts[row] > 0) ? state.stepCounts[row] : state.barLength;
}

// Audio-only scheduler — no DOM work here
function scheduler() {
  while (nextStepTime < ctx.currentTime + 0.1) {
    state.currentStep = (state.currentStep + 1) % state.barLength;
    lastScheduledStepTime = nextStepTime;
    let time = nextStepTime;

    // Swing: delay odd steps
    if (state.swing > 0 && state.currentStep % 2 === 1) {
      time += (state.swing / 100) * stepInterval() * 0.67;
    }

    state.drums.forEach((drum, row) => {
      const rowStep = state.currentStep % rowStepCount(row);
      const eff = effectiveProb(row, rowStep);
      const h = drumHumanize(drum);
      const ghostProb = drum.ghostProb || 0;

      if (eff > 0 && Math.random() * 100 < eff) {
        const mod = humanize(h, 1.0);
        playDrum(drum, time + mod.timingOffset, mod.velocity, mod.toneOffset);
        triggerCellAnimation(row, rowStep);
        lastGhost[row] = false;
      } else if (drum.ghostEnabled && ghostProb > 0 && !lastGhost[row] && Math.random() * 100 < ghostProb) {
        const mod = humanize(h, ghostVelocity());
        playDrum(drum, time + mod.timingOffset, mod.velocity, mod.toneOffset);
        lastGhost[row] = true;
      } else {
        lastGhost[row] = false;
      }
    });

    totalStepsScheduled++;
    nextStepTime = playStartTime + totalStepsScheduled * stepInterval();
  }
  timerId = setTimeout(scheduler, 5);
}

// Visual playhead — runs on requestAnimationFrame, completely decoupled from audio
function updatePlayhead() {
  if (!state.playing) return;

  for (const ph of state.playheadEls) ph.remove();
  state.playheadEls = [];
  for (let row = 0; row < state.drums.length; row++) {
    const rowStep = state.currentStep % rowStepCount(row);
    if (state.cellEls[row] && state.cellEls[row][rowStep]) {
      const cell = state.cellEls[row][rowStep];
      const ph = document.createElement('div');
      ph.className = 'playhead';
      cell.appendChild(ph);
      state.playheadEls.push(ph);
    }
  }

  rafId = requestAnimationFrame(updatePlayhead);
}

// Quantize to nearest step using actual audio timing
function nearestStep() {
  if (state.currentStep < 0) return 0;
  const now = ctx.currentTime;
  const interval = stepInterval();
  // How far are we past the last scheduled step?
  const elapsed = now - lastScheduledStepTime;
  if (elapsed > interval * 0.5) {
    return (state.currentStep + 1) % state.barLength;
  }
  return state.currentStep;
}

// Debounce recording saves
let recDirtyTimer = null;
function deferRecSave() {
  clearTimeout(recDirtyTimer);
  recDirtyTimer = setTimeout(() => { if (state.onChange) state.onChange(); }, 500);
}

export function recordHit(row) {
  if (!state.recording || !state.playing) return;
  const globalStep = nearestStep();
  const step = globalStep % rowStepCount(row);
  // Toggle: if already on, turn off; otherwise turn on
  state.pattern[row][step] = state.pattern[row][step] !== 0 ? 0 : -1;
  if (state.cellEls[row] && state.cellEls[row][step]) {
    updateCellVisual(state.cellEls[row][step], row, step);
  }
  deferRecSave();
}

export function togglePlay() {
  const playBtn = document.getElementById('playBtn');
  if (state.playing) {
    state.playing = false;
    clearTimeout(timerId);
    cancelAnimationFrame(rafId);
    playBtn.innerHTML = '<svg width="16" height="16" viewBox="0 0 16 16"><polygon points="3,1 14,8 3,15" fill="currentColor"/></svg>';
    playBtn.classList.remove('active');
    for (const ph of state.playheadEls) ph.remove();
    state.playheadEls = [];
    state.currentStep = -1;
    if (window._stopWireAnim) window._stopWireAnim();
  } else {
    if (ctx.state === 'suspended') ctx.resume();
    state.playing = true;
    state.currentStep = -1;
    playStartTime = ctx.currentTime;
    nextStepTime = playStartTime;
    totalStepsScheduled = 0;
    lastGhost = {};
    playBtn.innerHTML = '<svg width="16" height="16" viewBox="0 0 16 16"><rect x="1" y="1" width="14" height="14" rx="2" fill="currentColor"/></svg>';
    playBtn.classList.add('active');
    if (window._startWireAnim) window._startWireAnim();
    scheduler();
    rafId = requestAnimationFrame(updatePlayhead);
  }
}
