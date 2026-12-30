// Pure Web Audio synthesis, effects rack, piano voice, and offline drum renderer.
// Zero DOM / window / localStorage dependencies; safe for live AudioContext or OfflineAudioContext.

export function createNoiseBuffer(ctx, durationSec = 2) {
  const length = Math.max(1, Math.floor(ctx.sampleRate * durationSec));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
  return buffer;
}

export function makeTanhCurve(amount, samples = 8192) {
  const curve = new Float32Array(samples);
  if (amount <= 0) {
    for (let i = 0; i < samples; i++) curve[i] = (2 * i / samples) - 1;
    return curve;
  }
  for (let i = 0; i < samples; i++) {
    const x = (2 * i / samples) - 1;
    curve[i] = Math.tanh(amount * x);
  }
  return curve;
}

export async function createReverbIR(sampleRate, duration = 1.5, filterFreq = 4000) {
  const length = Math.max(1, Math.floor(sampleRate * duration));
  const offline = new OfflineAudioContext(1, length, sampleRate);

  const buffer = offline.createBuffer(1, length, sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, 2);
  }

  const src = offline.createBufferSource();
  src.buffer = buffer;
  const lp = offline.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = filterFreq;
  src.connect(lp);
  lp.connect(offline.destination);
  src.start();

  return await offline.startRendering();
}

export function createEffectsRack(ctx, destination, opts = {}) {
  let saturationAmount = opts.saturation ?? 1.5;
  let reverbLevel = opts.reverb ?? 0.15;
  let irBuffer = opts.irBuffer ?? null;
  let disposed = false;

  const dryBus = ctx.createGain();
  dryBus.gain.value = 1.0;

  let reverbSend = ctx.createGain();
  reverbSend.gain.value = reverbLevel;

  let convolver = null;
  let reverbReturn = ctx.createGain();
  reverbReturn.gain.value = 1.0;

  const masterMix = ctx.createGain();
  masterMix.gain.value = 1.0;

  const waveshaper = ctx.createWaveShaper();
  waveshaper.curve = makeTanhCurve(saturationAmount);
  waveshaper.oversample = '4x';

  const compressor = ctx.createDynamicsCompressor();
  compressor.threshold.value = -6;
  compressor.ratio.value = 4;

  const output = ctx.createGain();
  output.gain.value = 1.0;

  // Dry chain is live immediately; reverb branch connects as soon as IR is ready
  dryBus.connect(masterMix);
  masterMix.connect(waveshaper);
  waveshaper.connect(compressor);
  compressor.connect(output);
  if (destination) output.connect(destination);

  function attachConvolver(ir) {
    if (disposed) return;
    irBuffer = ir;
    const conv = ctx.createConvolver();
    conv.buffer = ir;
    reverbSend.connect(conv);
    conv.connect(reverbReturn);
    reverbReturn.connect(masterMix);
    convolver = conv;
  }

  let ready;
  if (irBuffer) {
    attachConvolver(irBuffer);
    ready = Promise.resolve();
  } else if (opts.reverbEnabled === false) {
    ready = Promise.resolve();
  } else {
    ready = createReverbIR(ctx.sampleRate)
      .then(attachConvolver)
      .catch(() => {});
  }

  function setSaturation(amount) {
    saturationAmount = Math.max(0, Number(amount) || 0);
    waveshaper.curve = makeTanhCurve(saturationAmount);
  }

  function setReverbLevel(level) {
    reverbLevel = Math.max(0, Number(level) || 0);
    reverbSend.gain.value = reverbLevel;
  }

  // Cut any lingering reverb tail cleanly in fadeSec while staying immediately ready for new hits
  function flush(fadeSec = 0.005) {
    if (disposed) return;
    const now = ctx.currentTime;
    const fade = Math.max(0.001, fadeSec);

    const oldSend = reverbSend;
    const oldConv = convolver;
    const oldRet = reverbReturn;

    try {
      oldRet.gain.cancelScheduledValues(now);
      oldRet.gain.setValueAtTime(oldRet.gain.value, now);
      oldRet.gain.linearRampToValueAtTime(0, now + fade);
    } catch { /* ignore */ }

    reverbSend = ctx.createGain();
    reverbSend.gain.value = reverbLevel;
    reverbReturn = ctx.createGain();
    reverbReturn.gain.value = 1.0;
    convolver = null;
    if (irBuffer) {
      attachConvolver(irBuffer);
    }

    const cleanupMs = Math.ceil((fade + 0.02) * 1000);
    if (typeof setTimeout === 'function') {
      setTimeout(() => {
        try { oldSend.disconnect(); } catch { /* ignore */ }
        try { if (oldConv) oldConv.disconnect(); } catch { /* ignore */ }
        try { oldRet.disconnect(); } catch { /* ignore */ }
      }, cleanupMs);
    }
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    for (const node of [dryBus, reverbSend, convolver, reverbReturn, masterMix, waveshaper, compressor, output]) {
      if (node) {
        try { node.disconnect(); } catch { /* ignore */ }
      }
    }
  }

  return {
    output,
    ready,
    getDryBus: () => dryBus,
    getReverbSend: () => reverbSend,
    getSaturation: () => saturationAmount,
    getReverbLevel: () => reverbLevel,
    setSaturation,
    setReverbLevel,
    flush,
    dispose,
  };
}

