// Standalone sequencer UI adapter around the headless engine
import { state, engine } from './state.js';
import { updateCellVisual } from './grid-ui.js';

let rafId = null;

export function effectiveProb(row, step) {
  return engine.effectiveProb(row, step);
}

export function rowStepCount(row) {
  return engine.rowStepCount(row);
}

function triggerCellAnimation(row, step) {
  if (!state.cellEls[row] || !state.cellEls[row][step]) return;
  const cell = state.cellEls[row][step];
  cell.classList.remove('triggered');
  void cell.offsetWidth;
  cell.classList.add('triggered');
}

// Visual playhead — runs on requestAnimationFrame, completely decoupled from audio
function updatePlayhead() {
  if (!state.playing) return;

  for (const ph of state.playheadEls) ph.remove();
  state.playheadEls = [];
  if (state.currentStep >= 0) {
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
  }

  rafId = requestAnimationFrame(updatePlayhead);
}

engine.on('trigger', (ev) => {
  if (ev.source === 'seq' && !ev.ghost && ev.row >= 0 && ev.step >= 0) {
    triggerCellAnimation(ev.row, ev.step);
  }
});

engine.on('transport', ({ playing }) => {
  const playBtn = document.getElementById('playBtn');
  if (playing) {
    if (playBtn) {
      playBtn.innerHTML = '<svg width="16" height="16" viewBox="0 0 16 16"><rect x="1" y="1" width="14" height="14" rx="2" fill="currentColor"/></svg>';
      playBtn.classList.add('active');
    }
    if (window._startWireAnim) window._startWireAnim();
    if (rafId !== null) cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(updatePlayhead);
  } else {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    if (playBtn) {
      playBtn.innerHTML = '<svg width="16" height="16" viewBox="0 0 16 16"><polygon points="3,1 14,8 3,15" fill="currentColor"/></svg>';
      playBtn.classList.remove('active');
    }
    for (const ph of state.playheadEls) ph.remove();
    state.playheadEls = [];
    if (window._stopWireAnim) window._stopWireAnim();
  }
});

// Debounce recording saves
let recDirtyTimer = null;
function deferRecSave() {
  clearTimeout(recDirtyTimer);
  recDirtyTimer = setTimeout(() => { if (state.onChange) state.onChange(); }, 500);
}

export function recordHit(row) {
  const hit = engine.recordHit(row);
  if (!hit) return;
  if (state.cellEls[hit.row] && state.cellEls[hit.row][hit.step]) {
    updateCellVisual(state.cellEls[hit.row][hit.step], hit.row, hit.step);
  }
  deferRecSave();
}

export function togglePlay() {
  engine.togglePlay();
}
