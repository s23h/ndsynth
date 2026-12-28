import { STORAGE_KEY } from './constants.js';
import { DEFAULT_DRUMS, BUILTIN_PRESETS } from './drum-recipes.js';
import { state, EMBED } from './state.js';
import { setSaturation, setReverbLevel } from './effects.js';

const $ = id => document.getElementById(id);

export function getStateSnapshot() {
  return {
    drums: state.drums.map(d => ({
      name: d.name, key: d.key, color: d.color, prob: d.prob,
      ghostEnabled: d.ghostEnabled || false, chokeGroup: d.chokeGroup || null,
      humanize: d.humanize || 0, ghostProb: d.ghostProb || 0,
      layers: d.layers
    })),
    pattern: state.pattern,
    bpm: state.bpm,
    swing: state.swing,
    barLength: state.barLength,
    stepCounts: [...state.stepCounts],
    humanize: { ...state.humanize },
    effects: { ...state.effects }
  };
}

export function loadState(saved) {
  if (saved.drums && saved.drums.length) {
    state.drums.length = 0;
    saved.drums.forEach(d => {
      // Migrate: ensure per-drum humanize exists
      if (d.humanize === undefined) d.humanize = 0;
      if (d.ghostProb === undefined) d.ghostProb = 0;
      state.drums.push(d);
    });
  }
  // Restore bar length (infer from pattern if not saved)
  if (saved.barLength) {
    state.barLength = saved.barLength;
  } else if (saved.pattern && saved.pattern[0]) {
    state.barLength = saved.pattern[0].length;
  } else {
    state.barLength = 16;
  }

  state.pattern = saved.pattern || state.drums.map(() => Array(state.barLength).fill(0));
  while (state.pattern.length < state.drums.length) state.pattern.push(Array(state.barLength).fill(0));
  // Ensure all pattern rows are at least barLength
  state.pattern.forEach(row => { while (row.length < state.barLength) row.push(0); });

  // Restore per-row step counts
  if (saved.stepCounts && saved.stepCounts.length) {
    state.stepCounts = [...saved.stepCounts];
  } else {
    state.stepCounts = state.drums.map(() => state.barLength);
  }
  while (state.stepCounts.length < state.drums.length) state.stepCounts.push(state.barLength);
  // Bar length = max of all row step counts
  state.barLength = Math.max(...state.stepCounts, state.barLength);
  state.pattern.forEach(row => { while (row.length < state.barLength) row.push(0); });

  state.swing = saved.swing || 0;

  if (saved.bpm) {
    state.bpm = saved.bpm;
  }

  // Load humanize params (migrate old format)
  if (saved.humanize) {
    if (saved.humanize.amount !== undefined) {
      state.humanize.amount = saved.humanize.amount;
      state.humanize.ghostProb = saved.humanize.ghostProb || 0;
    } else if (saved.humanize.velocityJitter !== undefined) {
      // Old format: derive single amount from velocity jitter
      state.humanize.amount = saved.humanize.velocityJitter || 0;
      state.humanize.ghostProb = saved.humanize.ghostNoteProb || 0;
      // Apply old global values to all drums that have defaults
      state.drums.forEach(d => {
        if (d.humanize === 0) d.humanize = state.humanize.amount;
        if (d.ghostProb === 0) d.ghostProb = state.humanize.ghostProb;
      });
    }
  }

  if (saved.effects) {
    Object.assign(state.effects, saved.effects);
    setSaturation(state.effects.saturation);
    setReverbLevel(state.effects.reverb);
  }

  state.editingDrum = -1;
  // Close any open row popover
  const popover = document.querySelector('.row-popover');
  if (popover) popover.remove();
  if (state.rebuildUI) state.rebuildUI();
  if (window._syncKnobs) window._syncKnobs();
}

function markDirty() {
  state.dirty = true;
  const dot = $('saveDot');
  if (dot) dot.classList.add('dirty');
}

let cacheTimer = null;
export function cacheSession() {
  if (EMBED) return;
  clearTimeout(cacheTimer);
  cacheTimer = setTimeout(() => {
    const data = { ...getStateSnapshot(), _preset: state.currentPreset };
    localStorage.setItem(STORAGE_KEY + ':session', JSON.stringify(data));
    const dot = $('saveDot');
    if (dot) {
      dot.classList.add('cached');
      setTimeout(() => dot.classList.remove('cached'), 600);
    }
  }, 300);
}

export function onChange() {
  markDirty();
  cacheSession();
}

export function getPresets() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY + ':presets') || '{}'); }
  catch { return {}; }
}

export function savePresets(presets) {
  localStorage.setItem(STORAGE_KEY + ':presets', JSON.stringify(presets));
}

function nextUnnamedName() {
  const presets = getPresets();
  let n = 1;
  let name = 'Unnamed';
  while (presets[name]) { n++; name = `Unnamed ${n}`; }
  return name;
}

