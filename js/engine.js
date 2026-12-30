// Headless ndsynth engine — zero DOM / window / localStorage side effects.
// Plug into any UI or host Web Audio graph via createNdsynthEngine({ ctx, destination }).

import { COLORS, KEY_POOL } from './constants.js';
import { SOUND_LIBRARY } from './sound-library.js';
import { DEFAULT_DRUMS, BUILTIN_PRESETS } from './drum-recipes.js';
import { humanize, ghostVelocity } from './humanizer.js';
import {
  createNoiseBuffer,
  createEffectsRack,
  createVoiceSynth,
  renderDrum,
  estimateDrumDuration,
  midiToFreq,
} from './synth-core.js';

export {
  SOUND_LIBRARY,
  DEFAULT_DRUMS,
  BUILTIN_PRESETS,
  COLORS,
  KEY_POOL,
  renderDrum,
  estimateDrumDuration,
  midiToFreq,
};

function clone(v) {
  return JSON.parse(JSON.stringify(v));
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function migrateCellValue(v) {
  if (v === true || v === 100) return -1;
  if (v === false || v === null || v === undefined) return 0;
  return Number(v) || 0;
}

function drumHumanize(drum) {
  const amt = drum.humanize || 0;
  return {
    velocityJitter: amt,
    timingJitter: amt * 0.3,
    toneJitter: amt,
  };
}

function resolveSoundTemplate(recipeOrName) {
  if (typeof recipeOrName === 'string') {
    const found = SOUND_LIBRARY.find(s => s.name === recipeOrName);
    if (!found) throw new Error(`Unknown sound library entry: ${recipeOrName}`);
    return clone(found);
  }
  if (recipeOrName && typeof recipeOrName === 'object') {
    return clone(recipeOrName);
  }
  throw new Error('Expected sound library name or drum recipe object');
}

export function normalizeStateSnapshot(saved = {}) {
  const rawDrums = (saved.drums && saved.drums.length)
    ? clone(saved.drums)
    : clone(DEFAULT_DRUMS);

  const drums = rawDrums.map((d, i) => {
    const clean = { ...d };
    delete clean.category;
    if (clean.prob === undefined) clean.prob = 100;
    if (clean.ghostEnabled === undefined) clean.ghostEnabled = false;
    if (clean.chokeGroup === undefined) clean.chokeGroup = null;
    if (clean.humanize === undefined) clean.humanize = 0;
    if (clean.ghostProb === undefined) clean.ghostProb = 0;
    if (!clean.color) clean.color = COLORS[i % COLORS.length];
    if (!Array.isArray(clean.layers)) clean.layers = [];
    return clean;
  });

  let barLength = saved.barLength
    || (saved.pattern && saved.pattern[0] ? saved.pattern[0].length : 16);
  barLength = clamp(Math.round(barLength || 16), 1, 128);

  const stepCounts = (saved.stepCounts && saved.stepCounts.length)
    ? saved.stepCounts.map(n => clamp(Math.round(n || barLength), 1, 128))
    : drums.map(() => barLength);
  while (stepCounts.length < drums.length) stepCounts.push(barLength);
  stepCounts.length = drums.length;

  barLength = Math.max(barLength, ...stepCounts);

  const pattern = drums.map((_, r) => {
    const src = (saved.pattern && saved.pattern[r]) ? saved.pattern[r] : [];
    const row = Array(barLength).fill(0);
    for (let s = 0; s < Math.min(src.length, barLength); s++) {
      row[s] = migrateCellValue(src[s]);
    }
    return row;
  });

  const bpm = clamp(Number(saved.bpm) || 95, 20, 300);
  const swing = clamp(Number(saved.swing) || 0, 0, 100);

  const humanizeState = { amount: 0, ghostProb: 0 };
  if (saved.humanize) {
    if (saved.humanize.amount !== undefined) {
      humanizeState.amount = clamp(Number(saved.humanize.amount) || 0, 0, 100);
      humanizeState.ghostProb = clamp(Number(saved.humanize.ghostProb) || 0, 0, 50);
    } else if (saved.humanize.velocityJitter !== undefined) {
      humanizeState.amount = clamp(Number(saved.humanize.velocityJitter) || 0, 0, 100);
      humanizeState.ghostProb = clamp(Number(saved.humanize.ghostNoteProb) || 0, 0, 50);
      drums.forEach(d => {
        if (d.humanize === 0) d.humanize = humanizeState.amount;
        if (d.ghostProb === 0) d.ghostProb = humanizeState.ghostProb;
      });
    }
  }

  const effects = {
    saturation: saved.effects && saved.effects.saturation !== undefined
      ? clamp(Number(saved.effects.saturation), 0, 10)
      : 1.5,
    reverb: saved.effects && saved.effects.reverb !== undefined
      ? clamp(Number(saved.effects.reverb), 0, 1)
      : 0.15,
  };

  return {
    drums,
    pattern,
    stepCounts,
    barLength,
    bpm,
    swing,
    humanize: humanizeState,
    effects,
  };
}

export function createCommunityClient(opts = {}) {
  const apiBase = (opts.apiBase || 'https://stochastic.fm/api').replace(/\/$/, '');
  const fetchImpl = opts.fetch || globalThis.fetch;

  return {
    apiBase,
    async fetchTracks(sort = 'new', limit = 50, offset = 0) {
      const res = await fetchImpl(`${apiBase}/tracks?sort=${encodeURIComponent(sort)}&limit=${limit}&offset=${offset}`);
      if (!res.ok) throw new Error('Failed to fetch tracks');
      const data = await res.json();
      return data.tracks;
    },
    async fetchTrack(id) {
      const res = await fetchImpl(`${apiBase}/tracks/${encodeURIComponent(id)}`);
      if (!res.ok) throw new Error('Failed to fetch track');
      const data = await res.json();
      return data.track;
    },
    async publishTrack(name, author, patternJson) {
      const res = await fetchImpl(`${apiBase}/tracks`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, author, pattern: patternJson }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to publish');
      return data;
    },
    async recordListen(id) {
      await fetchImpl(`${apiBase}/tracks/${encodeURIComponent(id)}/listen`, { method: 'POST' }).catch(() => {});
    },
    async vote(trackId, direction, undo = false) {
      const res = await fetchImpl(`${apiBase}/tracks/${encodeURIComponent(trackId)}/vote`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ direction, undo }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Failed to vote');
      }
      return { ok: true, undone: undo };
    },
  };
}

