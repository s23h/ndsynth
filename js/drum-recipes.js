import { SOUND_LIBRARY } from './sound-library.js';

// Helper: grab a sound from the library by name, assign key + color
function pick(name, key, color) {
  const template = SOUND_LIBRARY.find(s => s.name === name);
  if (!template) throw new Error(`Sound not found: ${name}`);
  const d = JSON.parse(JSON.stringify(template));
  delete d.category;
  d.key = key;
  d.color = color;
  return d;
}

export const DEFAULT_DRUMS = [
  pick('Kick',       'q', '#e85d75'),
  pick('Snare',      'w', '#5bc0be'),
  pick('Closed Hat', 'e', '#f4d35e'),
  pick('Open Hat',   'r', '#f4a83e'),
  pick('Clap',       't', '#9b5de5'),
  pick('Conga Hi',   'y', '#06d6a0'),
  pick('Conga Lo',   'u', '#118ab2')
];

export const BUILTIN_PRESETS = {
  'Gospel Chops': {
    bpm: 95, swing: 45,
    humanize: { amount: 35, ghostProb: 20 },
    effects: { saturation: 1.8, reverb: 0.15 },
    drums: [
      pick('Deep Kick',   'q', '#c94060'),
      pick('Rim Snare',   'w', '#4da8a6'),
      pick('Closed Hat',  'e', '#f4d35e'),
      pick('Open Hat',    'r', '#f4a83e'),
      pick('Clap',        't', '#9b5de5'),
      pick('Tambourine',  'y', '#0ec990'),
      pick('Ride',        'u', '#d4c76a')
    ],
    pattern: [
      [-1, 0, 0, 25, 0, 0, -1, 0, 0, 0, 50, 0, -1, 0, 0, 25],
      [0, 25, 0, 25, -1, 25, 0, 50, 0, 25, 0, 25, -1, 25, 0, 50],
      [-1, 50, -1, -1, -1, 75, -1, -1, -1, 50, -1, -1, -1, 75, -1, -1],
      [0, 0, 0, 0, 0, 0, 0, 50, 0, 0, 0, 0, 0, 0, 50, 25],
      [0, 0, 0, 0, -1, 0, 0, 0, 0, 0, 0, 0, -1, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 50, 0, 50, 0, 0, 50, 75, 0],
      [0, 0, -1, 0, -1, 0, -1, 0, 0, 0, -1, 0, -1, 0, -1, 0]
    ]
  },
  'Trap Roll': {
    bpm: 140,
    humanize: { amount: 8, ghostProb: 0 },
    effects: { saturation: 2.5, reverb: 0.08 },
    drums: [
      pick('Tight Kick',  'q', '#ff6b8a'),
      pick('Tight Snare', 'w', '#78d6d4'),
      pick('Closed Hat',  'e', '#f4d35e'),
      pick('Open Hat',    'r', '#f4a83e'),
      pick('Clap',        't', '#9b5de5'),
      pick('Snap',        'y', '#b47ef0'),
      pick('Cowbell',     'u', '#f77f00')
    ],
    pattern: [
      [-1, 0, 0, 0, 0, 0, -1, 25, 0, 0, 25, 0, 0, 0, 50, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, -1, 0, 0, 0, 0, 0, 0, 25],
      [-1, 50, -1, 75, -1, 50, -1, 75, -1, 75, -1, 75, -1, 75, 50, 75],
      [0, 0, 0, 0, 50, 0, 0, 0, 0, 0, 0, 0, 50, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, -1, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, -1, 0, 0, 0, 0, 0, 0, 0, 0, -1, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -1, 0, 0, 0]
    ]
  },
  'Boom Bap': {
    bpm: 90, swing: 35,
    humanize: { amount: 30, ghostProb: 10 },
    effects: { saturation: 2.0, reverb: 0.1 },
    drums: [
      pick('Deep Kick',   'q', '#c94060'),
      pick('Snare',       'w', '#5bc0be'),
      pick('Closed Hat',  'e', '#f4d35e'),
      pick('Open Hat',    'r', '#f4a83e'),
      pick('Snap',        't', '#b47ef0'),
      pick('Conga Hi',    'y', '#ef476f'),
      pick('Shaker',      'u', '#06d6a0')
    ],
    pattern: [
      [-1, 0, 0, 0, 0, 0, 0, 50, 0, 0, -1, 0, -1, 0, 0, 25],
      [0, 0, 0, 0, -1, 0, 0, 0, 0, 0, 0, 0, -1, 0, 0, 0],
      [-1, 0, -1, 0, -1, 0, -1, 0, -1, 0, -1, 0, -1, 0, -1, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 50],
      [0, 0, 0, 0, -1, 0, 0, 0, 0, 0, 0, 25, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 25, 0, 0, 0, 0, 0, 0, 0, 25, 0],
      [50, 0, 50, 0, 50, 0, 50, 0, 50, 0, 50, 0, 50, 0, 50, 0]
    ]
  },
  'Dilla Swing': {
    bpm: 86, swing: 65,
    humanize: { amount: 55, ghostProb: 20 },
    effects: { saturation: 2.5, reverb: 0.2 },
    drums: [
      pick('Kick',        'q', '#e85d75'),
      pick('Rim Snare',   'w', '#4da8a6'),
      pick('Pedal Hat',   'e', '#e8c044'),
      pick('Open Hat',    'r', '#f4a83e'),
      pick('Snap',        't', '#b47ef0'),
      pick('Shaker',      'y', '#06d6a0'),
      pick('Conga Lo',    'u', '#d13a5e')
    ],
    pattern: [
      [-1, 0, 0, 50, 0, 0, 25, 0, 0, 0, -1, 0, 0, 50, 0, 0],
      [0, 0, 0, 0, -1, 0, 0, 25, 0, 0, 0, 25, -1, 0, 0, 50],
      [75, 50, 75, 50, 75, 50, 75, 50, 75, 50, 75, 50, 75, 50, 75, 50],
      [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 50, 0],
      [0, 0, 0, -1, 0, 0, 0, 0, 0, 0, 0, 0, 0, -1, 0, 0],
      [25, 0, 25, 0, 25, 0, 25, 0, 25, 0, 25, 0, 25, 0, 25, 0],
      [0, 0, 0, 0, 0, 0, 50, 0, 0, 0, 0, 0, 0, 0, 50, 0]
    ]
  },
  'Afrobeat': {
    bpm: 115,
    humanize: { amount: 20, ghostProb: 15 },
    effects: { saturation: 1.2, reverb: 0.18 },
    drums: [
      pick('Kick',        'q', '#e85d75'),
      pick('Snare',       'w', '#5bc0be'),
      pick('Closed Hat',  'e', '#f4d35e'),
      pick('Shaker',      'r', '#06d6a0'),
      pick('Clave',       't', '#ff9933'),
      pick('Conga Hi',    'y', '#ef476f'),
      pick('Conga Lo',    'u', '#d13a5e'),
      pick('Bell',        'i', '#1a9fc8')
    ],
    pattern: [
      [-1, -1, 0, 0, 0, 0, -1, 0, -1, -1, 0, 0, 0, 0, 50, 0],
      [0, 0, 0, 0, 0, 25, 0, 0, -1, 0, 0, 0, 0, 0, 25, -1],
      [-1, 0, -1, -1, -1, 0, -1, -1, -1, 0, -1, -1, -1, 0, -1, -1],
      [50, 0, 50, 0, 50, 0, 50, 0, 50, 0, 50, 0, 50, 0, 50, 0],
      [0, 0, 0, -1, 0, 0, -1, 0, 0, 0, -1, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, -1, 0, 0, 50, 0, -1, 0, 0, 0],
      [0, -1, 0, 0, 0, 0, 0, 0, 0, -1, 0, 0, 0, 50, 0, 0],
      [0, 0, 0, 0, -1, 0, 0, 0, 0, 0, 0, 0, -1, 0, 0, 0]
    ]
  },
  'Minimal Techno': {
    bpm: 128, swing: 10,
    humanize: { amount: 5, ghostProb: 0 },
    effects: { saturation: 1.8, reverb: 0.25 },
    drums: [
      pick('Tight Kick',  'q', '#ff6b8a'),
      pick('Clap',        'w', '#9b5de5'),
      pick('Closed Hat',  'e', '#f4d35e'),
      pick('Open Hat',    'r', '#f4a83e'),
      pick('Rimshot',     't', '#e06c00'),
      pick('Ride',        'y', '#d4c76a')
    ],
    pattern: [
      [-1, 0, 0, 0, -1, 0, 0, 0, -1, 0, 0, 0, -1, 0, 0, 0],
      [0, 0, 0, 0, -1, 0, 0, 0, 0, 0, 0, 0, -1, 0, 0, 0],
      [0, 25, -1, 25, 0, 25, -1, 25, 0, 25, -1, 25, 0, 25, -1, 25],
      [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 50],
      [0, 0, 0, 0, 0, 0, 0, 50, 0, 0, 0, 0, 0, 0, 50, 0],
      [0, 0, -1, 0, 0, 0, -1, 0, 0, 0, -1, 0, 0, 0, -1, 0]
    ]
  },
  'Broken Beat': {
    bpm: 130, swing: 15,
    humanize: { amount: 25, ghostProb: 12 },
    effects: { saturation: 1.5, reverb: 0.15 },
    drums: [
      pick('Kick',        'q', '#e85d75'),
      pick('Tight Snare', 'w', '#78d6d4'),
      pick('Closed Hat',  'e', '#f4d35e'),
      pick('Open Hat',    'r', '#f4a83e'),
      pick('Snap',        't', '#b47ef0'),
      pick('Woodblock',   'y', '#118ab2'),
      pick('Tambourine',  'u', '#0ec990')
    ],
    pattern: [
      [-1, 0, 0, 0, 0, 0, -1, 0, 0, -1, 0, 0, 0, 0, 50, 0],
      [0, 0, 0, 0, -1, 0, 0, 25, 0, 0, 0, 0, 0, 0, -1, 50],
      [-1, 25, -1, 50, -1, 25, -1, 50, -1, 25, -1, 50, -1, 25, -1, 50],
      [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -1],
      [0, 0, 0, 0, 0, 0, 0, 0, -1, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, -1, 0, 0, 0, -1, 0, 0, 0, -1, 0, 0, 0, -1, 0],
      [25, 0, 25, 0, 25, 0, 25, 0, 25, 0, 25, 0, 25, 0, 25, 0]
    ]
  },
  // Classic UK two-step: kick on 1 and the "and" of 3, snare on 2 and 4,
  // shuffled ghost snares in between, reese underneath.
  'Yookay': {
    bpm: 174, swing: 8,
    humanize: { amount: 10, ghostProb: 5 },
    effects: { saturation: 1.8, reverb: 0.1 },
    drums: [
      pick('Tight Kick',  'q', '#ff6b8a'),
      pick('Snare',       'w', '#5bc0be'),
      pick('Rim Snare',   'e', '#4da8a6'),
      pick('Closed Hat',  'r', '#f4d35e'),
      pick('Open Hat',    't', '#f4a83e'),
      pick('Reese Lo',    'y', '#7b6cf6'),
      pick('Reese Hi',    'u', '#a99bff')
    ],
    pattern: [
      [-1, 0, 0, 0, 0, 0, 0, 0, 0, 0, -1, 0, 0, 0, 0, 25],
      [0, 0, 0, 0, -1, 0, 0, 0, 0, 0, 0, 0, -1, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 75, 0, 50, 0, 0, 0, 0, 25, 25],
      [-1, 0, -1, 25, -1, 0, -1, 50, -1, 0, -1, 25, -1, 0, 0, 50],
      [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -1, 0],
      [-1, 0, 0, 0, 0, 0, 0, 0, 0, 0, -1, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 75, 0, 0, 0, 0, 0, 0, 0, 50, 0]
    ]
  },
  'Halftime DnB': {
    bpm: 170, swing: 5,
    humanize: { amount: 10, ghostProb: 5 },
    effects: { saturation: 2.2, reverb: 0.12 },
    drums: [
      pick('Deep Kick',   'q', '#c94060'),
      pick('Snare',       'w', '#5bc0be'),
      pick('Closed Hat',  'e', '#f4d35e'),
      pick('Open Hat',    'r', '#f4a83e'),
      pick('Crash',       't', '#bfb24e'),
      pick('Rimshot',     'y', '#e06c00')
    ],
    pattern: [
      [-1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 25, 0, -1, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 25, -1, 0, 0, 0, 0, 0, 0, 25],
      [-1, 0, -1, 0, -1, 0, -1, 0, -1, 0, -1, 0, -1, 0, -1, 0],
      [0, 0, 0, 0, 0, 0, 0, -1, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -1],
      [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -1, -1]
    ]
  },
  'Lo-fi Rain': {
    bpm: 75, swing: 40,
    humanize: { amount: 65, ghostProb: 30 },
    effects: { saturation: 1.0, reverb: 0.4 },
    drums: [
      pick('Kick',        'q', '#e85d75'),
      pick('Rim Snare',   'w', '#4da8a6'),
      pick('Pedal Hat',   'e', '#e8c044'),
      pick('Shaker',      'r', '#06d6a0'),
      pick('Snap',        't', '#b47ef0'),
      pick('Bell',        'y', '#1a9fc8')
    ],
    pattern: [
      [-1, 0, 0, 0, 0, 50, 0, 0, 0, 0, 50, 0, 0, 0, 0, 25],
      [0, 0, 0, 0, 50, 0, 0, 0, 0, 0, 0, 0, 50, 0, 0, 0],
      [50, 25, 50, 25, 50, 25, 50, 25, 50, 25, 50, 25, 50, 25, 50, 25],
      [25, 0, 25, 0, 25, 0, 25, 0, 25, 0, 25, 0, 25, 0, 25, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 25, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 25, 0, 0, 0, 0, 0, 0, 0, 25]
    ]
  },
  'Reggaeton': {
    bpm: 95,
    humanize: { amount: 8, ghostProb: 0 },
    effects: { saturation: 2.0, reverb: 0.08 },
    drums: [
      pick('Tight Kick',  'q', '#ff6b8a'),
      pick('Tight Snare', 'w', '#78d6d4'),
      pick('Closed Hat',  'e', '#f4d35e'),
      pick('Clap',        'r', '#9b5de5'),
      pick('Cowbell',     't', '#f77f00'),
      pick('Conga Hi',    'y', '#ef476f')
    ],
    pattern: [
      [-1, 0, 0, 0, -1, 0, 0, 0, -1, 0, 0, 0, -1, 0, 0, 0],
      [0, 0, 0, -1, 0, 0, -1, 0, 0, 0, 0, -1, 0, 0, -1, 0],
      [-1, 0, -1, 0, -1, 0, -1, 0, -1, 0, -1, 0, -1, 0, -1, 0],
      [0, 0, 0, -1, 0, 0, -1, 0, 0, 0, 0, -1, 0, 0, -1, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, -1, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 25, 0, 0, 0, 0, 50, 0, 0, 25, 0, 0]
    ]
  },
  'Chaos Theory': {
    bpm: 110, swing: 25,
    humanize: { amount: 40, ghostProb: 35 },
    effects: { saturation: 3.0, reverb: 0.3 },
    drums: [
      pick('Deep Kick',   'q', '#c94060'),
      pick('Snare',       'w', '#5bc0be'),
      pick('Closed Hat',  'e', '#f4d35e'),
      pick('Crash',       'r', '#bfb24e'),
      pick('Clap',        't', '#9b5de5'),
      pick('Cowbell',     'y', '#f77f00'),
      pick('Woodblock',   'u', '#118ab2'),
      pick('Clave',       'i', '#ff9933'),
      pick('Bell',        'o', '#1a9fc8')
    ],
    pattern: [
      [75, 25, 50, 25, 50, 25, 75, 25, 50, 25, 50, 25, 75, 25, 50, 25],
      [25, 50, 25, 75, 25, 50, 25, 50, 25, 75, 25, 50, 25, 75, 25, 50],
      [75, 50, 75, 50, 75, 50, 75, 50, 75, 50, 75, 50, 75, 50, 75, 50],
      [25, 25, 25, 25, 25, 25, 25, 25, 25, 25, 25, 25, 25, 25, 25, 25],
      [50, 0, 25, 50, 0, 25, 50, 0, 50, 0, 25, 50, 0, 25, 50, 0],
      [25, 0, 25, 0, 25, 0, 25, 0, 25, 0, 25, 0, 25, 0, 25, 0],
      [0, 25, 0, 25, 0, 25, 0, 25, 0, 25, 0, 25, 0, 25, 0, 25],
      [0, 0, 50, 0, 0, 50, 0, 0, 0, 0, 50, 0, 0, 50, 0, 0],
      [50, 0, 0, 0, 50, 0, 0, 0, 50, 0, 0, 0, 50, 0, 0, 0]
    ]
  },
  'Dancehall': {
    bpm: 105, swing: 20,
    humanize: { amount: 12, ghostProb: 5 },
    effects: { saturation: 1.8, reverb: 0.1 },
    drums: [
      pick('Kick',        'q', '#e85d75'),
      pick('Snare',       'w', '#5bc0be'),
      pick('Closed Hat',  'e', '#f4d35e'),
      pick('Open Hat',    'r', '#f4a83e'),
      pick('Rimshot',     't', '#e06c00'),
      pick('Conga Hi',    'y', '#ef476f'),
      pick('Conga Lo',    'u', '#d13a5e')
    ],
    pattern: [
      [0, 0, 0, 0, 0, 0, -1, 0, -1, 0, 0, 0, 0, 0, 50, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, -1, 0, 0, 0, 0, 0, 0, 25],
      [-1, -1, 0, -1, -1, 0, -1, -1, 0, -1, -1, 0, -1, -1, 0, -1],
      [0, 0, -1, 0, 0, 0, 0, 0, 0, 0, 0, -1, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, -1, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, -1, 0, 0, 50, 0, -1, 0, 50, 0],
      [0, -1, 0, 0, 0, 0, 0, 0, 0, -1, 0, 0, 0, 0, 0, 50]
    ]
  },
  'Extended Funk': {
    bpm: 100, swing: 30,
    barLength: 32,
    humanize: { amount: 20, ghostProb: 10 },
    effects: { saturation: 1.6, reverb: 0.12 },
    drums: [
      pick('Kick',        'q', '#e85d75'),
      pick('Snare',       'w', '#5bc0be'),
      pick('Closed Hat',  'e', '#f4d35e'),
      pick('Open Hat',    'r', '#f4a83e'),
      pick('Clap',        't', '#9b5de5'),
      pick('Cowbell',     'y', '#f77f00'),
      pick('Tambourine',  'u', '#0ec990'),
      pick('Conga Hi',    'i', '#ef476f')
    ],
    pattern: [
      [-1, 0, 0, 0, 0, 0, -1, 0, 0, -1, 0, 0, 0, 0, 50, 0, -1, 0, 0, 0, 0, 0, -1, 0, 0, 0, -1, 0, 0, 50, 0, 0],
      [0, 0, 0, 0, -1, 0, 0, 25, 0, 0, 0, 0, -1, 0, 0, 0, 0, 0, 0, 25, -1, 0, 0, 0, 0, 0, 0, 0, -1, 0, 0, 50],
      [-1, 0, -1, 50, -1, 0, -1, -1, -1, 0, -1, 50, -1, 0, -1, -1, -1, 50, -1, 0, -1, 0, -1, -1, -1, 0, -1, 50, -1, 0, -1, -1],
      [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -1],
      [0, 0, 0, 0, 0, 0, 0, 0, -1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -1, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -1, 0, 0, 0],
      [25, 0, 25, 0, 25, 0, 25, 0, 25, 0, 25, 0, 25, 0, 25, 0, 25, 0, 25, 0, 25, 0, 25, 0, 25, 0, 25, 0, 25, 0, 25, 0],
      [0, 0, 0, 0, 0, 50, 0, 0, 0, 0, 50, 0, 0, 0, 0, 50, 0, 0, 0, 0, 50, 0, 0, 0, 0, 0, 50, 0, 0, 0, -1, 50]
    ]
  },
  'Polymetric Phase': {
    bpm: 115, barLength: 16,
    stepCounts: [16, 16, 12, 16, 14, 16, 16],
    humanize: { amount: 15, ghostProb: 8 },
    effects: { saturation: 1.4, reverb: 0.2 },
    drums: [
      pick('Kick',        'q', '#e85d75'),
      pick('Snare',       'w', '#5bc0be'),
      pick('Closed Hat',  'e', '#f4d35e'),
      pick('Open Hat',    'r', '#f4a83e'),
      pick('Clave',       't', '#ff9933'),
      pick('Shaker',      'y', '#06d6a0'),
      pick('Bell',        'u', '#1a9fc8')
    ],
    pattern: [
      [-1, 0, 0, 0, -1, 0, 0, 0, -1, 0, 0, 0, -1, 0, 0, 0],
      [0, 0, 0, 0, -1, 0, 0, 0, 0, 0, 0, 0, -1, 0, 0, 0],
      [-1, 0, -1, -1, 0, -1, -1, 0, -1, -1, 0, -1, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, -1, 0, 0, 0, 0, 0, 0, 0, -1],
      [-1, 0, 0, 0, 0, -1, 0, 0, 0, 0, -1, 0, 0, 0, 0, 0],
      [50, 0, 50, 0, 50, 0, 50, 0, 50, 0, 50, 0, 50, 0, 50, 0],
      [0, 0, 0, 0, -1, 0, 0, 0, 0, 0, 0, 0, -1, 0, 0, 0]
    ]
  },
  '15 Step': {
    bpm: 95, barLength: 20,
    humanize: { amount: 25, ghostProb: 15 },
    effects: { saturation: 1.3, reverb: 0.22 },
    drums: [
      pick('Kick',        'q', '#e85d75'),
      pick('Snare',       'w', '#5bc0be'),
      pick('Closed Hat',  'e', '#f4d35e'),
      pick('Open Hat',    'r', '#f4a83e'),
      pick('Clap',        't', '#9b5de5'),
      pick('Tambourine',  'y', '#0ec990'),
      pick('Ride',        'u', '#d4c76a')
    ],
    pattern: [
      [-1, 0, 0, 25, 0, 0, -1, 0, 0, 0, 0, 0, 0, 25, -1, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, -1, 0, 0, 0, 0, 0, 25, 0, 0, -1, 0, 0, 0, 0, -1, 0],
      [-1, 50, -1, 50, -1, 50, -1, 50, -1, 50, -1, 50, -1, 50, -1, 50, -1, 50, -1, 50],
      [0, 0, 0, 0, 0, 0, 0, 0, 0, -1, 0, 0, 0, 0, 0, 0, 0, 0, 0, -1],
      [0, 0, 0, 0, 0, 0, 0, 0, -1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 25, 0, 25, 0, 25, 0, 25, 0, 25, 0, 25, 0, 25, 0, 25, 0, 25, 0, 25],
      [0, 0, -1, 0, 0, 0, -1, 0, 0, 0, -1, 0, 0, 0, -1, 0, 0, 0, -1, 0]
    ]
  },
  'YYZ': {
    bpm: 103, barLength: 20,
    humanize: { amount: 5, ghostProb: 0 },
    effects: { saturation: 2.2, reverb: 0.08 },
    drums: [
      pick('Deep Kick',   'q', '#c94060'),
      pick('Tight Snare', 'w', '#78d6d4'),
      pick('Ride',        'e', '#d4c76a'),
      pick('Crash',       'r', '#bfb24e'),
      pick('Cowbell',     't', '#f77f00'),
      pick('Bell',        'y', '#1a9fc8')
    ],
    pattern: [
      [-1, -1, 0, -1, -1, -1, -1, -1, -1, 0, -1, -1, -1, -1, -1, -1, 0, 0, -1, -1],
      [0, 0, -1, 0, 0, 0, 0, 0, 0, -1, 0, 0, 0, 0, 0, 0, -1, -1, 0, 0],
      [-1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1],
      [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -1],
      [-1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1],
      [0, 0, -1, 0, 0, 0, 0, 0, 0, -1, 0, 0, 0, 0, 0, 0, -1, -1, 0, 0]
    ]
  }
};