export function refreshPresetList(selectName) {
  const presets = getPresets();
  const drop = $('presetDrop');
  const current = $('presetCurrent');
  const chosen = selectName !== undefined ? selectName : state.currentPreset;

  drop.innerHTML = '';

  const addOpt = (value, label) => {
    const opt = document.createElement('div');
    opt.className = 'cs-opt' + (value === chosen ? ' active' : '');
    opt.textContent = label;
    opt.dataset.value = value;
    opt.addEventListener('click', e => {
      e.stopPropagation();
      selectPreset(value);
      $('presetSelect').classList.remove('open');
    });
    drop.appendChild(opt);
  };

  Object.keys(presets).sort().forEach(name => addOpt(name, name));

  // Separator + explore option
  const sep = document.createElement('div');
  sep.className = 'cs-sep';
  drop.appendChild(sep);

  const exploreOpt = document.createElement('div');
  exploreOpt.className = 'cs-opt cs-opt-explore';
  exploreOpt.textContent = 'Explore others\u2026';
  exploreOpt.addEventListener('click', e => {
    e.stopPropagation();
    $('presetSelect').classList.remove('open');
    $('exploreBtn').click();
  });
  drop.appendChild(exploreOpt);

  current.textContent = chosen || 'Unnamed';
}

function selectPreset(name) {
  if (!name) return;
  const presets = getPresets();
  if (presets[name]) {
    state.currentPreset = name;
    state.dirty = false;
    const dot = $('saveDot');
    if (dot) dot.classList.remove('dirty');
    loadState(presets[name]);
    refreshPresetList(name);
    cacheSession();
  }
}

export function saveToPreset(name) {
  const presets = getPresets();
  presets[name] = getStateSnapshot();
  savePresets(presets);
  state.currentPreset = name;
  state.dirty = false;
  const dot = $('saveDot');
  if (dot) dot.classList.remove('dirty');
  refreshPresetList(name);
  cacheSession();
  const bar = document.querySelector('.top-bar');
  if (bar) {
    bar.classList.add('save-flash');
    setTimeout(() => bar.classList.remove('save-flash'), 800);
  }
}

// One-time migration: remove previously-seeded builtin names from user presets
function migrateRemoveBuiltins() {
  const migrated = localStorage.getItem(STORAGE_KEY + ':builtins-removed');
  if (migrated) return;
  const existing = getPresets();
  let changed = false;
  for (const name in BUILTIN_PRESETS) {
    if (name in existing) {
      delete existing[name];
      changed = true;
    }
  }
  if (changed) savePresets(existing);
  localStorage.setItem(STORAGE_KEY + ':builtins-removed', '1');
}

export function initPresetControls() {
  migrateRemoveBuiltins();

  // Custom dropdown toggle
  const csEl = $('presetSelect');
  csEl.addEventListener('click', e => {
    e.stopPropagation();
    csEl.classList.toggle('open');
  });
  document.addEventListener('mousedown', e => {
    if (!csEl.contains(e.target)) csEl.classList.remove('open');
  });

  function inlineRename(prefill) {
    const oldName = state.currentPreset;
    const el = $('presetCurrent');
    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'preset-inline-edit';
    input.value = prefill || '';
    input.placeholder = 'preset name';
    el.textContent = '';
    el.appendChild(input);
    input.focus();
    input.select();
    const commit = () => {
      const name = input.value.trim();
      input.removeEventListener('blur', commit);
      input.removeEventListener('keydown', onKey);
      if (name) {
        // If renaming to a different name, delete the old entry
        if (oldName && name !== oldName) {
          const presets = getPresets();
          delete presets[oldName];
          savePresets(presets);
        }
        saveToPreset(name);
      } else {
        el.textContent = state.currentPreset || 'Unnamed';
      }
    };
    const onKey = (e) => {
      if (e.key === 'Enter') { e.preventDefault(); input.blur(); }
      if (e.key === 'Escape') { input.value = ''; input.blur(); }
    };
    input.addEventListener('blur', commit);
    input.addEventListener('keydown', onKey);
  }

  $('saveBtn').addEventListener('click', () => {
    if (state.currentPreset) {
      saveToPreset(state.currentPreset);
    } else {
      inlineRename('');
    }
  });

  // New track: reset to defaults and auto-save
  $('newTrackBtn').addEventListener('click', () => {
    const defaults = DEFAULT_DRUMS.map(d => JSON.parse(JSON.stringify(d)));
    loadState({
      drums: defaults,
      pattern: defaults.map(() => Array(16).fill(0)),
      bpm: 95,
      swing: 0,
      barLength: 16,
      stepCounts: defaults.map(() => 16),
      humanize: { amount: 0, ghostProb: 0 },
      effects: { saturation: 1.5, reverb: 0.15 }
    });
    const name = nextUnnamedName();
    saveToPreset(name);
    if (window._syncKnobs) window._syncKnobs();
  });

  // More menu
  const moreMenu = $('presetMoreMenu');

  $('moreBtn').addEventListener('click', e => {
    e.stopPropagation();
    moreMenu.classList.toggle('open');
  });

  document.addEventListener('mousedown', e => {
    if (!moreMenu.contains(e.target) && e.target !== $('moreBtn')) {
      moreMenu.classList.remove('open');
    }
  });

  $('renamePresetBtn').addEventListener('click', () => {
    moreMenu.classList.remove('open');
    if (!state.currentPreset) return;
    inlineRename(state.currentPreset);
  });

  $('deletePresetBtn').addEventListener('click', () => {
    moreMenu.classList.remove('open');
    if (!state.currentPreset) return;
    const presets = getPresets();
    delete presets[state.currentPreset];
    savePresets(presets);
    // Switch to another existing track, or create a new one
    const remaining = Object.keys(presets).sort();
    if (remaining.length) {
      selectPreset(remaining[0]);
    } else {
      // No tracks left — create a fresh one
      $('newTrackBtn').click();
    }
  });

}
