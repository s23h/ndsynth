import { STORAGE_KEY } from './constants.js';
import { ctx } from './audio-context.js';
import { DEFAULT_DRUMS, BUILTIN_PRESETS } from './drum-recipes.js';
import { initEffects, setSaturation, setReverbLevel } from './effects.js';
import { state, EMBED } from './state.js';
import { togglePlay, recordHit } from './sequencer.js';
import { rebuildGrid, updateCellVisual, updateCombos, toggleView } from './grid-ui.js';
import { openSoundPicker } from './editor-ui.js';
import { rebuildPads, triggerPad } from './pads-ui.js';
import { togglePiano, handlePianoKeyDown, handlePianoKeyUp } from './piano.js';
import { createKnob } from './knob.js';
import {
  getStateSnapshot, loadState, onChange, cacheSession,
  refreshPresetList, initPresetControls, saveToPreset
} from './presets.js';
import { initExplore } from './explore-ui.js';

const $ = id => document.getElementById(id);

// Initialize default drums
DEFAULT_DRUMS.forEach(d => state.drums.push(JSON.parse(JSON.stringify(d))));
state.pattern = state.drums.map(() => Array(state.barLength).fill(0));
state.stepCounts = state.drums.map(() => state.barLength);

// Unified rebuild
function rebuildUI() {
  rebuildGrid();
  rebuildPads();
  updateCombos();
  onChange();
}

state.onChange = onChange;
state.rebuildUI = rebuildUI;
state.onBarChange = () => { updateBarLengthDisplay(); };

initEffects();

// ── Toolbar transport ────────────────────────────────

$('playBtn').addEventListener('click', togglePlay);

$('recBtn').addEventListener('click', function() {
  state.recording = !state.recording;
  this.classList.toggle('active', state.recording);
  // Auto-start playback when entering record mode
  if (state.recording && !state.playing) togglePlay();
});

$('clearBtn').addEventListener('click', () => {
  state.pattern.forEach(row => row.fill(0));
  state.cellEls.forEach((row, ri) => row.forEach((cell, si) => updateCellVisual(cell, ri, si)));
  updateCombos();
  onChange();
});

document.addEventListener('click', (e) => {
  if (state.pickerOpen) {
    state.pickerOpen = false;
    $('soundPopover').classList.remove('open');
  }
  // Close row popover on outside click
  const popover = document.querySelector('.row-popover');
  if (popover && !popover.contains(e.target) && !e.target.closest('.seq-label .name')) {
    popover.remove();
    state.editingDrum = -1;
  }
});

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

const swingKnob = createKnob({
  label: 'SWING', value: 0, min: 0, max: 100, step: 1,
  format: v => v + '%',
  onChange: v => { state.swing = v; onChange(); }
});

tbKnobs.appendChild(bpmKnob);
tbKnobs.appendChild(swingKnob);
tbKnobs.appendChild(reverbKnob);
tbKnobs.appendChild(driveKnob);
tbKnobs.appendChild(humanKnob);
tbKnobs.appendChild(ghostKnob);

// ── Top bar ──────────────────────────────────────────

$('addDrumBtn').addEventListener('click', e => { e.stopPropagation(); openSoundPicker(); });
$('pianoBtn').addEventListener('click', togglePiano);
$('viewToggle').addEventListener('click', toggleView);
// Set initial active state
if (state.viewMode === 'grid') $('viewToggle').classList.add('active');

// Bar length control
const BAR_LENGTHS = [4, 8, 12, 16, 24, 32, 48, 64];

function updateBarLengthDisplay() {
  $('barLenVal').value = state.barLength;
}

