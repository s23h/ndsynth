import { COLORS, KEY_POOL } from './constants.js';
import { state } from './state.js';
import { nextAvailableKey } from './grid-ui.js';
import { SOUND_LIBRARY } from './sound-library.js';
import { ctx } from './audio-context.js';
import { playDrum } from './synth-engine.js';

const $ = id => document.getElementById(id);

// ── Sound Picker (add-instrument popover) ───────────────

export function openSoundPicker() {
  state.pickerOpen = !state.pickerOpen;
  const popover = $('soundPopover');
  if (!state.pickerOpen) {
    popover.classList.remove('open');
    return;
  }
  renderPicker();
  popover.classList.add('open');

  // Position fixed relative to the add button
  const btn = $('addDrumBtn');
  const rect = btn.getBoundingClientRect();
  const popW = 200;
  let left = rect.right - popW;
  if (left < 8) left = 8;
  if (left + popW > window.innerWidth - 8) left = window.innerWidth - popW - 8;
  popover.style.left = left + 'px';
  popover.style.bottom = (window.innerHeight - rect.top + 8) + 'px';
  popover.style.top = 'auto';
}

function closePicker() {
  state.pickerOpen = false;
  $('soundPopover').classList.remove('open');
  if (state.rebuildUI) state.rebuildUI();
}

function renderPicker() {
  const popover = $('soundPopover');
  const categories = [];
  const catMap = {};
  for (const sound of SOUND_LIBRARY) {
    if (!catMap[sound.category]) {
      catMap[sound.category] = [];
      categories.push(sound.category);
    }
    catMap[sound.category].push(sound);
  }

  let html = '';
  categories.forEach(cat => {
    html += `<div class="picker-category">${cat}</div>`;
    catMap[cat].forEach(sound => {
      const globalIdx = SOUND_LIBRARY.indexOf(sound);
      html += `<div class="picker-sound" onclick="addSoundFromLibrary(${globalIdx})">
        <span class="picker-sound-name">${sound.name}</span>
        <button class="picker-preview" onclick="event.stopPropagation(); previewSound(${globalIdx})"><svg width="10" height="10" viewBox="0 0 16 16"><polygon points="3,1 14,8 3,15" fill="currentColor"/></svg></button>
      </div>`;
    });
  });

  popover.innerHTML = html;
}

window.closeSoundPicker = closePicker;

window.previewSound = function(idx) {
  if (ctx.state === 'suspended') ctx.resume();
  const sound = SOUND_LIBRARY[idx];
  playDrum(sound, ctx.currentTime);
};

window.addSoundFromLibrary = function(idx) {
  const template = SOUND_LIBRARY[idx];
  const drum = JSON.parse(JSON.stringify(template));
  delete drum.category;
  drum.key = nextAvailableKey();
  drum.color = COLORS[state.drums.length % COLORS.length];
  state.drums.push(drum);
  state.pattern.push(Array(state.barLength).fill(0));
  state.stepCounts.push(state.barLength);
  closePicker();
};

// ── Row popover (per-instrument controls) ───────────────

window.toggleRowPopover = function(row) {
  // Close any existing popover
  const existing = document.querySelector('.row-popover');
  if (existing) {
    const wasRow = state.editingDrum;
    existing.remove();
    state.editingDrum = -1;
    if (wasRow === row) return; // toggle off
  }

  state.editingDrum = row;
  const drum = state.drums[row];
  if (!drum) return;

  // Ensure defaults
  if (drum.humanize === undefined) drum.humanize = 0;
  if (drum.ghostProb === undefined) drum.ghostProb = 0;

  // Find the name element to anchor below
  const labels = document.querySelectorAll('.seq-label');
  const labelEl = labels[row + 1]; // +1 because first seq-label is the ruler spacer
  if (!labelEl) return;

  const rect = labelEl.getBoundingClientRect();

  const popover = document.createElement('div');
  popover.className = 'row-popover';
  popover.addEventListener('click', e => e.stopPropagation());

  renderPopoverControls(popover, row);

  // Append to body with fixed positioning
  popover.style.position = 'fixed';
  popover.style.left = rect.left + 'px';
  popover.style.top = (rect.bottom + 4) + 'px';
  document.body.appendChild(popover);
};

