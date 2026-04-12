// Shared mutable state — single source of truth across all modules
export const state = {
  drums: [],
  pattern: [],
  playing: false,
  recording: false,
  currentStep: -1,
  bpm: 95,
  editingDrum: -1,
  pickerOpen: false,
  cellEls: [],
  playheadEls: [],
  currentPreset: '',
  dirty: false,
  pianoMode: false,
  pianoOctave: 4,
  viewMode: localStorage.getItem('ndsynth-view') || 'tracks',
  // Global humanize (legacy + knob display values)
  humanize: {
    amount: 0,
    ghostProb: 0
  },
  effects: {
    saturation: 1.5,
    reverb: 0.15
  },
  // callbacks set by main.js to avoid circular deps
  onChange: null,
  rebuildUI: null
};
