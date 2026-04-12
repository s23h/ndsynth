import { KEY_POOL } from './constants.js';
import { state } from './state.js';
import { effectiveProb, rowStepCount } from './sequencer.js';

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
    const steps = rowStepCount(r);
    for (let s = 0; s < steps; s++) {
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

  // Ensure stepCounts array matches drums
  while (state.stepCounts.length < state.drums.length) state.stepCounts.push(state.barLength);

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
  // Flag for horizontal scroll when wide
  gridEl.classList.toggle('wide-bar', state.barLength > 16);

  // Compute uniform cell size for grid view based on available width
  if (isGrid) {
    const maxSteps = Math.max(state.barLength, ...state.stepCounts);
    // ~860px max grid width minus ~140px label minus ~60px poly ctrl, with 2px gaps
    const avail = Math.min(860, window.innerWidth - 40) - 200;
    const cellSize = Math.max(10, Math.min(36, Math.floor((avail - maxSteps * 2) / maxSteps)));
    gridEl.style.setProperty('--cell-size', cellSize + 'px');
  }

  // Beat ruler — shows beat numbers above the grid
  if (state.barLength > 0) {
    const rulerRow = document.createElement('div');
    rulerRow.className = 'seq-row seq-ruler';
    // Spacer for label column
    const spacer = document.createElement('div');
    spacer.className = 'seq-label';
    rulerRow.appendChild(spacer);
    const rulerSteps = document.createElement('div');
    rulerSteps.className = isGrid ? 'seq-cells ruler-cells' : 'seq-nodes ruler-nodes';
    rulerSteps.style.setProperty('--step-count', state.barLength);
    for (let s = 0; s < state.barLength; s++) {
      const m = document.createElement('div');
      m.className = 'beat-marker';
      if (s % 4 === 0) {
        m.classList.add('downbeat');
        m.textContent = (s / 4 + 1);
      } else {
        m.textContent = '\u00B7'; // middle dot
      }
      rulerSteps.appendChild(m);
    }
    rulerRow.appendChild(rulerSteps);
    // Spacer for poly ctrl column
    const polySpacer = document.createElement('div');
    polySpacer.className = 'poly-ctrl';
    polySpacer.style.visibility = 'hidden';
    polySpacer.innerHTML = '<span class="poly-val"></span>';
    rulerRow.appendChild(polySpacer);
    gridEl.appendChild(rulerRow);
  }

  state.drums.forEach((drum, row) => {
    const steps = rowStepCount(row);

    // Row container — same for both views
    const rowEl = document.createElement('div');
    rowEl.className = 'seq-row';

    // Label (identical in both views)
    const label = document.createElement('div');
    label.className = 'seq-label';
    const keyHint = drum.key ? `<span class="key">${drum.key.toUpperCase()}</span>` : '';
    label.innerHTML = `<span class="name" onclick="toggleRowPopover(${row})">${drum.name}</span>${keyHint}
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
    stepsContainer.style.setProperty('--step-count', steps);

    state.cellEls[row] = [];
    for (let step = 0; step < steps; step++) {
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

    // Polymetric per-row step count control
    const polyCtrl = document.createElement('div');
    polyCtrl.className = 'poly-ctrl';
    polyCtrl.innerHTML = `<button class="poly-btn" onclick="changeRowSteps(${row},-1)">-</button>` +
      `<input type="number" class="poly-val-input" value="${steps}" min="1" max="128"
        onchange="setRowStepsDirect(${row}, +this.value)"
        onkeydown="if(event.key==='Enter')this.blur()">` +
      `<button class="poly-btn" onclick="changeRowSteps(${row},1)">+</button>`;
    rowEl.appendChild(polyCtrl);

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
    const steps = rowStepCount(row);
    for (let s = 0; s < steps; s++) {
      if (state.pattern[row][s] !== 0) updateCellVisual(state.cellEls[row][s], row, s);
    }
  }
};

window.setRowStepsDirect = function(row, val) {
  val = Math.max(1, Math.min(128, Math.round(val)));
  if (val === rowStepCount(row)) return;
  state.stepCounts[row] = val;
  while (state.pattern[row].length < val) state.pattern[row].push(0);
  if (state.rebuildUI) state.rebuildUI();
};

const ROW_STEPS = [3, 4, 5, 6, 7, 8, 10, 12, 14, 16, 24, 32, 48, 64];

window.changeRowSteps = function(row, delta) {
  const current = rowStepCount(row);
  // Find nearest position in the list
  let idx = ROW_STEPS.findIndex(v => v >= current);
  if (idx === -1) idx = ROW_STEPS.length - 1;
  else if (ROW_STEPS[idx] !== current && delta < 0) idx = idx; // already at next higher
  const next = Math.max(0, Math.min(ROW_STEPS.length - 1, idx + delta));
  const val = Math.min(ROW_STEPS[next], state.barLength);
  if (val === current) return;
  state.stepCounts[row] = val;
  while (state.pattern[row].length < val) state.pattern[row].push(0);
  if (state.rebuildUI) state.rebuildUI();
};
