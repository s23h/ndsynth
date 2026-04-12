import { STEPS, STORAGE_KEY } from './constants.js';
import { ctx } from './audio-context.js';
import { DEFAULT_DRUMS, BUILTIN_PRESETS } from './drum-recipes.js';
import { initEffects, setSaturation, setReverbLevel } from './effects.js';
import { state } from './state.js';
import { togglePlay, recordHit } from './sequencer.js';
import { rebuildGrid, updateCellVisual, updateCombos, toggleView } from './grid-ui.js';
import { openEditor, renderEditor, openSoundPicker } from './editor-ui.js';
import { rebuildPads, triggerPad } from './pads-ui.js';
import { togglePiano, handlePianoKeyDown, handlePianoKeyUp } from './piano.js';
import { createKnob } from './knob.js';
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

state.onChange = onChange;
state.rebuildUI = rebuildUI;

initEffects();

// ── Toolbar transport ────────────────────────────────

$('playBtn').addEventListener('click', togglePlay);

$('recBtn').addEventListener('click', function() {
  state.recording = !state.recording;
  this.classList.toggle('active', state.recording);
});

$('clearBtn').addEventListener('click', () => {
  state.pattern.forEach(row => row.fill(0));
  state.cellEls.forEach((row, ri) => row.forEach((cell, si) => updateCellVisual(cell, ri, si)));
  updateCombos();
  onChange();
});

// Preset overflow menu
$('presetMenuBtn').addEventListener('click', e => {
  e.stopPropagation();
  $('presetMenu').classList.toggle('open');
});
document.addEventListener('click', () => $('presetMenu').classList.remove('open'));

// ── Toolbar knobs ────────────────────────────────────

const tbKnobs = $('tbKnobs');

const bpmKnob = createKnob({
  label: 'BPM', value: 95, min: 60, max: 200, step: 1,
  format: v => v,
  onChange: v => { state.bpm = v; onChange(); }
});

const reverbKnob = createKnob({
  label: 'REVERB', value: 15, min: 0, max: 60, step: 1,
  format: v => v + '%',
  onChange: v => { state.effects.reverb = v / 100; setReverbLevel(v / 100); onChange(); }
});

const driveKnob = createKnob({
  label: 'DRIVE', value: 1.5, min: 0, max: 5, step: 0.1,
  format: v => v.toFixed(1),
  onChange: v => { state.effects.saturation = v; setSaturation(v); onChange(); }
});

const humanKnob = createKnob({
  label: 'HUMAN', value: 0, min: 0, max: 100, step: 1,
  format: v => v + '%',
  onChange: v => {
    state.humanize.amount = v;
    state.drums.forEach(d => { d.humanize = v; });
    onChange();
  }
});

const ghostKnob = createKnob({
  label: 'GHOST', value: 0, min: 0, max: 50, step: 1,
  format: v => v + '%',
  onChange: v => {
    state.humanize.ghostProb = v;
    state.drums.forEach(d => { d.ghostProb = v; });
    onChange();
  }
});

tbKnobs.appendChild(bpmKnob);
tbKnobs.appendChild(reverbKnob);
tbKnobs.appendChild(driveKnob);
tbKnobs.appendChild(humanKnob);
tbKnobs.appendChild(ghostKnob);

// ── Top bar ──────────────────────────────────────────

$('addDrumBtn').addEventListener('click', openSoundPicker);
$('pianoBtn').addEventListener('click', togglePiano);
$('viewToggle').addEventListener('click', toggleView);
// Set initial active state
if (state.viewMode === 'grid') $('viewToggle').classList.add('active');

// Grid change tracking
$('grid').addEventListener('mouseup', () => { updateCombos(); onChange(); });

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
    if (km && k in km) {
      e.preventDefault();
      triggerPad(km[k]);
      recordHit(km[k]);
    }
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

// Sync knobs to state
function syncKnobs() {
  bpmKnob.setValue(state.bpm);
  reverbKnob.setValue(Math.round(state.effects.reverb * 100));
  driveKnob.setValue(state.effects.saturation);
  humanKnob.setValue(state.humanize.amount || 0);
  ghostKnob.setValue(state.humanize.ghostProb || 0);
}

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
    syncKnobs();
  } else {
    const firstPreset = Object.keys(BUILTIN_PRESETS)[0];
    state.currentPreset = firstPreset;
    loadState(BUILTIN_PRESETS[firstPreset]);
    state.dirty = false;
    const dot = $('saveDot');
    if (dot) dot.classList.remove('dirty');
    refreshPresetList(firstPreset);
    syncKnobs();
  }
} catch (e) {}

window._syncKnobs = syncKnobs;
