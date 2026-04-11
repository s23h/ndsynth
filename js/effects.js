import { ctx } from './audio-context.js';

// Generate synthetic impulse response via OfflineAudioContext
async function createReverbIR(duration = 1.5, filterFreq = 4000) {
  const sampleRate = ctx.sampleRate;
  const length = sampleRate * duration;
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

let dryBus, reverbSend, reverbReturn, masterMix, waveshaper, compressor, convolver;
let saturationAmount = 1.5;

function makeTanhCurve(amount, samples = 8192) {
  const curve = new Float32Array(samples);
  for (let i = 0; i < samples; i++) {
    const x = (2 * i / samples) - 1;
    curve[i] = Math.tanh(amount * x);
  }
  return curve;
}

export async function initEffects() {
  dryBus = ctx.createGain();
  dryBus.gain.value = 1.0;

  reverbSend = ctx.createGain();
  reverbSend.gain.value = 0.15;

  convolver = ctx.createConvolver();
  convolver.buffer = await createReverbIR();

  reverbReturn = ctx.createGain();
  reverbReturn.gain.value = 1.0;

  masterMix = ctx.createGain();
  masterMix.gain.value = 1.0;

  waveshaper = ctx.createWaveShaper();
  waveshaper.curve = makeTanhCurve(saturationAmount);
  waveshaper.oversample = '4x';

  compressor = ctx.createDynamicsCompressor();
  compressor.threshold.value = -6;
  compressor.ratio.value = 4;

  // Wire: dryBus + reverbReturn → masterMix → waveshaper → compressor → destination
  dryBus.connect(masterMix);
  reverbSend.connect(convolver);
  convolver.connect(reverbReturn);
  reverbReturn.connect(masterMix);
  masterMix.connect(waveshaper);
  waveshaper.connect(compressor);
  compressor.connect(ctx.destination);
}

export function getDryBus() { return dryBus; }
export function getReverbSend() { return reverbSend; }

export function setSaturation(amount) {
  saturationAmount = amount;
  if (waveshaper) waveshaper.curve = makeTanhCurve(amount);
}

export function setReverbLevel(level) {
  if (reverbSend) reverbSend.gain.value = level;
}

export function getSaturation() { return saturationAmount; }
export function getReverbLevel() { return reverbSend ? reverbSend.gain.value : 0.15; }
