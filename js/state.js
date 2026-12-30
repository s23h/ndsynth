// Standalone UI state backed by a singleton headless ndsynth engine
import { ctx, noiseBuffer } from './audio-context.js';
import { createNdsynthEngine } from './engine.js';

// Embedded players always open on the default beat and never save over a session
export const EMBED = new URLSearchParams(location.search).has('embed');

export const engine = createNdsynthEngine({
  ctx,
  noiseBuffer,
  destination: ctx.destination,
});

export const state = {
  get drums() { return engine.state.drums; },
  get pattern() { return engine.state.pattern; },
  set pattern(v) { engine.state.pattern = v; },
  get stepCounts() { return engine.state.stepCounts; },
  set stepCounts(v) { engine.state.stepCounts = v; },
  get barLength() { return engine.state.barLength; },
  set barLength(v) { engine.state.barLength = v; },
  get bpm() { return engine.state.bpm; },
  set bpm(v) { engine.setBpm(v); },
  get swing() { return engine.state.swing; },
  set swing(v) { engine.setSwing(v); },
  get playing() { return engine.state.playing; },
  set playing(v) { engine.state.playing = v; },
  get recording() { return engine.state.recording; },
  set recording(v) { engine.setRecording(v); },
  get currentStep() { return engine.state.currentStep; },
  set currentStep(v) { engine.state.currentStep = v; },
  get humanize() { return engine.state.humanize; },
  get effects() { return engine.state.effects; },

  // Standalone UI-only state
  editingDrum: -1,
  pickerOpen: false,
  cellEls: [],
  playheadEls: [],
  currentPreset: '',
  dirty: false,
  pianoMode: false,
  pianoOctave: 4,
  viewMode: EMBED ? 'grid' : localStorage.getItem('ndsynth-view') || 'tracks',

  // Callbacks set by main.js to avoid circular deps
  onChange: null,
  rebuildUI: null,
  onBarChange: null,
};