export function midiToFreq(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export function createVoiceSynth(ctx, noiseBuffer, routing) {
  // Choke group tracking: groupName -> Set<{ gain: GainNode, source: AudioScheduledSourceNode }>
  const chokeGroups = new Map();
  // Active drum voices for instant panic cut
  const activeVoices = new Set();

  // Electric piano voice bus (clean path into engine output, bypassing drum drive)
  const pianoGain = ctx.createGain();
  pianoGain.gain.value = 0.7;
  const pianoDest = routing.getPianoDestination ? routing.getPianoDestination() : (routing.getDryBus() || ctx.destination);
  if (pianoDest) pianoGain.connect(pianoDest);
  const pianoVoice = { attack: 0.005, release: 0.4 };
  const activeNotes = new Map();

  function trackVoice(source, gain, chokeGroupName) {
    const entry = { source, gain, group: chokeGroupName || null };
    activeVoices.add(entry);
    if (chokeGroupName) {
      let grp = chokeGroups.get(chokeGroupName);
      if (!grp) {
        grp = new Set();
        chokeGroups.set(chokeGroupName, grp);
      }
      grp.add(entry);
    }
    source.onended = () => {
      activeVoices.delete(entry);
      if (entry.group) {
        const grp = chokeGroups.get(entry.group);
        if (grp) grp.delete(entry);
      }
      try { gain.disconnect(); } catch { /* ignore */ }
    };
  }

  function choke(groupName, time) {
    if (!groupName) return;
    const active = chokeGroups.get(groupName);
    if (!active || active.size === 0) return;
    for (const entry of active) {
      try {
        entry.gain.gain.cancelScheduledValues(time);
        entry.gain.gain.setValueAtTime(entry.gain.gain.value, time);
        entry.gain.gain.linearRampToValueAtTime(0, time + 0.005);
        entry.source.stop(time + 0.007);
      } catch { /* node may already be stopped */ }
    }
    active.clear();
  }

  function connectVoice(gainNode) {
    const dryBus = routing.getDryBus ? routing.getDryBus() : null;
    const reverbSend = routing.getReverbSend ? routing.getReverbSend() : null;
    if (dryBus) {
      gainNode.connect(dryBus);
      if (reverbSend) gainNode.connect(reverbSend);
    } else if (routing.getFallbackDestination) {
      const fb = routing.getFallbackDestination();
      if (fb) gainNode.connect(fb);
    } else {
      gainNode.connect(ctx.destination);
    }
  }

  function playOsc(l, time, velocity, toneOffset, chokeGroupName) {
    const scaledGain = (l.gain || 0) * velocity;
    if (scaledGain <= 0.0001) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = l.wave || 'sine';
    const freq = Math.max(1, (l.freq || 100) * (1 + toneOffset * 0.05));
    const freqEnd = l.freqEnd ? Math.max(1, l.freqEnd * (1 + toneOffset * 0.05)) : null;

    osc.frequency.setValueAtTime(freq, time);
    if (freqEnd && l.freqDecay > 0) {
      osc.frequency.exponentialRampToValueAtTime(freqEnd, time + l.freqDecay);
    }

    const attackTime = Math.max(0, l.attack || 0);
    const decayTime = Math.max(0.001, l.decay || 0.05);

    if (attackTime > 0) {
      gain.gain.setValueAtTime(0.001, time);
      gain.gain.linearRampToValueAtTime(scaledGain, time + attackTime);
      gain.gain.exponentialRampToValueAtTime(0.001, time + attackTime + decayTime);
    } else {
      gain.gain.setValueAtTime(scaledGain, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + decayTime);
    }

    osc.connect(gain);
    connectVoice(gain);
    trackVoice(osc, gain, chokeGroupName);

    const totalDur = attackTime + decayTime + 0.01;
    osc.start(time);
    osc.stop(time + totalDur);
  }

  function playNoise(l, time, velocity, toneOffset, chokeGroupName) {
    const scaledGain = (l.gain || 0) * velocity;
    if (scaledGain <= 0.0001) return;

    const burstCount = Math.max(1, l.count || 1);
    const burstSpacing = l.burstSpacing || 0.01;
    const attackTime = Math.max(0, l.attack || 0);
    const decayTime = Math.max(0.001, l.decay || 0.05);
    const totalDur = attackTime + decayTime + 0.01;

    for (let b = 0; b < burstCount; b++) {
      const jitter = l.burstJitter ? (Math.random() - 0.5) * 2 * l.burstJitter : 0;
      const offset = b * burstSpacing + jitter;
      const t = time + Math.max(0, offset);

      const src = ctx.createBufferSource();
      const gain = ctx.createGain();
      const filter = ctx.createBiquadFilter();

      src.buffer = noiseBuffer;
      filter.type = l.filter || 'highpass';
      filter.frequency.value = Math.max(20, (l.filterFreq || 1000) * (1 + toneOffset * 0.1));
      filter.Q.value = l.filterQ || 1;

      if (attackTime > 0) {
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(scaledGain, t + attackTime);
        gain.gain.exponentialRampToValueAtTime(0.001, t + attackTime + decayTime);
      } else {
        gain.gain.setValueAtTime(scaledGain, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + decayTime);
      }

      src.connect(filter);
      filter.connect(gain);
      connectVoice(gain);
      trackVoice(src, gain, chokeGroupName);

      src.start(t, 0, Math.min(totalDur, noiseBuffer.duration));
      src.stop(t + totalDur);
    }
  }

  function playDrum(drum, time, velocity = 1.0, toneOffset = 0) {
    if (!drum || !drum.layers) return;
    const t = Math.max(ctx.currentTime, time ?? ctx.currentTime);
    if (drum.chokeGroup) choke(drum.chokeGroup, t);

    for (const layer of drum.layers) {
      if (layer.type === 'osc') {
        playOsc(layer, t, velocity, toneOffset, drum.chokeGroup);
      } else {
        playNoise(layer, t, velocity, toneOffset, drum.chokeGroup);
      }
    }
  }

  function triggerNote(midiNote, opts = {}) {
    const key = opts.id !== undefined ? opts.id : midiNote;
    if (activeNotes.has(key)) releaseNote(key, { time: opts.time });

    const now = Math.max(ctx.currentTime, opts.time ?? ctx.currentTime);
    const vel = Math.max(0.01, Math.min(1, opts.velocity ?? 1.0));
    const freq = midiToFreq(midiNote);
    const freqRatio = Math.min(freq / 261.63, 4);
    const decayTime = Math.max(0.8, 3.0 - freqRatio * 0.6);

    const noteGain = ctx.createGain();
    noteGain.gain.setValueAtTime(0.001, now);
    noteGain.gain.linearRampToValueAtTime(0.5 * vel, now + pianoVoice.attack);
    noteGain.gain.exponentialRampToValueAtTime(Math.max(0.001, 0.3 * vel), now + 0.08);
    noteGain.gain.exponentialRampToValueAtTime(Math.max(0.001, 0.15 * vel), now + decayTime);
    noteGain.connect(pianoGain);

    const nodes = [];

    // Fundamental
    const osc1 = ctx.createOscillator();
    const g1 = ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.value = freq;
    g1.gain.value = 0.6;
    osc1.connect(g1);
    g1.connect(noteGain);
    osc1.start(now);
    nodes.push(osc1);

    // Detuned pair
    const osc2 = ctx.createOscillator();
    const g2 = ctx.createGain();
    osc2.type = 'sine';
    osc2.frequency.value = freq * 1.001;
    g2.gain.value = 0.35;
    osc2.connect(g2);
    g2.connect(noteGain);
    osc2.start(now);
    nodes.push(osc2);

    // 2nd harmonic
    const osc3 = ctx.createOscillator();
    const g3 = ctx.createGain();
    osc3.type = 'sine';
    osc3.frequency.value = freq * 2;
    g3.gain.setValueAtTime(0.2, now);
    g3.gain.exponentialRampToValueAtTime(0.01, now + decayTime * 0.4);
    osc3.connect(g3);
    g3.connect(noteGain);
    osc3.start(now);
    nodes.push(osc3);

    // 3rd harmonic sparkle
    const osc4 = ctx.createOscillator();
    const g4 = ctx.createGain();
    osc4.type = 'sine';
    osc4.frequency.value = freq * 3;
    g4.gain.setValueAtTime(0.1, now);
    g4.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    osc4.connect(g4);
    g4.connect(noteGain);
    osc4.start(now);
    osc4.stop(now + 0.2);
    nodes.push(osc4);

    // Hammer noise
    const noiseSrc = ctx.createBufferSource();
    const noiseGainNode = ctx.createGain();
    const noiseFilt = ctx.createBiquadFilter();
    noiseSrc.buffer = noiseBuffer;
    noiseFilt.type = 'bandpass';
    noiseFilt.frequency.value = Math.min(freq * 4, 12000);
    noiseFilt.Q.value = 0.8;
    noiseGainNode.gain.setValueAtTime(0.25, now);
    noiseGainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
    noiseSrc.connect(noiseFilt);
    noiseFilt.connect(noiseGainNode);
    noiseGainNode.connect(noteGain);
    noiseSrc.start(now, 0, 0.05);
    noiseSrc.stop(now + 0.05);
    nodes.push(noiseSrc);

    activeNotes.set(key, { nodes, noteGain });
    return key;
  }

  function releaseNote(noteOrId, opts = {}) {
    const note = activeNotes.get(noteOrId);
    if (!note) return;
    activeNotes.delete(noteOrId);
    const now = Math.max(ctx.currentTime, opts.time ?? ctx.currentTime);
    const release = Math.max(0.001, opts.release ?? pianoVoice.release);
    try {
      note.noteGain.gain.cancelScheduledValues(now);
      note.noteGain.gain.setValueAtTime(Math.max(0.001, note.noteGain.gain.value), now);
      note.noteGain.gain.exponentialRampToValueAtTime(0.001, now + release);
    } catch { /* ignore */ }
    for (const n of note.nodes) {
      try { n.stop(now + release + 0.005); } catch { /* ignore */ }
    }
  }

  function panic(fadeSec = 0.005) {
    const now = ctx.currentTime;
    const fade = Math.max(0.001, fadeSec);

    for (const entry of activeVoices) {
      try {
        entry.gain.gain.cancelScheduledValues(now);
        entry.gain.gain.setValueAtTime(entry.gain.gain.value, now);
        entry.gain.gain.linearRampToValueAtTime(0, now + fade);
        entry.source.stop(now + fade + 0.002);
      } catch { /* ignore */ }
    }
    activeVoices.clear();
    chokeGroups.clear();

    for (const key of [...activeNotes.keys()]) {
      releaseNote(key, { time: now, release: fade });
    }
  }

  function dispose() {
    panic(0.002);
    try { pianoGain.disconnect(); } catch { /* ignore */ }
  }

  return {
    playDrum,
    triggerNote,
    releaseNote,
    panic,
    dispose,
  };
}

export function estimateDrumDuration(drum, opts = {}) {
  let maxDur = 0.05;
  if (drum && Array.isArray(drum.layers)) {
    for (const l of drum.layers) {
      const burstSpan = l.type === 'noise' && (l.count || 1) > 1
        ? ((l.count - 1) * (l.burstSpacing || 0.01) + (l.burstJitter || 0))
        : 0;
      const d = burstSpan + Math.max(0, l.attack || 0) + Math.max(0.001, l.decay || 0.05) + 0.03;
      if (d > maxDur) maxDur = d;
    }
  }
  const reverbTail = opts.effects && (opts.effects.reverb ?? 0) > 0 ? 1.6 : 0;
  return Math.min(10, Math.max(0.05, maxDur + reverbTail));
}

export async function renderDrum(drum, opts = {}) {
  const sampleRate = opts.sampleRate ?? 44100;
  const velocity = opts.velocity ?? 1.0;
  const toneOffset = opts.toneOffset ?? 0;
  const effectsOpt = opts.effects ?? false;
  const duration = opts.duration ?? estimateDrumDuration(drum, { effects: effectsOpt });
  const length = Math.max(1, Math.ceil(sampleRate * duration));

  const offline = new OfflineAudioContext(1, length, sampleRate);
  const noiseBuffer = createNoiseBuffer(offline, Math.max(2, duration + 0.1));

  let rack = null;
  if (effectsOpt) {
    const sat = effectsOpt === true ? 1.5 : (effectsOpt.saturation ?? 1.5);
    const rev = effectsOpt === true ? 0.15 : (effectsOpt.reverb ?? 0.15);
    const ir = rev > 0 ? await createReverbIR(sampleRate) : null;
    rack = createEffectsRack(offline, offline.destination, {
      saturation: sat,
      reverb: rev,
      irBuffer: ir,
      reverbEnabled: rev > 0,
    });
    await rack.ready;
  }

  const synth = createVoiceSynth(offline, noiseBuffer, {
    getDryBus: () => rack ? rack.getDryBus() : null,
    getReverbSend: () => rack ? rack.getReverbSend() : null,
    getFallbackDestination: () => offline.destination,
  });

  synth.playDrum(drum, 0, velocity, toneOffset);
  return await offline.startRendering();
}
