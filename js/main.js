import { STEPS, STORAGE_KEY } from './constants.js';
import { ctx } from './audio-context.js';
import { DEFAULT_DRUMS, BUILTIN_PRESETS } from './drum-recipes.js';
import { initEffects, setSaturation, setReverbLevel, getSaturation, getReverbLevel } from './effects.js';
import { state } from './state.js';
import { togglePlay, effectiveProb } from './sequencer.js';
import { rebuildGrid, updateCellVisual, updateCombos } from './grid-ui.js';
import { openEditor, renderEditor, addDrum } from './editor-ui.js';
import { rebuildPads, triggerPad } from './pads-ui.js';
import { togglePiano, handlePianoKeyDown, handlePianoKeyUp } from './piano.js';
import {
  getStateSnapshot, loadState, onChange, cacheSession,
  seedBuiltins, refreshPresetList, initPresetControls
} from './presets.js';

const $ = id => document.getElementById(id);

// Initialize default drums
DEFAULT_DRUMS.forEach(d => state.drums.push(JSON.parse(JSON.stringify(d))));
state.pattern = state.drums.map(() => Array(STEPS).fill(0));

// Unified rebuild
function rebuildUI() {
  rebuildGrid();
  rebuildPads();
  updateCombos();
  onChange();
  if (state.editingDrum >= 0) renderEditor();
}

// Wire callbacks into state so modules can trigger rebuilds without circular imports
state.onChange = onChange;
state.rebuildUI = rebuildUI;

// Effects init (async — reverb IR generation)
initEffects().then(() => {
  // Sync sliders to initial state
  const satSlider = $('saturationSlider');
  const revSlider = $('reverbSlider');
  if (satSlider) satSlider.value = state.effects.saturation;
  if (revSlider) revSlider.value = state.effects.reverb;
});

// Transport controls
$('playBtn').addEventListener('click', togglePlay);

$('clearBtn').addEventListener('click', () => {
  state.pattern.forEach(row => row.fill(0));
  state.cellEls.forEach((row, ri) => row.forEach((cell, si) => updateCellVisual(cell, ri, si)));
  updateCombos();
  onChange();
});

const bpmSlider = $('bpmSlider');
const bpmVal = $('bpmVal');
bpmSlider.addEventListener('input', () => {
  state.bpm = +bpmSlider.value;
  bpmVal.textContent = state.bpm;
});
bpmSlider.addEventListener('change', onChange);

// Effects sliders
$('saturationSlider').addEventListener('input', function() {
  const v = +this.value;
  state.effects.saturation = v;
  setSaturation(v);
  $('saturationVal').textContent = v.toFixed(1);
});
$('saturationSlider').addEventListener('change', onChange);

$('reverbSlider').addEventListener('input', function() {
  const v = +this.value;
  state.effects.reverb = v;
  setReverbLevel(v);
  $('reverbVal').textContent = Math.round(v * 100) + '%';
});
$('reverbSlider').addEventListener('change', onChange);

// Humanize sliders
['velocityJitter', 'timingJitter', 'toneJitter', 'ghostNoteProb'].forEach(param => {
  const slider = $(param + 'Slider');
  const valEl = $(param + 'Val');
  if (!slider) return;
  slider.value = state.humanize[param];
  valEl.textContent = formatHumanizeVal(param, state.humanize[param]);
  slider.addEventListener('input', function() {
    state.humanize[param] = +this.value;
    valEl.textContent = formatHumanizeVal(param, +this.value);
  });
  slider.addEventListener('change', onChange);
});

function formatHumanizeVal(param, val) {
  if (param === 'timingJitter') return val + 'ms';
  return val + '%';
}

// Humanize panel toggle
$('humanizeToggle').addEventListener('click', function() {
  const panel = $('humanizePanel');
  const isOpen = window.getComputedStyle(panel).display !== 'none';
  panel.style.display = isOpen ? 'none' : 'flex';
  this.textContent = isOpen ? 'Humanize ▸' : 'Humanize ▾';
});

// Add drum
$('addDrumBtn').addEventListener('click', addDrum);

// Grid change tracking
$('grid').addEventListener('mouseup', () => { updateCombos(); onChange(); });

// Piano toggle
$('pianoBtn').addEventListener('click', togglePiano);

// Keyboard
document.addEventListener('keydown', e => {
  if (e.repeat || e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;
  if (e.key === ' ') { e.preventDefault(); togglePlay(); return; }
  const k = e.key.toLowerCase();
  if (state.pianoMode) {
    e.preventDefault();
    handlePianoKeyDown(k);
  } else {
    const km = window._keyMap;
    if (km && k in km) { e.preventDefault(); triggerPad(km[k]); }
  }
});

document.addEventListener('keyup', e => {
  if (!state.pianoMode) return;
  handlePianoKeyUp(e.key.toLowerCase());
});

// Presets
initPresetControls();
seedBuiltins();
refreshPresetList();
rebuildUI();

// Restore session
try {
  const saved = JSON.parse(localStorage.getItem(STORAGE_KEY + ':session'));
  if (saved && saved.drums && saved.drums.length) {
    loadState(saved);
    state.currentPreset = saved._preset || '';
    state.dirty = false;
    const dot = $('saveDot');
    if (dot) dot.classList.remove('dirty');
    refreshPresetList(state.currentPreset);
    // Sync humanize sliders
    syncHumanizeSliders();
    syncEffectSliders();
  } else {
    const firstPreset = Object.keys(BUILTIN_PRESETS)[0];
    state.currentPreset = firstPreset;
    loadState(BUILTIN_PRESETS[firstPreset]);
    state.dirty = false;
    const dot = $('saveDot');
    if (dot) dot.classList.remove('dirty');
    refreshPresetList(firstPreset);
  }
} catch (e) {}

function syncHumanizeSliders() {
  ['velocityJitter', 'timingJitter', 'toneJitter', 'ghostNoteProb'].forEach(param => {
    const slider = $(param + 'Slider');
    const valEl = $(param + 'Val');
    if (slider) {
      slider.value = state.humanize[param];
      valEl.textContent = formatHumanizeVal(param, state.humanize[param]);
    }
  });
}

function syncEffectSliders() {
  const satSlider = $('saturationSlider');
  const revSlider = $('reverbSlider');
  if (satSlider) {
    satSlider.value = state.effects.saturation;
    $('saturationVal').textContent = state.effects.saturation.toFixed(1);
  }
  if (revSlider) {
    revSlider.value = state.effects.reverb;
    $('reverbVal').textContent = Math.round(state.effects.reverb * 100) + '%';
  }
}