function setBarLength(len) {
  len = Math.max(1, Math.min(128, Math.round(len)));
  const oldLen = state.barLength;
  state.barLength = len;
  // Tile existing pattern into new length (repeat instead of leaving empty)
  if (len > oldLen && oldLen > 0) {
    state.pattern.forEach(row => {
      const orig = row.slice(0, oldLen);
      for (let i = oldLen; i < len; i++) {
        row[i] = orig[i % oldLen];
      }
      while (row.length < len) row.push(0);
    });
  } else {
    state.pattern.forEach(row => { while (row.length < len) row.push(0); });
  }
  // Update all rows to new bar length — set polymetric per-row afterward if needed
  state.stepCounts = state.stepCounts.map(() => len);
  updateBarLengthDisplay();
  rebuildUI();
}

// Direct number input
$('barLenVal').addEventListener('change', e => {
  const v = parseInt(e.target.value, 10);
  if (!isNaN(v)) setBarLength(v);
});
$('barLenVal').addEventListener('keydown', e => {
  if (e.key === 'Enter') { e.target.blur(); }
});

// +/- step through common values, but also handle arbitrary current values
$('barLenMinus').addEventListener('click', () => {
  const cur = state.barLength;
  // Find next lower value from common list, or just subtract 4
  const prev = BAR_LENGTHS.filter(v => v < cur).pop() || Math.max(1, cur - 4);
  setBarLength(prev);
});
$('barLenPlus').addEventListener('click', () => {
  const cur = state.barLength;
  const next = BAR_LENGTHS.find(v => v > cur) || Math.min(128, cur + 4);
  setBarLength(next);
});

// Grid change tracking
$('grid').addEventListener('pointerup', () => { updateCombos(); onChange(); });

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
      triggerPad(km[k]); // triggerPad already calls recordHit
    }
  }
});

document.addEventListener('keyup', e => {
  if (!state.pianoMode) return;
  handlePianoKeyUp(e.key.toLowerCase());
});

// Presets
initPresetControls();
initExplore();
refreshPresetList();
rebuildUI();

// Sync knobs to state
function syncKnobs() {
  bpmKnob.setValue(state.bpm);
  swingKnob.setValue(state.swing || 0);
  reverbKnob.setValue(Math.round(state.effects.reverb * 100));
  driveKnob.setValue(state.effects.saturation);
  humanKnob.setValue(state.humanize.amount || 0);
  ghostKnob.setValue(state.humanize.ghostProb || 0);
  updateBarLengthDisplay();
}

// What a first-time visitor hears
const DEFAULT_PRESET = 'Yookay';

// Restore session
try {
  const saved = EMBED ? null : JSON.parse(localStorage.getItem(STORAGE_KEY + ':session'));
  if (saved && saved.drums && saved.drums.length) {
    loadState(saved);
    state.currentPreset = saved._preset || '';
    state.dirty = false;
    const dot = $('saveDot');
    if (dot) dot.classList.remove('dirty');
    refreshPresetList(state.currentPreset);
    syncKnobs();
  } else {
    // First visit: load a builtin preset so the page isn't empty
    const defaultPreset = BUILTIN_PRESETS[DEFAULT_PRESET];
    if (defaultPreset) {
      loadState(defaultPreset);
      state.currentPreset = DEFAULT_PRESET;
      if (!EMBED) saveToPreset(DEFAULT_PRESET);
      refreshPresetList(DEFAULT_PRESET);
    } else {
      saveToPreset('Unnamed');
      refreshPresetList('Unnamed');
    }
    syncKnobs();
  }
} catch (e) {}

window._syncKnobs = syncKnobs;

// ── Mobile toolbar swipe dots ───────────────────────
const toolbar = $('toolbar');
const tbDots = $('tbDots');
if (toolbar && tbDots) {
  toolbar.addEventListener('scroll', () => {
    const page = Math.round(toolbar.scrollLeft / toolbar.offsetWidth);
    tbDots.querySelectorAll('.tb-dot').forEach((dot, i) => {
      dot.classList.toggle('active', i === page);
    });
  });
}

// ── Default to grid view on mobile ──────────────────
if (window.innerWidth <= 768 && !localStorage.getItem('ndsynth-view')) {
  state.viewMode = 'grid';
  const btn = $('viewToggle');
  if (btn) btn.classList.add('active');
  rebuildUI();
}
