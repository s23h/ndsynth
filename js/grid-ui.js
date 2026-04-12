import { KEY_POOL } from './constants.js';
import { state } from './state.js';
import { effectiveProb, rowStepCount } from './sequencer.js';

const $ = id => document.getElementById(id);

// ── Wire wave animation ─────────────────────────────
let wireAnimId = null;
const wireRows = []; // { svg, path, container, row }

// Shared wave function — same math for wire path and node positions
function waveY(x, w, time, row) {
  // Clean propagating wave: travels left-to-right, one full cycle across the row
  const phase = (x / w) * Math.PI * 2 - time * 3;
  const amp = 4;
  return Math.sin(phase + row * 0.8) * amp;
}

function createWireSvg(container, color) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('class', 'wire-svg');
  svg.setAttribute('preserveAspectRatio', 'none');
  svg.style.setProperty('--color', color);
  const path = document.createElementNS(ns, 'path');
  svg.appendChild(path);
  container.appendChild(svg);
  return { svg, path };
}

function animateWires(time) {
  const t = time / 1000;
  const isPlaying = state.playing;

  for (let i = 0; i < wireRows.length; i++) {
    const { svg, path, container, row } = wireRows[i];
    const w = svg.clientWidth;
    const h = svg.clientHeight;
    if (w === 0 || h === 0) continue;
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    const mid = h / 2;

    if (!isPlaying) {
      // Flat line + reset nodes
      path.setAttribute('d', `M0,${mid} L${w},${mid}`);
      const nodes = container.querySelectorAll('.node');
      for (const n of nodes) n.style.transform = '';
      continue;
    }

    // Draw wire path using shared wave function
    const segments = 48;
    let d = `M0,${(mid + waveY(0, w, t, row)).toFixed(1)}`;
    for (let s = 1; s <= segments; s++) {
      const x = (s / segments) * w;
      const y = mid + waveY(x, w, t, row);
      d += ` L${x.toFixed(1)},${y.toFixed(1)}`;
    }
    path.setAttribute('d', d);

    // Move nodes to ride the wave
    const nodes = container.querySelectorAll('.node');
    const stepCount = nodes.length;
    if (stepCount === 0) continue;
    for (let s = 0; s < stepCount; s++) {
      // Node center x position within the container
      const nodeX = ((s + 0.5) / stepCount) * w;
      const offsetY = waveY(nodeX, w, t, row);
      nodes[s].style.transform = `translateY(${offsetY.toFixed(1)}px)`;
    }
  }

  wireAnimId = requestAnimationFrame(animateWires);
}

function startWireAnimation() {
  if (wireAnimId) return;
  wireAnimId = requestAnimationFrame(animateWires);
}

function stopWireAnimation() {
  if (wireAnimId) {
    cancelAnimationFrame(wireAnimId);
    wireAnimId = null;
  }
  // Reset everything to flat
  for (const { svg, path, container } of wireRows) {
    const w = svg.clientWidth;
    const h = svg.clientHeight;
    if (w > 0 && h > 0) {
      svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
      path.setAttribute('d', `M0,${h / 2} L${w},${h / 2}`);
    }
    const nodes = container.querySelectorAll('.node');
    for (const n of nodes) n.style.transform = '';
  }
}

window._startWireAnim = startWireAnimation;
window._stopWireAnim = stopWireAnimation;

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

// Drag-painting state (FL Studio style)
let painting = false;
let paintValue = 0; // -1 = painting on, 0 = painting off

document.addEventListener('pointerup', () => { painting = false; swipingProb = false; });

// Swipe-probability state (shared across cells)
let swipingProb = false;
let swipeStartY = 0;
let swipeLastProb = 0;
let swipeCell = null;
let swipeRow = -1;
let swipeStep = -1;

function cellEvents(cell, row, step) {
  let pendingToggle = false;

  cell.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    pendingToggle = true;
    swipingProb = false;
    swipeStartY = e.clientY;
    swipeCell = cell;
    swipeRow = row;
    swipeStep = step;
    cell.setPointerCapture(e.pointerId);
  });
  cell.addEventListener('pointermove', e => {
    const dy = swipeStartY - e.clientY; // positive = up
    const dx = e.clientX - cell.getBoundingClientRect().left - cell.offsetWidth / 2;

    // If cell is active and vertical movement dominates, enter swipe-probability mode
    if (pendingToggle && state.pattern[row][step] !== 0 && Math.abs(dy) > 8 && Math.abs(dy) > Math.abs(dx)) {
      pendingToggle = false;
      swipingProb = true;
      swipeLastProb = state.pattern[row][step];
    }

    if (swipingProb && swipeRow === row && swipeStep === step) {
      // Map vertical distance to probability: each ~20px = one step
      // Steps: 25, 50, 75, 100(-1)
      const steps = [25, 50, 75, -1];
      const baseIdx = steps.indexOf(swipeLastProb);
      const base = baseIdx >= 0 ? baseIdx : 3; // default to 100%
      const delta = Math.round(dy / 20);
      const newIdx = Math.max(0, Math.min(steps.length - 1, base + delta));
      const newVal = steps[newIdx];
      if (state.pattern[row][step] !== newVal) {
        state.pattern[row][step] = newVal;
        updateCellVisual(cell, row, step);
      }
      return;
    }

    // Horizontal drag — commit toggle and start painting
    if (pendingToggle && Math.abs(dx) > 4) {
      pendingToggle = false;
      paintValue = state.pattern[row][step] !== 0 ? 0 : -1;
      state.pattern[row][step] = paintValue;
      updateCellVisual(cell, row, step);
      painting = true;
    }
  });
  cell.addEventListener('pointerenter', () => {
    if (!painting) return;
    state.pattern[row][step] = paintValue;
    updateCellVisual(cell, row, step);
  });
  cell.addEventListener('pointerup', () => {
    if (swipingProb) {
      swipingProb = false;
      if (state.onChange) state.onChange();
      return;
    }
    // Normal tap — commit the toggle
    if (pendingToggle) {
      pendingToggle = false;
      paintValue = state.pattern[row][step] !== 0 ? 0 : -1;
      state.pattern[row][step] = paintValue;
      updateCellVisual(cell, row, step);
    }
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
  wireRows.length = 0;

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

    // Wave wires — uncomment to enable animated sine wires during playback
    // if (!isGrid) {
    //   const wire = createWireSvg(stepsContainer, drum.color);
    //   wireRows.push({ ...wire, container: stepsContainer, row });
    // }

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

  // Restart wire animation if playing
  if (wireAnimId) { cancelAnimationFrame(wireAnimId); wireAnimId = null; }
  if (!isGrid && state.playing) startWireAnimation();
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

// Auto-expand bar length to fit the longest row
function syncBarToMax() {
  const maxSteps = Math.max(...state.stepCounts, 1);
  if (maxSteps !== state.barLength) {
    state.barLength = maxSteps;
    // Ensure all pattern rows have enough slots
    state.pattern.forEach(row => { while (row.length < maxSteps) row.push(0); });
    if (state.onBarChange) state.onBarChange();
  }
}

window.setRowStepsDirect = function(row, val) {
  val = Math.max(1, Math.min(128, Math.round(val)));
  if (val === rowStepCount(row)) return;
  state.stepCounts[row] = val;
  while (state.pattern[row].length < val) state.pattern[row].push(0);
  syncBarToMax();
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
  const val = ROW_STEPS[next];
  if (val === current) return;
  state.stepCounts[row] = val;
  while (state.pattern[row].length < val) state.pattern[row].push(0);
  syncBarToMax();
  if (state.rebuildUI) state.rebuildUI();
};
