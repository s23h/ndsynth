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

export function rebuildGrid() {
  const gridEl = $('grid');
  gridEl.innerHTML = '';
  state.cellEls = [];

  const keyMap = {};
  state.drums.forEach((drum, i) => {
    if (drum.key === '?') drum.key = nextAvailableKey();
    if (drum.key) keyMap[drum.key] = i;
  });
  window._keyMap = keyMap;

  state.drums.forEach((drum, row) => {
    if (!drum.prob && drum.prob !== 0) drum.prob = 100;

    const label = document.createElement('div');
    label.className = 'row-label' + (state.editingDrum === row ? ' editing' : '');
    const keyHint = drum.key ? `<span class="key">${drum.key.toUpperCase()}</span>` : '';
    label.innerHTML = `
      <span class="name" onclick="openEditor(${row})">${drum.name}</span>${keyHint}
      <span class="row-prob">
        <input type="range" min="0" max="100" step="5" value="${drum.prob}"
          style="--color:${drum.color}"
          oninput="setRowProb(${row}, +this.value); this.nextElementSibling.textContent = this.value + '%'">
        <span>${drum.prob}%</span>
      </span>`;
    gridEl.appendChild(label);

    state.cellEls[row] = [];
    for (let step = 0; step < STEPS; step++) {
      const cell = document.createElement('div');
      cell.className = 'cell' + (Math.floor(step / 4) % 2 ? ' odd-group' : '');
      cell.style.setProperty('--color', drum.color);

      // Migrate old formats
      if (state.pattern[row]) {
        if (state.pattern[row][step] === true) state.pattern[row][step] = -1;
        if (state.pattern[row][step] === false) state.pattern[row][step] = 0;
        if (state.pattern[row][step] === 100) state.pattern[row][step] = -1;
      }

      updateCellVisual(cell, row, step);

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

      gridEl.appendChild(cell);
      state.cellEls[row][step] = cell;
    }
  });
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
