// Shared mutable state — single source of truth across all modules

// Embedded players always open on the default beat and never save over a session
export const EMBED = new URLSearchParams(location.search).has('embed');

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
  viewMode: EMBED ? 'grid' : localStorage.getItem('ndsynth-view') || 'tracks',
  // Global humanize (legacy + knob display values)
  humanize: {
    amount: 0,
    ghostProb: 0
  },
  effects: {
    saturation: 1.5,
    reverb: 0.15
  },
  swing: 0,           // 0–100, timing offset on offbeats
  barLength: 16,       // steps per bar (default 16, expandable)
  stepCounts: [],      // per-row step counts for polymetric patterns
  // callbacks set by main.js to avoid circular deps
  onChange: null,
  rebuildUI: null,
  onBarChange: null
};
