export const DEFAULT_DRUMS = [
  { name: 'Kick', key: 'q', color: '#e85d75', prob: 100, ghostEnabled: false,
    layers: [
      { type: 'osc', wave: 'sine', freq: 160, freqEnd: 40, freqDecay: 0.12, attack: 0, decay: 0.5, gain: 0.9 },
      { type: 'noise', filter: 'highpass', filterFreq: 3500, filterQ: 1, decay: 0.015, gain: 0.7 },
      { type: 'osc', wave: 'triangle', freq: 300, freqEnd: 80, freqDecay: 0.03, attack: 0, decay: 0.08, gain: 0.35 },
      { type: 'osc', wave: 'sine', freq: 55, freqEnd: 45, freqDecay: 0.15, attack: 0, decay: 0.4, gain: 0.3 }
    ] },
  { name: 'Snare', key: 'w', color: '#5bc0be', prob: 100, ghostEnabled: true,
    layers: [
      { type: 'osc', wave: 'triangle', freq: 200, freqEnd: 110, freqDecay: 0.04, attack: 0, decay: 0.12, gain: 0.5 },
      { type: 'noise', filter: 'highpass', filterFreq: 4000, filterQ: 1, decay: 0.03, gain: 0.6 },
      { type: 'noise', filter: 'bandpass', filterFreq: 2500, filterQ: 2.5, decay: 0.18, gain: 0.45 },
      { type: 'noise', filter: 'bandpass', filterFreq: 800, filterQ: 1, decay: 0.1, gain: 0.25 }
    ] },
  { name: 'Hat', key: 'e', color: '#f4d35e', prob: 100, ghostEnabled: true, chokeGroup: 'hats',
    layers: [
      { type: 'noise', filter: 'bandpass', filterFreq: 6500, filterQ: 5, decay: 0.04, gain: 0.2 },
      { type: 'noise', filter: 'bandpass', filterFreq: 9500, filterQ: 4, decay: 0.035, gain: 0.18 },
      { type: 'noise', filter: 'highpass', filterFreq: 10000, filterQ: 1, decay: 0.055, gain: 0.22 }
    ] },
  { name: 'Open Hat', key: 'r', color: '#f4a83e', prob: 100, ghostEnabled: true, chokeGroup: 'hats',
    layers: [
      { type: 'noise', filter: 'bandpass', filterFreq: 6500, filterQ: 5, decay: 0.35, gain: 0.2 },
      { type: 'noise', filter: 'bandpass', filterFreq: 9500, filterQ: 4, decay: 0.3, gain: 0.18 },
      { type: 'noise', filter: 'highpass', filterFreq: 10000, filterQ: 1, decay: 0.4, gain: 0.22 }
    ] },
  { name: 'Clap', key: 't', color: '#9b5de5', prob: 100, ghostEnabled: false,
    layers: [
      { type: 'noise', filter: 'bandpass', filterFreq: 1500, filterQ: 0.7, decay: 0.12, gain: 0.5, count: 3, burstSpacing: 0.01, burstJitter: 0.004 },
      { type: 'noise', filter: 'bandpass', filterFreq: 1200, filterQ: 1.5, attack: 0.04, decay: 0.25, gain: 0.2 }
    ] },
  { name: 'Hi Tom', key: 'y', color: '#06d6a0', prob: 100, ghostEnabled: false,
    layers: [
      { type: 'osc', wave: 'sine', freq: 250, freqEnd: 130, freqDecay: 0.1, attack: 0, decay: 0.2, gain: 0.6 },
      { type: 'noise', filter: 'bandpass', filterFreq: 2000, filterQ: 1, decay: 0.02, gain: 0.3 },
      { type: 'osc', wave: 'sine', freq: 375, freqEnd: 195, freqDecay: 0.08, attack: 0, decay: 0.12, gain: 0.15 }
    ] },
  { name: 'Lo Tom', key: 'u', color: '#118ab2', prob: 100, ghostEnabled: false,
    layers: [
      { type: 'osc', wave: 'sine', freq: 150, freqEnd: 70, freqDecay: 0.12, attack: 0, decay: 0.28, gain: 0.7 },
      { type: 'noise', filter: 'bandpass', filterFreq: 2000, filterQ: 1, decay: 0.02, gain: 0.25 },
      { type: 'osc', wave: 'sine', freq: 225, freqEnd: 105, freqDecay: 0.1, attack: 0, decay: 0.18, gain: 0.15 }
    ] }
];

export const BUILTIN_PRESETS = {
  'Gospel Chops': {
    bpm: 95,
    pattern: [
      [-1, 0, 0, 25, 0, 0, -1, 0, 0, 0, 50, 0, -1, 0, 0, 25],
      [0, 25, 0, 25, -1, 25, 0, 50, 0, 25, 0, 25, -1, 25, 0, 50],
      [-1, 50, -1, -1, -1, 75, -1, -1, -1, 50, -1, -1, -1, 75, -1, -1],
      [0, 0, 0, 0, 0, 0, 0, 50, 0, 0, 0, 0, 0, 0, 50, 25],
      [0, 0, 0, 0, -1, 0, 0, 0, 0, 0, 0, 0, -1, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 50, 75, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 50, 75]
    ]
  },
  'Trap Roll': {
    bpm: 140,
    pattern: [
      [-1, 0, 0, 0, 0, 0, -1, 25, 0, 0, 25, 0, 0, 0, 50, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, -1, 0, 0, 0, 0, 0, 0, 25],
      [-1, 50, -1, 75, -1, 50, -1, 75, -1, 75, -1, 75, -1, 75, 50, 75],
      [0, 0, 0, 0, 50, 0, 0, 0, 0, 0, 0, 0, 50, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, -1, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
    ]
  }
};
