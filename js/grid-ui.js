import { STEPS, KEY_POOL } from './constants.js';
import { state } from './state.js';
import { effectiveProb } from './sequencer.js';

const $ = id => document.getElementById(id);

export function nextAvailableKey() {
  const used = new Set(state.drums.map(d => d.key));
  return KEY_POOL.find(k => !used.has(k)) || null;
}

export function updateCellVisual(cell, row, step) {
  const v = state.pattern[row][step];
  const eff = effectiveProb(row, step);
  if (v !== 0) {
    cell.classList.add('on');
    cell.style.setProperty('--prob', 0.3 + (eff / 100) * 0.7);
    let label = cell.querySelector('.prob-label');
    if (v > 0 && v < 100) {
      if (!label) {
        label = document.createElement('span');
        label.className = 'prob-label';
        cell.appendChild(label);
      }
      label.textContent = v + '%';
    } else if (label) {
      label.remove();
    }
  } else {
    cell.classList.remove('on');
    cell.style.removeProperty('--prob');
    const label = cell.querySelector('.prob-label');
    if (label) label.remove();
  }
}

export function updateCombos() {
  let probabilistic = 0, totalActive = 0;
  for (let r = 0; r < state.drums.length; r++) {
    for (let s = 0; s < STEPS; s++) {
      const eff = effectiveProb(r, s);
      if (eff > 0) {
        totalActive++;
        if (eff < 100) probabilistic++;
      }
    }
  }
  const el = $('combos');
  if (probabilistic === 0) {
    el.innerHTML = totalActive > 0 ? '<strong>1</strong> possible pattern (fully deterministic)' : '';
  } else {
    el.innerHTML = `<strong>${Math.pow(2, probabilistic).toLocaleString()}</strong> possible patterns from <strong>${probabilistic}</strong> probabilistic cells`;
  }
}

function cellEvents(cell, row, step) {
  cell.addEventListener('mousedown', e => {
    if (e.button !== 0) return;
    state.pattern[row][step] = state.pattern[row][step] !== 0 ? 0 : -1;
    updateCellVisual(cell, row, step);
  });
  cell.addEventListener('contextmenu', e => {
    e.preventDefault();
    if (!state.pattern[row][step]) return;
    const overrides = [-1, 25, 50, 75];
    const idx = overrides.indexOf(state.pattern[row][step]);
    state.pattern[row][step] = overrides[(idx + 1) % 4];
    updateCellVisual(cell, row, step);
  });
}

function migrateStep(row, step) {
  if (!state.pattern[row]) return;
  if (state.pattern[row][step] === true) state.pattern[row][step] = -1;
  if (state.pattern[row][step] === false) state.pattern[row][step] = 0;
  if (state.pattern[row][step] === 100) state.pattern[row][step] = -1;
}

export function rebuildGrid() {
  const gridEl = $('grid');
  gridEl.innerHTML = '';
  state.cellEls = [];

  const keyMap = {};
  state.drums.forEach((drum, i) => {
    if (drum.key === '?') drum.key = nextAvailableKey();
    if (drum.key) keyMap[drum.key] = i;
    if (!drum.prob && drum.prob !== 0) drum.prob = 100;
  });
  window._keyMap = keyMap;

  const isGrid = state.viewMode === 'grid';
  gridEl.classList.toggle('view-grid', isGrid);
  gridEl.classList.toggle('view-tracks', !isGrid);

  state.drums.forEach((drum, row) => {
    // Row container — same for both views
    const rowEl = document.createElement('div');
    rowEl.className = 'seq-row';

    // Label (identical in both views)
    const label = document.createElement('div');
    label.className = 'seq-label' + (state.editingDrum === row ? ' editing' : '');
    const keyHint = drum.key ? `<span class="key">${drum.key.toUpperCase()}</span>` : '';
    label.innerHTML = `<span class="name" onclick="openEditor(${row})">${drum.name}</span>${keyHint}
      <span class="row-prob">
        <input type="range" min="0" max="100" step="5" value="${drum.prob}"
          style="--color:${drum.color}"
          oninput="setRowProb(${row}, +this.value); this.nextElementSibling.textContent = this.value + '%'">
        <span>${drum.prob}%</span>
      </span>`;
    rowEl.appendChild(label);

    // Steps area — differs by view
    const stepsContainer = document.createElement('div');
    stepsContainer.className = isGrid ? 'seq-cells' : 'seq-nodes';
    stepsContainer.style.setProperty('--color', drum.color);

    state.cellEls[row] = [];
    for (let step = 0; step < STEPS; step++) {
      const el = document.createElement('div');
      el.className = isGrid
        ? 'cell' + (Math.floor(step / 4) % 2 ? ' odd-group' : '')
        : 'node';
      el.style.setProperty('--color', drum.color);
      migrateStep(row, step);
      updateCellVisual(el, row, step);
      cellEvents(el, row, step);
      stepsContainer.appendChild(el);
      state.cellEls[row][step] = el;
    }

    rowEl.appendChild(stepsContainer);
    gridEl.appendChild(rowEl);
  });
}

export function toggleView() {
  state.viewMode = state.viewMode === 'grid' ? 'tracks' : 'grid';
  localStorage.setItem('ndsynth-view', state.viewMode);
  const btn = $('viewToggle');
  if (btn) btn.classList.toggle('active', state.viewMode === 'grid');
  if (state.rebuildUI) state.rebuildUI();
}

// Expose to window for inline onclick handlers
window.setRowProb = function(row, val) {
  state.drums[row].prob = val;
  if (state.cellEls[row]) {
    for (let s = 0; s < STEPS; s++) {
      if (state.pattern[row][s] !== 0) updateCellVisual(state.cellEls[row][s], row, s);
    }
  }
};
