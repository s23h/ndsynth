import { ctx, noiseBuffer } from './audio-context.js';
import { getDryBus, getReverbSend } from './effects.js';

// Choke group tracking: groupName → [{ gain: GainNode }]
const chokeGroups = new Map();

function choke(groupName, time) {
  if (!groupName) return;
  const active = chokeGroups.get(groupName);
  if (active) {
    for (const node of active) {
      try {
        node.gain.gain.cancelScheduledValues(time);
        node.gain.gain.setValueAtTime(node.gain.gain.value, time);
        node.gain.gain.linearRampToValueAtTime(0, time + 0.005);
      } catch (e) { /* node may have been GC'd */ }
    }
  }
  chokeGroups.set(groupName, []);
}

function registerChoke(groupName, gainNode) {
  if (!groupName) return;
  if (!chokeGroups.has(groupName)) chokeGroups.set(groupName, []);
  chokeGroups.get(groupName).push({ gain: gainNode });
}

export function playDrum(drum, time, velocity = 1.0, toneOffset = 0) {
  if (drum.chokeGroup) choke(drum.chokeGroup, time);

  const dryBus = getDryBus();
  const reverbSend = getReverbSend();

  for (const layer of drum.layers) {
    if (layer.type === 'osc') {
      playOsc(layer, time, velocity, toneOffset, dryBus, reverbSend, drum.chokeGroup);
    } else {
      playNoise(layer, time, velocity, toneOffset, dryBus, reverbSend, drum.chokeGroup);
    }
  }
}

function connectOutput(gainNode, dryBus, reverbSend) {
  if (dryBus) {
    gainNode.connect(dryBus);
    gainNode.connect(reverbSend);
  } else {
    // Fallback before effects init
    gainNode.connect(ctx.destination);
  }
}

function playOsc(l, time, velocity, toneOffset, dryBus, reverbSend, chokeGroupName) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = l.wave || 'sine';
  const freq = l.freq * (1 + toneOffset * 0.05);
  const freqEnd = l.freqEnd ? l.freqEnd * (1 + toneOffset * 0.05) : null;

  osc.frequency.setValueAtTime(freq, time);
  if (freqEnd && l.freqDecay) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(freqEnd, 1), time + l.freqDecay);
  }

  const attackTime = l.attack || 0;
  const scaledGain = l.gain * velocity;

  if (attackTime > 0) {
    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(scaledGain, time + attackTime);
    gain.gain.exponentialRampToValueAtTime(0.001, time + attackTime + l.decay);
  } else {
    gain.gain.setValueAtTime(scaledGain, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + l.decay);
  }

  osc.connect(gain);
  connectOutput(gain, dryBus, reverbSend);
  registerChoke(chokeGroupName, gain);

  const totalDur = (attackTime || 0) + l.decay + 0.01;
  osc.start(time);
  osc.stop(time + totalDur);
}

function playNoise(l, time, velocity, toneOffset, dryBus, reverbSend, chokeGroupName) {
  const burstCount = l.count || 1;
  const burstSpacing = l.burstSpacing || 0.01;

  for (let b = 0; b < burstCount; b++) {
    const jitter = l.burstJitter ? (Math.random() - 0.5) * 2 * l.burstJitter : 0;
    const offset = b * burstSpacing + jitter;
    const t = time + Math.max(0, offset);

    const src = ctx.createBufferSource();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    src.buffer = noiseBuffer;
    filter.type = l.filter || 'highpass';
    filter.frequency.value = (l.filterFreq || 1000) * (1 + toneOffset * 0.1);
    filter.Q.value = l.filterQ || 1;

    const attackTime = l.attack || 0;
    const scaledGain = l.gain * velocity;

    if (attackTime > 0) {
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(scaledGain, t + attackTime);
      gain.gain.exponentialRampToValueAtTime(0.001, t + attackTime + l.decay);
    } else {
      gain.gain.setValueAtTime(scaledGain, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + l.decay);
    }

    src.connect(filter);
    filter.connect(gain);
    connectOutput(gain, dryBus, reverbSend);
    registerChoke(chokeGroupName, gain);

    const totalDur = (attackTime || 0) + l.decay + 0.01;
    src.start(t, 0, totalDur);
    src.stop(t + totalDur);
  }
}
