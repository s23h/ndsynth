// Shared mutable state — single source of truth across all modules
export const state = {
  drums: [],
  pattern: [],
  playing: false,
  currentStep: -1,
  bpm: 95,
  editingDrum: -1,
  cellEls: [],
  playheadEls: [],
  currentPreset: '',
  dirty: false,
  pianoMode: false,
  pianoOctave: 4,
  humanize: {
    velocityJitter: 15,
    timingJitter: 8,
    toneJitter: 20,
    ghostNoteProb: 0
  },
  effects: {
    saturation: 1.5,
    reverb: 0.15
  },
  // callbacks set by main.js to avoid circular deps
  onChange: null,
  rebuildUI: null
};