function renderPopoverControls(popover, row) {
  const drum = state.drums[row];

  let html = `<div class="row-popover-header">
    <span class="row-popover-name" style="color:${drum.color}" onclick="popoverRenameDrum(${row})">${drum.name}</span>
  </div>`;

  html += `<div class="param">
    <span class="param-name">Volume</span>
    <input type="range" min="0" max="100" step="5" value="${drum.prob}"
      oninput="popoverSetProp(${row},'prob',+this.value); this.nextElementSibling.textContent=this.value+'%'">
    <span class="param-val">${drum.prob}%</span>
  </div>`;

  html += `<div class="param">
    <span class="param-name">Human</span>
    <input type="range" min="0" max="100" step="1" value="${drum.humanize}"
      oninput="popoverSetProp(${row},'humanize',+this.value); this.nextElementSibling.textContent=this.value+'%'">
    <span class="param-val">${drum.humanize}%</span>
  </div>`;

  html += `<div class="param">
    <span class="param-name">Ghost</span>
    <input type="range" min="0" max="50" step="1" value="${drum.ghostProb}"
      oninput="popoverSetProp(${row},'ghostProb',+this.value); this.nextElementSibling.textContent=this.value+'%'">
    <span class="param-val">${drum.ghostProb}%</span>
  </div>`;

  html += `<div class="row-popover-actions">
    <button class="row-popover-swap" onclick="event.stopPropagation(); popoverShowSwap(${row})">Swap</button>`;
  if (state.drums.length > 1) {
    html += `<button class="row-popover-delete" onclick="popoverDeleteDrum(${row})">
      <svg width="12" height="12" viewBox="0 0 14 14" fill="none"><path d="M2.5 4H11.5L10.8 12.5C10.76 12.78 10.53 13 10.25 13H3.75C3.47 13 3.24 12.78 3.2 12.5L2.5 4Z" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/><line x1="1" y1="4" x2="13" y2="4" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/><path d="M5 4V2.5C5 1.95 5.45 1.5 6 1.5H8C8.55 1.5 9 1.95 9 2.5V4" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/></svg>
    </button>`;
  }
  html += `</div>`;

  popover.innerHTML = html;
}

function renderPopoverSwapList(popover, row) {
  const drum = state.drums[row];

  const categories = [];
  const catMap = {};
  for (const sound of SOUND_LIBRARY) {
    if (!catMap[sound.category]) {
      catMap[sound.category] = [];
      categories.push(sound.category);
    }
    catMap[sound.category].push(sound);
  }

  let html = `<div class="row-popover-header">
    <span class="row-popover-name" style="color:${drum.color}">${drum.name}</span>
    <button class="row-popover-swap active" onclick="event.stopPropagation(); popoverShowControls(${row})"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5a5.5 5.5 0 0 1-5.5 5.5H11"/></svg></button>
  </div>`;

  html += '<div class="row-popover-sounds">';
  categories.forEach(cat => {
    html += `<div class="picker-category">${cat}</div>`;
    catMap[cat].forEach(sound => {
      const idx = SOUND_LIBRARY.indexOf(sound);
      const isCurrent = drum.name === sound.name;
      html += `<div class="picker-sound${isCurrent ? ' current' : ''}" onclick="popoverSwapSound(${row},${idx})">
        <span class="picker-sound-name">${sound.name}</span>
        <button class="picker-preview" onclick="event.stopPropagation(); previewSound(${idx})"><svg width="10" height="10" viewBox="0 0 16 16"><polygon points="3,1 14,8 3,15" fill="currentColor"/></svg></button>
      </div>`;
    });
  });
  html += '</div>';

  popover.innerHTML = html;
}

window.popoverSetProp = function(row, key, value) {
  state.drums[row][key] = value;
  if (state.onChange) state.onChange();
};

window.popoverDeleteDrum = function(row) {
  state.drums.splice(row, 1);
  state.pattern.splice(row, 1);
  state.stepCounts.splice(row, 1);
  state.editingDrum = -1;
  const popover = document.querySelector('.row-popover');
  if (popover) popover.remove();
  if (state.rebuildUI) state.rebuildUI();
};

window.popoverShowSwap = function(row) {
  const popover = document.querySelector('.row-popover');
  if (popover) renderPopoverSwapList(popover, row);
};

window.popoverShowControls = function(row) {
  const popover = document.querySelector('.row-popover');
  if (popover) renderPopoverControls(popover, row);
};

window.popoverSwapSound = function(row, idx) {
  const template = SOUND_LIBRARY[idx];
  const old = state.drums[row];
  state.drums[row] = {
    ...old,
    name: template.name,
    layers: JSON.parse(JSON.stringify(template.layers))
  };
  // Re-render the popover controls view with updated name
  const popover = document.querySelector('.row-popover');
  if (popover) renderPopoverControls(popover, row);
  if (state.rebuildUI) state.rebuildUI();
};

window.popoverRenameDrum = function(row) {
  const nameEl = document.querySelector('.row-popover-name');
  if (!nameEl) return;
  const drum = state.drums[row];
  const input = document.createElement('input');
  input.type = 'text';
  input.className = 'row-popover-rename';
  input.value = drum.name;
  input.style.color = drum.color;
  nameEl.textContent = '';
  nameEl.appendChild(input);
  input.focus();
  input.select();
  const commit = () => {
    const name = input.value.trim();
    input.removeEventListener('blur', commit);
    input.removeEventListener('keydown', onKey);
    if (name) drum.name = name;
    nameEl.textContent = drum.name;
    if (state.rebuildUI) state.rebuildUI();
  };
  const onKey = (e) => {
    if (e.key === 'Enter') { e.preventDefault(); input.blur(); }
    if (e.key === 'Escape') { input.value = drum.name; input.blur(); }
  };
  input.addEventListener('blur', commit);
  input.addEventListener('keydown', onKey);
};

// Legacy — keep removeDrum for any remaining references
window.removeDrum = window.popoverDeleteDrum;
