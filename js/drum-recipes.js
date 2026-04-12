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
  },
  // ── New presets ────────────────────────────────────
  'Boom Bap': {
    bpm: 90,
    humanize: { amount: 30, ghostProb: 10 },
    effects: { saturation: 2.0, reverb: 0.1 },
    pattern: [
      [-1, 0, 0, 0, 0, 0, 0, 0, 0, 0, -1, 0, -1, 0, 0, 0],  // kick: classic boom bap offbeat
      [0, 0, 0, 0, -1, 0, 0, 0, 0, 0, 0, 0, -1, 0, 0, 0],    // snare: 2 and 4
      [-1, 0, -1, 0, -1, 0, -1, 0, -1, 0, -1, 0, -1, 0, -1, 0], // hat: straight 8ths
      [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 50],     // open hat: occasional end
      [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],      // clap
      [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],      // hi tom
      [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]       // lo tom
    ]
  },
  'Dilla Swing': {
    bpm: 86,
    humanize: { amount: 55, ghostProb: 20 },
    effects: { saturation: 2.5, reverb: 0.2 },
    pattern: [
      [-1, 0, 0, 50, 0, 0, 25, 0, 0, 0, -1, 0, 0, 50, 0, 0], // kick: lazy, probabilistic
      [0, 0, 0, 0, -1, 0, 0, 25, 0, 0, 0, 25, -1, 0, 0, 50],  // snare: dragged with ghost hits
      [75, 50, 75, 50, 75, 50, 75, 50, 75, 50, 75, 50, 75, 50, 75, 50], // hat: everything probabilistic
      [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 50, 0],     // open hat
      [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
    ]
  },
  'Afrobeat': {
    bpm: 115,
    humanize: { amount: 20, ghostProb: 15 },
    effects: { saturation: 1.2, reverb: 0.18 },
    pattern: [
      [-1, 0, 0, -1, 0, 0, -1, 0, 0, 0, -1, 0, 0, -1, 0, 0], // kick: 12/8 feel
      [0, 0, 0, 0, 0, 0, 0, 0, -1, 0, 0, 0, 0, 0, 25, 0],    // snare: backbeat on 3
      [-1, 25, -1, -1, 25, -1, -1, 25, -1, -1, 25, -1, -1, 25, -1, -1], // hat: polyrhythmic
      [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -1],     // open hat
      [0, 0, 0, 0, -1, 0, 0, 0, 0, 0, 0, 0, -1, 0, 0, 0],    // clap: clave-like
      [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 50, 0, 0, 0, 0, 0],     // hi tom
      [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 50]      // lo tom
    ]
  },
  'Minimal Techno': {
    bpm: 128,
    humanize: { amount: 5, ghostProb: 0 },
    effects: { saturation: 1.8, reverb: 0.25 },
    pattern: [
      [-1, 0, 0, 0, -1, 0, 0, 0, -1, 0, 0, 0, -1, 0, 0, 0],  // kick: 4 on the floor
      [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 25, 0],     // snare: occasional ghost
      [0, 0, -1, 0, 0, 0, -1, 0, 0, 0, -1, 0, 0, 0, -1, 0],  // hat: offbeat
      [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 50],     // open hat
      [0, 0, 0, 0, -1, 0, 0, 0, 0, 0, 0, 0, -1, 0, 0, 0],    // clap: 2 and 4
      [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
    ]
  },
  'Broken Beat': {
    bpm: 130,
    humanize: { amount: 25, ghostProb: 12 },
    effects: { saturation: 1.5, reverb: 0.15 },
    pattern: [
      [-1, 0, 0, 0, 0, 0, -1, 0, 0, -1, 0, 0, 0, 0, 50, 0],  // kick: syncopated
      [0, 0, 0, 0, -1, 0, 0, 25, 0, 0, 0, 0, 0, -1, 0, 0],   // snare: displaced
      [-1, 0, -1, 50, -1, 0, -1, 0, -1, 50, -1, 0, -1, 0, -1, 50], // hat: with ghost 16ths
      [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -1],     // open hat
      [0, 0, 0, 0, 0, 0, 0, 0, -1, 0, 0, 0, 0, 0, 0, 0],     // clap
      [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 25, 0, 0],     // hi tom
      [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 25]      // lo tom
    ]
  },
  'Halftime DnB': {
    bpm: 170,
    humanize: { amount: 10, ghostProb: 5 },
    effects: { saturation: 2.2, reverb: 0.12 },
    pattern: [
      [-1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 25, 0, 0, 0],    // kick: heavy 1
      [0, 0, 0, 0, 0, 0, 0, 0, -1, 0, 0, 0, 0, 0, 0, 0],     // snare: halftime 3
      [-1, 0, -1, 0, -1, 0, -1, 0, -1, 0, -1, 0, -1, 0, -1, 0], // hat: steady
      [0, 0, 0, 0, 0, 0, 0, -1, 0, 0, 0, 0, 0, 0, 0, 0],     // open hat: before snare
      [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -1, -1],    // hi tom: fill end
      [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -1]      // lo tom: fill end
    ]
  },
  'Lo-fi Rain': {
    bpm: 75,
    humanize: { amount: 65, ghostProb: 30 },
    effects: { saturation: 1.0, reverb: 0.4 },
    pattern: [
      [-1, 0, 0, 0, 0, 50, 0, 0, 0, 0, 50, 0, 0, 0, 0, 25],  // kick: sparse, wandering
      [0, 0, 0, 0, 50, 0, 0, 0, 0, 0, 0, 0, 50, 0, 0, 0],    // snare: barely there
      [50, 25, 50, 25, 50, 25, 50, 25, 50, 25, 50, 25, 50, 25, 50, 25], // hat: probabilistic rain
      [0, 0, 0, 0, 0, 0, 0, 25, 0, 0, 0, 0, 0, 0, 0, 25],    // open hat
      [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 25, 0, 0, 0, 0],     // hi tom: rare accent
      [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 25, 0]      // lo tom
    ]
  },
  'Reggaeton': {
    bpm: 95,
    humanize: { amount: 8, ghostProb: 0 },
    effects: { saturation: 2.0, reverb: 0.08 },
    pattern: [
      [-1, 0, 0, -1, 0, 0, 0, -1, -1, 0, 0, -1, 0, 0, 0, -1], // kick: dembow
      [0, 0, 0, 0, -1, 0, 0, 0, 0, 0, 0, 0, -1, 0, 0, 0],    // snare
      [-1, 0, -1, -1, -1, 0, -1, -1, -1, 0, -1, -1, -1, 0, -1, -1], // hat: driving
      [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, -1, 0, 0, 0, 0, 0, 0, 0, -1, 0],    // clap: offbeats
      [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
    ]
  },
  'Chaos Theory': {
    bpm: 110,
    humanize: { amount: 40, ghostProb: 35 },
    effects: { saturation: 3.0, reverb: 0.3 },
    pattern: [
      [50, 25, 25, 50, 25, 50, 25, 50, 50, 25, 25, 50, 25, 50, 25, 50], // kick: everything probabilistic
      [25, 50, 25, 25, 50, 25, 50, 25, 25, 50, 25, 25, 50, 25, 50, 25], // snare: same
      [75, 50, 75, 50, 75, 50, 75, 50, 75, 50, 75, 50, 75, 50, 75, 50], // hat
      [25, 25, 25, 25, 25, 25, 25, 25, 25, 25, 25, 25, 25, 25, 25, 25], // open hat: sparse random
      [50, 0, 0, 50, 0, 0, 50, 0, 50, 0, 0, 50, 0, 0, 50, 0],          // clap
      [25, 0, 25, 0, 25, 0, 25, 0, 25, 0, 25, 0, 25, 0, 25, 0],        // hi tom
      [0, 25, 0, 25, 0, 25, 0, 25, 0, 25, 0, 25, 0, 25, 0, 25]         // lo tom
    ]
  },
  'Dancehall': {
    bpm: 105,
    humanize: { amount: 12, ghostProb: 5 },
    effects: { saturation: 1.8, reverb: 0.1 },
    pattern: [
      [-1, 0, 0, 0, 0, 0, -1, 0, 0, 0, -1, 0, 0, 0, 0, 0],   // kick: one drop variant
      [0, 0, 0, 0, 0, 0, 0, 0, -1, 0, 0, 0, 0, 0, 0, 25],    // snare: 3 with ghost
      [-1, -1, 0, -1, -1, 0, -1, -1, 0, -1, -1, 0, -1, -1, 0, -1], // hat: triplet feel
      [0, 0, 0, 0, 0, -1, 0, 0, 0, 0, 0, -1, 0, 0, 0, 0],    // open hat: accents
      [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 50, 0, 50, 0],    // hi tom: fills
      [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 50]      // lo tom
    ]
  }
};
