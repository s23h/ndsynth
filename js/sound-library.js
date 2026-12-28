export const SOUND_LIBRARY = [
  // ── Kicks ──────────────────────────────────────────────
  { category: 'Kicks', name: 'Kick', color: '#e85d75', prob: 100, ghostEnabled: false,
    layers: [
      { type: 'osc', wave: 'sine', freq: 160, freqEnd: 40, freqDecay: 0.12, attack: 0, decay: 0.5, gain: 0.9 },
      { type: 'noise', filter: 'highpass', filterFreq: 3500, filterQ: 1, decay: 0.015, gain: 0.7 },
      { type: 'osc', wave: 'triangle', freq: 300, freqEnd: 80, freqDecay: 0.03, attack: 0, decay: 0.08, gain: 0.35 },
      { type: 'osc', wave: 'sine', freq: 55, freqEnd: 45, freqDecay: 0.15, attack: 0, decay: 0.4, gain: 0.3 }
    ] },
  { category: 'Kicks', name: 'Deep Kick', color: '#c94060', prob: 100, ghostEnabled: false,
    layers: [
      { type: 'osc', wave: 'sine', freq: 120, freqEnd: 30, freqDecay: 0.18, attack: 0, decay: 0.7, gain: 0.95 },
      { type: 'noise', filter: 'highpass', filterFreq: 2500, filterQ: 0.8, decay: 0.01, gain: 0.5 },
      { type: 'osc', wave: 'sine', freq: 45, freqEnd: 28, freqDecay: 0.2, attack: 0, decay: 0.6, gain: 0.4 }
    ] },
  { category: 'Kicks', name: 'Tight Kick', color: '#ff6b8a', prob: 100, ghostEnabled: false,
    layers: [
      { type: 'osc', wave: 'sine', freq: 200, freqEnd: 55, freqDecay: 0.08, attack: 0, decay: 0.25, gain: 0.85 },
      { type: 'noise', filter: 'highpass', filterFreq: 5000, filterQ: 1.5, decay: 0.01, gain: 0.8 },
      { type: 'osc', wave: 'triangle', freq: 400, freqEnd: 100, freqDecay: 0.02, attack: 0, decay: 0.04, gain: 0.4 }
    ] },

  // ── Snares ─────────────────────────────────────────────
  { category: 'Snares', name: 'Snare', color: '#5bc0be', prob: 100, ghostEnabled: true,
    layers: [
      { type: 'osc', wave: 'triangle', freq: 200, freqEnd: 110, freqDecay: 0.04, attack: 0, decay: 0.12, gain: 0.5 },
      { type: 'noise', filter: 'highpass', filterFreq: 4000, filterQ: 1, decay: 0.03, gain: 0.6 },
      { type: 'noise', filter: 'bandpass', filterFreq: 2500, filterQ: 2.5, decay: 0.18, gain: 0.45 },
      { type: 'noise', filter: 'bandpass', filterFreq: 800, filterQ: 1, decay: 0.1, gain: 0.25 }
    ] },
  { category: 'Snares', name: 'Rim Snare', color: '#4da8a6', prob: 100, ghostEnabled: true,
    layers: [
      { type: 'osc', wave: 'triangle', freq: 280, freqEnd: 160, freqDecay: 0.03, attack: 0, decay: 0.06, gain: 0.6 },
      { type: 'noise', filter: 'highpass', filterFreq: 6000, filterQ: 2, decay: 0.02, gain: 0.5 },
      { type: 'osc', wave: 'sine', freq: 450, freqEnd: 200, freqDecay: 0.02, attack: 0, decay: 0.04, gain: 0.35 }
    ] },
  { category: 'Snares', name: 'Tight Snare', color: '#78d6d4', prob: 100, ghostEnabled: true,
    layers: [
      { type: 'osc', wave: 'triangle', freq: 240, freqEnd: 130, freqDecay: 0.03, attack: 0, decay: 0.08, gain: 0.55 },
      { type: 'noise', filter: 'highpass', filterFreq: 5000, filterQ: 1.2, decay: 0.04, gain: 0.65 },
      { type: 'noise', filter: 'bandpass', filterFreq: 3000, filterQ: 3, decay: 0.08, gain: 0.35 }
    ] },

  // ── Hats ───────────────────────────────────────────────
  { category: 'Hats', name: 'Closed Hat', color: '#f4d35e', prob: 100, ghostEnabled: true, chokeGroup: 'hats',
    layers: [
      { type: 'noise', filter: 'bandpass', filterFreq: 6500, filterQ: 5, decay: 0.04, gain: 0.2 },
      { type: 'noise', filter: 'bandpass', filterFreq: 9500, filterQ: 4, decay: 0.035, gain: 0.18 },
      { type: 'noise', filter: 'highpass', filterFreq: 10000, filterQ: 1, decay: 0.055, gain: 0.22 }
    ] },
  { category: 'Hats', name: 'Open Hat', color: '#f4a83e', prob: 100, ghostEnabled: true, chokeGroup: 'hats',
    layers: [
      { type: 'noise', filter: 'bandpass', filterFreq: 6500, filterQ: 5, decay: 0.35, gain: 0.2 },
      { type: 'noise', filter: 'bandpass', filterFreq: 9500, filterQ: 4, decay: 0.3, gain: 0.18 },
      { type: 'noise', filter: 'highpass', filterFreq: 10000, filterQ: 1, decay: 0.4, gain: 0.22 }
    ] },
  { category: 'Hats', name: 'Pedal Hat', color: '#e8c044', prob: 100, ghostEnabled: true, chokeGroup: 'hats',
    layers: [
      { type: 'noise', filter: 'bandpass', filterFreq: 5500, filterQ: 4, decay: 0.06, gain: 0.15 },
      { type: 'noise', filter: 'highpass', filterFreq: 8000, filterQ: 1.5, decay: 0.08, gain: 0.18 },
      { type: 'osc', wave: 'square', freq: 350, freqEnd: 200, freqDecay: 0.01, attack: 0, decay: 0.02, gain: 0.08 }
    ] },

  // ── Cymbals ────────────────────────────────────────────
  { category: 'Cymbals', name: 'Ride', color: '#d4c76a', prob: 100, ghostEnabled: true,
    layers: [
      // Stick "ping" - inharmonic metallic partials for bell-like attack
      { type: 'osc', wave: 'square', freq: 865, freqEnd: 860, freqDecay: 0.1, attack: 0, decay: 0.6, gain: 0.08 },
      { type: 'osc', wave: 'square', freq: 1285, freqEnd: 1275, freqDecay: 0.08, attack: 0, decay: 0.45, gain: 0.06 },
      { type: 'osc', wave: 'square', freq: 1670, freqEnd: 1660, freqDecay: 0.06, attack: 0, decay: 0.35, gain: 0.04 },
      // Stick transient click
      { type: 'noise', filter: 'bandpass', filterFreq: 8500, filterQ: 3, decay: 0.008, gain: 0.35 },
      // Mid shimmer wash
      { type: 'noise', filter: 'bandpass', filterFreq: 5500, filterQ: 2, decay: 0.8, gain: 0.08 },
      // High shimmer sustain
      { type: 'noise', filter: 'bandpass', filterFreq: 9000, filterQ: 2.5, decay: 1.0, gain: 0.06 },
      // Air / presence
      { type: 'noise', filter: 'highpass', filterFreq: 11000, filterQ: 0.7, decay: 0.7, gain: 0.05 }
    ] },
  { category: 'Cymbals', name: 'Crash', color: '#bfb24e', prob: 100, ghostEnabled: false,
    layers: [
      // Bright initial burst - wide spectrum explosion
      { type: 'noise', filter: 'highpass', filterFreq: 4000, filterQ: 0.5, decay: 0.012, gain: 0.6 },
      // Low-mid body wash
      { type: 'noise', filter: 'bandpass', filterFreq: 3000, filterQ: 0.8, attack: 0.005, decay: 1.8, gain: 0.15 },
      // Mid shimmer
      { type: 'noise', filter: 'bandpass', filterFreq: 5500, filterQ: 1.5, attack: 0.002, decay: 1.5, gain: 0.12 },
      // High sizzle
      { type: 'noise', filter: 'bandpass', filterFreq: 8500, filterQ: 2, attack: 0.001, decay: 1.2, gain: 0.1 },
      // Ultra-high air
      { type: 'noise', filter: 'highpass', filterFreq: 12000, filterQ: 0.5, decay: 0.9, gain: 0.07 },
      // Metallic tonal hint (inharmonic)
      { type: 'osc', wave: 'square', freq: 610, freqEnd: 600, freqDecay: 0.15, attack: 0, decay: 0.5, gain: 0.03 },
      { type: 'osc', wave: 'square', freq: 955, freqEnd: 940, freqDecay: 0.12, attack: 0, decay: 0.4, gain: 0.02 }
    ] },

  // ── Claps ──────────────────────────────────────────────
  { category: 'Claps', name: 'Clap', color: '#9b5de5', prob: 100, ghostEnabled: false,
    layers: [
      { type: 'noise', filter: 'bandpass', filterFreq: 1500, filterQ: 0.7, decay: 0.12, gain: 0.5, count: 3, burstSpacing: 0.01, burstJitter: 0.004 },
      { type: 'noise', filter: 'bandpass', filterFreq: 1200, filterQ: 1.5, attack: 0.04, decay: 0.25, gain: 0.2 }
    ] },
  { category: 'Claps', name: 'Snap', color: '#b47ef0', prob: 100, ghostEnabled: false,
    layers: [
      // Sharp initial pop - the finger release
      { type: 'noise', filter: 'bandpass', filterFreq: 3200, filterQ: 4, decay: 0.015, gain: 0.55 },
      // Resonant mid body - the cupped-hand cavity resonance
      { type: 'noise', filter: 'bandpass', filterFreq: 1800, filterQ: 5, decay: 0.045, gain: 0.35 },
      // Pitched transient - sharp downward sweep
      { type: 'osc', wave: 'sine', freq: 3500, freqEnd: 1200, freqDecay: 0.006, attack: 0, decay: 0.025, gain: 0.3 },
      // High frequency brightness
      { type: 'noise', filter: 'highpass', filterFreq: 7000, filterQ: 1.5, decay: 0.01, gain: 0.2 },
      // Sub-click for weight
      { type: 'osc', wave: 'triangle', freq: 600, freqEnd: 300, freqDecay: 0.005, attack: 0, decay: 0.02, gain: 0.15 }
    ] },

  // ── Percussion ─────────────────────────────────────────
  { category: 'Percussion', name: 'Cowbell', color: '#f77f00', prob: 100, ghostEnabled: false,
    layers: [
      // 808 cowbell: two square waves at ~545Hz and ~800Hz (ratio ~1.47:1 for metallic beating)
      { type: 'osc', wave: 'square', freq: 800, freqEnd: 800, freqDecay: 0.01, attack: 0, decay: 0.45, gain: 0.22 },
      { type: 'osc', wave: 'square', freq: 545, freqEnd: 545, freqDecay: 0.01, attack: 0, decay: 0.5, gain: 0.22 },
      // Third partial for complexity - another inharmonic partial
      { type: 'osc', wave: 'square', freq: 1130, freqEnd: 1125, freqDecay: 0.02, attack: 0, decay: 0.25, gain: 0.08 },
      // Bandpass filter on noise to add the "clank" transient
      { type: 'noise', filter: 'bandpass', filterFreq: 2800, filterQ: 6, decay: 0.006, gain: 0.3 },
      // Shape the metallic quality with narrow noise around the fundamental
      { type: 'noise', filter: 'bandpass', filterFreq: 800, filterQ: 10, decay: 0.08, gain: 0.06 }
    ] },
  { category: 'Percussion', name: 'Clave', color: '#ff9933', prob: 100, ghostEnabled: false,
    layers: [
      // Primary resonance - sharp wooden tone, very tight decay
      { type: 'osc', wave: 'sine', freq: 2500, freqEnd: 2450, freqDecay: 0.008, attack: 0, decay: 0.06, gain: 0.5 },
      // Second resonance - slightly inharmonic for woody character
      { type: 'osc', wave: 'sine', freq: 3750, freqEnd: 3680, freqDecay: 0.005, attack: 0, decay: 0.035, gain: 0.2 },
      // Third partial - adds the "hollow" body
      { type: 'osc', wave: 'triangle', freq: 1800, freqEnd: 1780, freqDecay: 0.006, attack: 0, decay: 0.04, gain: 0.15 },
      // Wood impact click - very short, bright
      { type: 'noise', filter: 'bandpass', filterFreq: 5000, filterQ: 4, decay: 0.003, gain: 0.45 },
      // Low thunk for body
      { type: 'noise', filter: 'bandpass', filterFreq: 1500, filterQ: 6, decay: 0.005, gain: 0.1 }
    ] },
  { category: 'Percussion', name: 'Rimshot', color: '#e06c00', prob: 100, ghostEnabled: false,
    layers: [
      // Sharp attack crack - broadband transient
      { type: 'noise', filter: 'highpass', filterFreq: 5000, filterQ: 1, decay: 0.008, gain: 0.7 },
      // Rim "ping" - the metallic ring of the rim
      { type: 'osc', wave: 'triangle', freq: 1700, freqEnd: 1500, freqDecay: 0.015, attack: 0, decay: 0.06, gain: 0.35 },
      // Shell body tone - downward pitch sweep
      { type: 'osc', wave: 'sine', freq: 450, freqEnd: 180, freqDecay: 0.015, attack: 0, decay: 0.07, gain: 0.45 },
      // Upper harmonic ring
      { type: 'osc', wave: 'sine', freq: 2800, freqEnd: 2600, freqDecay: 0.01, attack: 0, decay: 0.035, gain: 0.15 },
      // Mid crack noise
      { type: 'noise', filter: 'bandpass', filterFreq: 3500, filterQ: 2, decay: 0.015, gain: 0.35 },
      // Stick contact noise
      { type: 'noise', filter: 'bandpass', filterFreq: 8000, filterQ: 3, decay: 0.004, gain: 0.25 }
    ] },
  { category: 'Percussion', name: 'Shaker', color: '#06d6a0', prob: 100, ghostEnabled: true,
    layers: [
      // Initial cluster of bead impacts - rapid micro-bursts
      { type: 'noise', filter: 'bandpass', filterFreq: 7500, filterQ: 2.5, decay: 0.018, gain: 0.2, count: 5, burstSpacing: 0.006, burstJitter: 0.003 },
      // High sizzle layer - secondary bead rattle
      { type: 'noise', filter: 'bandpass', filterFreq: 11000, filterQ: 3, decay: 0.015, gain: 0.12, count: 4, burstSpacing: 0.008, burstJitter: 0.004 },
      // Body resonance of the shaker shell
      { type: 'noise', filter: 'bandpass', filterFreq: 4500, filterQ: 1.5, decay: 0.04, gain: 0.1 },
      // Air / presence
      { type: 'noise', filter: 'highpass', filterFreq: 13000, filterQ: 0.5, decay: 0.025, gain: 0.08 },
      // Low "thud" of the shake motion
      { type: 'noise', filter: 'bandpass', filterFreq: 2000, filterQ: 2, decay: 0.012, gain: 0.06 }
    ] },
  { category: 'Percussion', name: 'Tambourine', color: '#0ec990', prob: 100, ghostEnabled: true,
    layers: [
      // Jingle rattle - multiple metal disc impacts
      { type: 'noise', filter: 'bandpass', filterFreq: 6800, filterQ: 4, decay: 0.08, gain: 0.18, count: 4, burstSpacing: 0.005, burstJitter: 0.002 },
      // High jingle shimmer
      { type: 'noise', filter: 'bandpass', filterFreq: 10500, filterQ: 5, decay: 0.1, gain: 0.12, count: 3, burstSpacing: 0.007, burstJitter: 0.003 },
      // Metal disc tonal ring (inharmonic)
      { type: 'osc', wave: 'square', freq: 7200, freqEnd: 7100, freqDecay: 0.05, attack: 0, decay: 0.12, gain: 0.03 },
      { type: 'osc', wave: 'square', freq: 5300, freqEnd: 5250, freqDecay: 0.04, attack: 0, decay: 0.1, gain: 0.03 },
      // Sustaining shimmer tail
      { type: 'noise', filter: 'highpass', filterFreq: 8500, filterQ: 1, decay: 0.18, gain: 0.1 },
      // Hand slap transient on the head
      { type: 'noise', filter: 'bandpass', filterFreq: 3000, filterQ: 1, decay: 0.008, gain: 0.2 }
    ] },
  { category: 'Percussion', name: 'Woodblock', color: '#118ab2', prob: 100, ghostEnabled: false,
    layers: [
      // Hollow body resonance - the primary "tok" tone
      { type: 'osc', wave: 'sine', freq: 880, freqEnd: 850, freqDecay: 0.015, attack: 0, decay: 0.08, gain: 0.45 },
      // Second harmonic - slightly inharmonic for wood character
      { type: 'osc', wave: 'sine', freq: 1470, freqEnd: 1430, freqDecay: 0.01, attack: 0, decay: 0.05, gain: 0.2 },
      // Third partial - high ring
      { type: 'osc', wave: 'triangle', freq: 2100, freqEnd: 2050, freqDecay: 0.008, attack: 0, decay: 0.03, gain: 0.1 },
      // Stick impact crack
      { type: 'noise', filter: 'bandpass', filterFreq: 4500, filterQ: 3, decay: 0.004, gain: 0.4 },
      // Body cavity resonance (narrow bandpass adds "hollow" quality)
      { type: 'noise', filter: 'bandpass', filterFreq: 900, filterQ: 12, decay: 0.025, gain: 0.1 },
      // Upper wood "crack" detail
      { type: 'noise', filter: 'bandpass', filterFreq: 7000, filterQ: 2, decay: 0.003, gain: 0.15 }
    ] },
  { category: 'Percussion', name: 'Bell', color: '#1a9fc8', prob: 100, ghostEnabled: false,
    layers: [
      // Fundamental - the core pitch
      { type: 'osc', wave: 'sine', freq: 700, freqEnd: 698, freqDecay: 0.5, attack: 0, decay: 1.5, gain: 0.3 },
      // Minor third partial (ratio ~2.4:1) - gives bell its character
      { type: 'osc', wave: 'sine', freq: 1680, freqEnd: 1672, freqDecay: 0.4, attack: 0, decay: 1.1, gain: 0.18 },
      // Fifth partial (ratio ~3:1) - reinforces ring
      { type: 'osc', wave: 'sine', freq: 2100, freqEnd: 2090, freqDecay: 0.35, attack: 0, decay: 0.8, gain: 0.1 },
      // Upper partials - inharmonic for metallic quality (ratio ~4.2:1)
      { type: 'osc', wave: 'sine', freq: 2940, freqEnd: 2920, freqDecay: 0.25, attack: 0, decay: 0.6, gain: 0.06 },
      // High shimmer partial (ratio ~5.4:1)
      { type: 'osc', wave: 'sine', freq: 3780, freqEnd: 3750, freqDecay: 0.2, attack: 0, decay: 0.4, gain: 0.035 },
      // Strike transient
      { type: 'noise', filter: 'bandpass', filterFreq: 6000, filterQ: 3, decay: 0.005, gain: 0.3 },
      // Metallic sheen
      { type: 'noise', filter: 'bandpass', filterFreq: 3000, filterQ: 8, decay: 0.15, gain: 0.04 }
    ] },
  { category: 'Percussion', name: 'Conga Hi', color: '#ef476f', prob: 100, ghostEnabled: false,
    layers: [
      { type: 'osc', wave: 'sine', freq: 340, freqEnd: 200, freqDecay: 0.08, attack: 0, decay: 0.15, gain: 0.6 },
      { type: 'noise', filter: 'bandpass', filterFreq: 2500, filterQ: 1.5, decay: 0.015, gain: 0.3 },
      { type: 'osc', wave: 'sine', freq: 510, freqEnd: 300, freqDecay: 0.06, attack: 0, decay: 0.1, gain: 0.15 }
    ] },
  { category: 'Percussion', name: 'Conga Lo', color: '#d13a5e', prob: 100, ghostEnabled: false,
    layers: [
      { type: 'osc', wave: 'sine', freq: 220, freqEnd: 120, freqDecay: 0.1, attack: 0, decay: 0.22, gain: 0.65 },
      { type: 'noise', filter: 'bandpass', filterFreq: 2000, filterQ: 1, decay: 0.015, gain: 0.25 },
      { type: 'osc', wave: 'sine', freq: 330, freqEnd: 180, freqDecay: 0.08, attack: 0, decay: 0.15, gain: 0.15 }
    ] },

  // ── Bass ───────────────────────────────────────────────
  // Reese: detuned saws beating against each other over a clean sine sub.
  // The saws sit an octave up so the line still reads on phone speakers.
  { category: 'Bass', name: 'Reese Lo', color: '#7b6cf6', prob: 100, ghostEnabled: false,
    layers: [
      { type: 'osc', wave: 'sine', freq: 43.65, freqEnd: 43.65, freqDecay: 0.1, attack: 0.008, decay: 0.75, gain: 0.5 },
      { type: 'osc', wave: 'sawtooth', freq: 86.6, freqEnd: 86.6, freqDecay: 0.1, attack: 0.008, decay: 0.6, gain: 0.1 },
      { type: 'osc', wave: 'sawtooth', freq: 88.1, freqEnd: 88.1, freqDecay: 0.1, attack: 0.008, decay: 0.6, gain: 0.1 }
    ] },
  { category: 'Bass', name: 'Reese Hi', color: '#a99bff', prob: 100, ghostEnabled: false,
    layers: [
      { type: 'osc', wave: 'sine', freq: 51.91, freqEnd: 51.91, freqDecay: 0.1, attack: 0.008, decay: 0.4, gain: 0.5 },
      { type: 'osc', wave: 'sawtooth', freq: 103.0, freqEnd: 103.0, freqDecay: 0.1, attack: 0.008, decay: 0.35, gain: 0.1 },
      { type: 'osc', wave: 'sawtooth', freq: 104.7, freqEnd: 104.7, freqDecay: 0.1, attack: 0.008, decay: 0.35, gain: 0.1 }
    ] }
];
