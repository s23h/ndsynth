import { STEPS, STORAGE_KEY } from './constants.js';
import { BUILTIN_PRESETS } from './drum-recipes.js';
import { state } from './state.js';
import { setSaturation, setReverbLevel } from './effects.js';

const $ = id => document.getElementById(id);

export function getStateSnapshot() {
  return {
    drums: state.drums.map(d => ({
      name: d.name, key: d.key, color: d.color, prob: d.prob,
      ghostEnabled: d.ghostEnabled || false, chokeGroup: d.chokeGroup || null,
      layers: d.layers
    })),
    pattern: state.pattern,
    bpm: state.bpm,
    humanize: { ...state.humanize },
    effects: { ...state.effects }
  };
}

export function loadState(saved) {
  if (saved.drums && saved.drums.length) {
    state.drums.length = 0;
    saved.drums.forEach(d => state.drums.push(d));
  }
  state.pattern = saved.pattern || state.drums.map(() => Array(STEPS).fill(0));
  while (state.pattern.length < state.drums.length) state.pattern.push(Array(STEPS).fill(0));

  if (saved.bpm) {
    state.bpm = saved.bpm;
    const slider = $('bpmSlider');
    const val = $('bpmVal');
    if (slider) slider.value = state.bpm;
    if (val) val.textContent = state.bpm;
  }

  // Load humanize params (backward compat: old presets won't have these)
  if (saved.humanize) {
    Object.assign(state.humanize, saved.humanize);
  }
  if (saved.effects) {
    Object.assign(state.effects, saved.effects);
    setSaturation(state.effects.saturation);
    setReverbLevel(state.effects.reverb);
  }

  state.editingDrum = -1;
  $('editor').classList.remove('open');
  $('app').classList.remove('editor-open');
  if (state.rebuildUI) state.rebuildUI();
}

function markDirty() {
  state.dirty = true;
  const dot = $('saveDot');
  if (dot) dot.classList.add('dirty');
}

let cacheTimer = null;
export function cacheSession() {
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

export function refreshPresetList(selectName) {
  const presets = getPresets();
  const sel = $('presetSelect');
  sel.innerHTML = '<option value="">-- unsaved --</option>';
  Object.keys(presets).sort().forEach(name => {
    const opt = document.createElement('option');
    opt.value = opt.textContent = name;
    sel.appendChild(opt);
  });
  sel.value = selectName !== undefined ? selectName : state.currentPreset;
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
}

export function seedBuiltins() {
  const existing = getPresets();
  let seeded = false;
  for (const name in BUILTIN_PRESETS) {
    if (!(name in existing)) {
      existing[name] = BUILTIN_PRESETS[name];
      seeded = true;
    }
  }
  if (seeded) savePresets(existing);
}

export function initPresetControls() {
  $('saveBtn').addEventListener('click', () => {
    if (state.currentPreset) {
      saveToPreset(state.currentPreset);
    } else {
      const name = prompt('Preset name:');
      if (!name || !name.trim()) return;
      saveToPreset(name.trim());
    }
  });

  $('saveAsBtn').addEventListener('click', () => {
    const name = prompt('Preset name:');
    if (!name || !name.trim()) return;
    saveToPreset(name.trim());
  });

  $('deletePresetBtn').addEventListener('click', () => {
    const name = $('presetSelect').value;
    if (!name) return;
    const presets = getPresets();
    delete presets[name];
    savePresets(presets);
    state.currentPreset = '';
    state.dirty = false;
    const dot = $('saveDot');
    if (dot) dot.classList.remove('dirty');
    refreshPresetList('');
    cacheSession();
  });

  $('presetSelect').addEventListener('change', () => {
    const name = $('presetSelect').value;
    if (!name) {
      state.currentPreset = '';
      state.dirty = false;
      const dot = $('saveDot');
      if (dot) dot.classList.remove('dirty');
      return;
    }
    const presets = getPresets();
    if (presets[name]) {
      state.currentPreset = name;
      state.dirty = false;
      const dot = $('saveDot');
      if (dot) dot.classList.remove('dirty');
      loadState(presets[name]);
      cacheSession();
    }
  });
}