export function createNdsynthEngine(opts = {}) {
  const AudioCtxCtor = typeof globalThis !== 'undefined'
    ? (globalThis.AudioContext || globalThis.webkitAudioContext || null)
    : null;

  const ctx = opts.ctx !== undefined
    ? opts.ctx
    : (AudioCtxCtor ? new AudioCtxCtor() : null);

  const ownsCtx = opts.ctx === undefined && ctx !== null;
  const lookaheadSec = opts.lookaheadSec ?? 0.1;
  const scheduleIntervalMs = opts.scheduleIntervalMs ?? 5;

  let initial;
  if (opts.initialState) {
    initial = normalizeStateSnapshot(opts.initialState);
  } else if (opts.preset && BUILTIN_PRESETS[opts.preset]) {
    initial = normalizeStateSnapshot(BUILTIN_PRESETS[opts.preset]);
  } else {
    initial = normalizeStateSnapshot({});
  }

  const state = {
    drums: initial.drums,
    pattern: initial.pattern,
    stepCounts: initial.stepCounts,
    barLength: initial.barLength,
    bpm: initial.bpm,
    swing: initial.swing,
    humanize: initial.humanize,
    effects: initial.effects,
    playing: false,
    recording: false,
    currentStep: -1,
  };

  // Audio graph (optional if running pure-logic in non-WebAudio environment)
  let effectsRack = null;
  let voiceSynth = null;
  let ready = Promise.resolve();

  if (ctx) {
    const dest = opts.destination === undefined ? ctx.destination : opts.destination;
    const noiseBuffer = opts.noiseBuffer || createNoiseBuffer(ctx);
    effectsRack = createEffectsRack(ctx, dest, {
      saturation: state.effects.saturation,
      reverb: state.effects.reverb,
      reverbEnabled: opts.reverbEnabled !== false,
    });
    ready = effectsRack.ready;
    voiceSynth = createVoiceSynth(ctx, noiseBuffer, {
      getDryBus: () => effectsRack.getDryBus(),
      getReverbSend: () => effectsRack.getReverbSend(),
      getPianoDestination: () => effectsRack.output,
      getFallbackDestination: () => effectsRack.output,
    });
  }

  // Event emitter
  const listeners = {
    step: new Set(),
    trigger: new Set(),
    transport: new Set(),
    change: new Set(),
  };

  function emit(event, payload) {
    const set = listeners[event];
    if (!set || set.size === 0) return;
    for (const fn of set) {
      try { fn(payload); } catch (err) { console.error(`[ndsynth] listener error (${event}):`, err); }
    }
  }

  function on(event, fn) {
    const set = listeners[event];
    if (!set) throw new Error(`Unknown event: ${event}`);
    set.add(fn);
    return () => set.delete(fn);
  }

  // Sequencer / clock state
  let timerId = null;
  let nextStepTime = 0;
  let lastScheduledStepTime = -1;
  let lastStepDuration = 60 / state.bpm / 4;
  let lastGhost = {};
  let disposed = false;

  function stepInterval() {
    return 60 / state.bpm / 4;
  }

  function rowStepCount(row) {
    return (state.stepCounts[row] > 0) ? state.stepCounts[row] : state.barLength;
  }

  function effectiveProb(row, step) {
    if (!state.pattern[row] || step < 0 || step >= state.pattern[row].length) return 0;
    const v = state.pattern[row][step];
    if (v === 0) return 0;
    if (v === -1) return state.drums[row] ? (state.drums[row].prob ?? 100) : 100;
    return v;
  }

  function nextAvailableKey() {
    const used = new Set(state.drums.map(d => d.key).filter(Boolean));
    return KEY_POOL.find(k => !used.has(k)) || null;
  }

  function nowTime() {
    return ctx ? ctx.currentTime : 0;
  }

  function scheduleStep(step, audioTime, stepDuration) {
    const bar = Math.max(1, state.barLength);
    const globalStep = ((Math.floor(step) % bar) + bar) % bar;
    const dur = (stepDuration && stepDuration > 0) ? stepDuration : stepInterval();
    const baseTime = audioTime !== undefined ? audioTime : nowTime();

    state.currentStep = globalStep;
    lastScheduledStepTime = baseTime;
    lastStepDuration = dur;

    let time = baseTime;
    if (state.swing > 0 && globalStep % 2 === 1) {
      time += (state.swing / 100) * dur * 0.67;
    }

    const rowSteps = new Array(state.drums.length);

    for (let row = 0; row < state.drums.length; row++) {
      const drum = state.drums[row];
      const rSteps = rowStepCount(row);
      const rowStep = globalStep % rSteps;
      rowSteps[row] = rowStep;

      const eff = effectiveProb(row, rowStep);
      const h = drumHumanize(drum);
      const ghostProb = drum.ghostProb || 0;

      if (eff > 0 && Math.random() * 100 < eff) {
        const mod = humanize(h, 1.0);
        const hitTime = Math.max(0, time + mod.timingOffset);
        if (voiceSynth) voiceSynth.playDrum(drum, hitTime, mod.velocity, mod.toneOffset);
        lastGhost[row] = false;
        emit('trigger', {
          row,
          step: rowStep,
          globalStep,
          time: hitTime,
          velocity: mod.velocity,
          toneOffset: mod.toneOffset,
          ghost: false,
          source: 'seq',
          drum,
        });
      } else if (drum.ghostEnabled && ghostProb > 0 && !lastGhost[row] && Math.random() * 100 < ghostProb) {
        const mod = humanize(h, ghostVelocity());
        const hitTime = Math.max(0, time + mod.timingOffset);
        if (voiceSynth) voiceSynth.playDrum(drum, hitTime, mod.velocity, mod.toneOffset);
        lastGhost[row] = true;
        emit('trigger', {
          row,
          step: rowStep,
          globalStep,
          time: hitTime,
          velocity: mod.velocity,
          toneOffset: mod.toneOffset,
          ghost: true,
          source: 'seq',
          drum,
        });
      } else {
        lastGhost[row] = false;
      }
    }

    const stepEvent = { step: globalStep, time: baseTime, rowSteps };
    emit('step', stepEvent);
    return stepEvent;
  }

  function schedulerLoop() {
    if (!state.playing || disposed) return;
    const now = nowTime();
    // Guard against tab-backgrounding catch-up bursts
    if (nextStepTime < now - 0.25) {
      nextStepTime = now;
    }
    while (nextStepTime < now + lookaheadSec) {
      const nextStep = (state.currentStep + 1) % Math.max(1, state.barLength);
      const dur = stepInterval();
      scheduleStep(nextStep, nextStepTime, dur);
      nextStepTime += dur;
    }
    timerId = setTimeout(schedulerLoop, scheduleIntervalMs);
  }

  function play(playOpts = {}) {
    if (disposed || state.playing) return;
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    state.playing = true;
    const startStep = playOpts.startStep !== undefined ? playOpts.startStep : 0;
    state.currentStep = startStep - 1;
    nextStepTime = playOpts.atTime !== undefined ? playOpts.atTime : nowTime();
    lastGhost = {};
    emit('transport', { playing: true, recording: state.recording });
    schedulerLoop();
  }

  function stop() {
    const wasPlaying = state.playing;
    state.playing = false;
    if (timerId !== null) {
      clearTimeout(timerId);
      timerId = null;
    }
    state.currentStep = -1;
    lastGhost = {};
    if (wasPlaying) {
      emit('transport', { playing: false, recording: state.recording });
    }
  }

  function togglePlay() {
    if (state.playing) {
      stop();
    } else {
      play();
    }
    return state.playing;
  }

  function setRecording(recording) {
    const next = Boolean(recording);
    if (state.recording === next) return;
    state.recording = next;
    emit('transport', { playing: state.playing, recording: state.recording });
  }

  function setBpm(bpm) {
    const next = clamp(Number(bpm) || 95, 20, 300);
    if (state.bpm === next) return;
    state.bpm = next;
    emit('change', { kind: 'bpm' });
  }

  function setSwing(swing) {
    const next = clamp(Number(swing) || 0, 0, 100);
    if (state.swing === next) return;
    state.swing = next;
    emit('change', { kind: 'swing' });
  }

  function nearestStep(audioTime) {
    if (state.currentStep < 0) return 0;
    const now = audioTime !== undefined ? audioTime : nowTime();
    const interval = lastStepDuration > 0 ? lastStepDuration : stepInterval();
    const elapsed = lastScheduledStepTime >= 0 ? (now - lastScheduledStepTime) : 0;
    const bar = Math.max(1, state.barLength);
    if (elapsed > interval * 0.5) {
      return (state.currentStep + 1) % bar;
    }
    return state.currentStep % bar;
  }

  function recordHit(row, recOpts = {}) {
    if (row < 0 || row >= state.drums.length) return null;
    const allow = recOpts.force || (state.recording && (state.playing || recOpts.step !== undefined || lastScheduledStepTime >= 0));
    if (!allow) return null;

    const globalStep = recOpts.step !== undefined
      ? ((Math.floor(recOpts.step) % state.barLength) + state.barLength) % state.barLength
      : nearestStep(recOpts.audioTime);
    const step = globalStep % rowStepCount(row);
    const nextVal = recOpts.value !== undefined
      ? recOpts.value
      : (state.pattern[row][step] !== 0 ? 0 : -1);

    state.pattern[row][step] = nextVal;
    emit('change', { kind: 'pattern', row, step, value: nextVal });
    return { row, step, value: nextVal };
  }

  function trigger(rowOrDrum, trigOpts = {}) {
    if (disposed) return;
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    let row = -1;
    let drum = null;
    if (typeof rowOrDrum === 'number') {
      row = rowOrDrum;
      drum = state.drums[row] || null;
    } else if (rowOrDrum && typeof rowOrDrum === 'object') {
      drum = rowOrDrum;
    }
    if (!drum) return;

    const time = trigOpts.time !== undefined ? trigOpts.time : nowTime();
    const velocity = trigOpts.velocity !== undefined ? clamp(trigOpts.velocity, 0, 1) : 1.0;
    const toneOffset = trigOpts.toneOffset ?? 0;

    if (voiceSynth) {
      voiceSynth.playDrum(drum, time, velocity, toneOffset);
    }
    if (trigOpts.record && row >= 0) {
      recordHit(row, { audioTime: time });
    }
    emit('trigger', {
      row,
      step: -1,
      globalStep: state.currentStep,
      time,
      velocity,
      toneOffset,
      ghost: false,
      source: 'manual',
      drum,
    });
  }

  function triggerNote(midiNote, noteOpts = {}) {
    if (disposed || !voiceSynth) return null;
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return voiceSynth.triggerNote(midiNote, noteOpts);
  }

  function releaseNote(noteOrId, noteOpts = {}) {
    if (disposed || !voiceSynth) return;
    voiceSynth.releaseNote(noteOrId, noteOpts);
  }

  function setEffects(patch = {}) {
    let changed = false;
    if (patch.saturation !== undefined) {
      const sat = clamp(Number(patch.saturation) || 0, 0, 10);
      state.effects.saturation = sat;
      if (effectsRack) effectsRack.setSaturation(sat);
      changed = true;
    }
    if (patch.reverb !== undefined) {
      const rev = clamp(Number(patch.reverb) || 0, 0, 1);
      state.effects.reverb = rev;
      if (effectsRack) effectsRack.setReverbLevel(rev);
      changed = true;
    }
    if (changed) emit('change', { kind: 'effects' });
  }

  function panic(fadeSec = 0.005) {
    stop();
    if (voiceSynth) voiceSynth.panic(fadeSec);
    if (effectsRack) effectsRack.flush(fadeSec);
  }

  // ── Snapshot & State Mutations ────────────────────────

  function getSnapshot() {
    return {
      drums: state.drums.map(d => ({
        name: d.name,
        key: d.key ?? null,
        color: d.color,
        prob: d.prob ?? 100,
        ghostEnabled: Boolean(d.ghostEnabled),
        chokeGroup: d.chokeGroup || null,
        humanize: d.humanize || 0,
        ghostProb: d.ghostProb || 0,
        layers: clone(d.layers),
      })),
      pattern: state.pattern.map(row => [...row]),
      bpm: state.bpm,
      swing: state.swing,
      barLength: state.barLength,
      stepCounts: [...state.stepCounts],
      humanize: { ...state.humanize },
      effects: { ...state.effects },
    };
  }

  function loadState(saved) {
    const norm = normalizeStateSnapshot(saved);
    // Mutate arrays in place where practical so references stay valid
    state.drums.length = 0;
    norm.drums.forEach(d => state.drums.push(d));
    state.pattern.length = 0;
    norm.pattern.forEach(r => state.pattern.push(r));
    state.stepCounts.length = 0;
    norm.stepCounts.forEach(c => state.stepCounts.push(c));
    state.barLength = norm.barLength;
    state.bpm = norm.bpm;
    state.swing = norm.swing;
    state.humanize.amount = norm.humanize.amount;
    state.humanize.ghostProb = norm.humanize.ghostProb;
    state.effects.saturation = norm.effects.saturation;
    state.effects.reverb = norm.effects.reverb;
    if (effectsRack) {
      effectsRack.setSaturation(state.effects.saturation);
      effectsRack.setReverbLevel(state.effects.reverb);
    }
    lastGhost = {};
    emit('change', { kind: 'load' });
  }

  function listPresets() {
    return Object.keys(BUILTIN_PRESETS);
  }

  function loadPreset(name) {
    const preset = BUILTIN_PRESETS[name];
    if (!preset) return false;
    loadState(preset);
    return true;
  }

  function setCell(row, step, value) {
    if (!state.pattern[row] || step < 0 || step >= state.pattern[row].length) return;
    const v = migrateCellValue(value);
    state.pattern[row][step] = v;
    emit('change', { kind: 'pattern', row, step, value: v });
  }

  function clearPattern() {
    state.pattern.forEach(row => row.fill(0));
    emit('change', { kind: 'pattern' });
  }

  function setBarLength(len, barOpts = {}) {
    const tile = barOpts.tile !== false;
    const nextLen = clamp(Math.round(Number(len) || 16), 1, 128);
    const oldLen = state.barLength;
    state.barLength = nextLen;

    state.pattern.forEach(row => {
      if (tile && nextLen > oldLen && oldLen > 0) {
        const orig = row.slice(0, oldLen);
        for (let i = oldLen; i < nextLen; i++) {
          row[i] = orig[i % oldLen];
        }
      }
      while (row.length < nextLen) row.push(0);
      if (row.length > nextLen) row.length = nextLen;
    });
    for (let i = 0; i < state.stepCounts.length; i++) {
      state.stepCounts[i] = nextLen;
    }
    emit('change', { kind: 'barLength' });
  }

  function setRowStepCount(row, count) {
    if (row < 0 || row >= state.drums.length) return;
    const next = clamp(Math.round(Number(count) || state.barLength), 1, 128);
    state.stepCounts[row] = next;
    if (next > state.barLength) {
      state.barLength = next;
      state.pattern.forEach(r => { while (r.length < state.barLength) r.push(0); });
    }
    emit('change', { kind: 'stepCounts', row });
  }

  function addDrum(recipeOrName, addOpts = {}) {
    const drum = resolveSoundTemplate(recipeOrName);
    delete drum.category;
    drum.key = addOpts.key !== undefined ? addOpts.key : (drum.key || nextAvailableKey());
    drum.color = addOpts.color || drum.color || COLORS[state.drums.length % COLORS.length];
    if (drum.prob === undefined) drum.prob = 100;
    if (drum.ghostEnabled === undefined) drum.ghostEnabled = false;
    if (drum.chokeGroup === undefined) drum.chokeGroup = null;
    if (drum.humanize === undefined) drum.humanize = state.humanize.amount || 0;
    if (drum.ghostProb === undefined) drum.ghostProb = state.humanize.ghostProb || 0;

    state.drums.push(drum);
    state.pattern.push(Array(state.barLength).fill(0));
    state.stepCounts.push(state.barLength);
    const idx = state.drums.length - 1;
    emit('change', { kind: 'drums', row: idx });
    return idx;
  }

  function removeDrum(row) {
    if (row < 0 || row >= state.drums.length || state.drums.length <= 1) return false;
    state.drums.splice(row, 1);
    state.pattern.splice(row, 1);
    state.stepCounts.splice(row, 1);
    emit('change', { kind: 'drums', row });
    return true;
  }

  function swapDrumSound(row, recipeOrName) {
    if (row < 0 || row >= state.drums.length) return false;
    const template = resolveSoundTemplate(recipeOrName);
    const old = state.drums[row];
    state.drums[row] = {
      ...old,
      name: template.name,
      chokeGroup: template.chokeGroup ?? old.chokeGroup ?? null,
      ghostEnabled: template.ghostEnabled ?? old.ghostEnabled ?? false,
      layers: clone(template.layers),
    };
    emit('change', { kind: 'drums', row });
    return true;
  }

  function updateDrum(row, patch) {
    if (row < 0 || row >= state.drums.length || !patch) return false;
    const drum = state.drums[row];
    if (patch.layers) {
      drum.layers = clone(patch.layers);
    }
    for (const [k, v] of Object.entries(patch)) {
      if (k !== 'layers') drum[k] = v;
    }
    emit('change', { kind: 'drum', row });
    return true;
  }

  function addLayer(row, layer) {
    if (row < 0 || row >= state.drums.length || !layer) return -1;
    const layers = state.drums[row].layers;
    layers.push(clone(layer));
    emit('change', { kind: 'layer', row, layerIdx: layers.length - 1 });
    return layers.length - 1;
  }

  function updateLayer(row, layerIdx, patch) {
    const drum = state.drums[row];
    if (!drum || !drum.layers[layerIdx] || !patch) return false;
    Object.assign(drum.layers[layerIdx], patch);
    emit('change', { kind: 'layer', row, layerIdx });
    return true;
  }

  function removeLayer(row, layerIdx) {
    const drum = state.drums[row];
    if (!drum || layerIdx < 0 || layerIdx >= drum.layers.length) return false;
    drum.layers.splice(layerIdx, 1);
    emit('change', { kind: 'layer', row, layerIdx });
    return true;
  }

  function setGlobalHumanize(amount) {
    const v = clamp(Number(amount) || 0, 0, 100);
    state.humanize.amount = v;
    state.drums.forEach(d => { d.humanize = v; });
    emit('change', { kind: 'humanize' });
  }

  function setGlobalGhostProb(prob) {
    const v = clamp(Number(prob) || 0, 0, 50);
    state.humanize.ghostProb = v;
    state.drums.forEach(d => { d.ghostProb = v; });
    emit('change', { kind: 'humanize' });
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    stop();
    if (voiceSynth) voiceSynth.dispose();
    if (effectsRack) effectsRack.dispose();
    for (const set of Object.values(listeners)) set.clear();
    if (ownsCtx && ctx && typeof ctx.close === 'function') {
      ctx.close().catch(() => {});
    }
  }

  return {
    ctx,
    output: effectsRack ? effectsRack.output : null,
    ready,
    state,
    getState: () => state,
    getSnapshot,
    loadState,
    loadPreset,
    listPresets,
    effectiveProb,
    rowStepCount,
    play,
    stop,
    togglePlay,
    setRecording,
    setBpm,
    setSwing,
    scheduleStep,
    recordHit,
    trigger,
    triggerNote,
    releaseNote,
    setEffects,
    panic,
    setCell,
    clearPattern,
    setBarLength,
    setRowStepCount,
    addDrum,
    removeDrum,
    swapDrumSound,
    updateDrum,
    addLayer,
    updateLayer,
    removeLayer,
    setGlobalHumanize,
    setGlobalGhostProb,
    on,
    dispose,
  };
}
