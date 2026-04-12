import { ctx, noiseBuffer } from './audio-context.js';
import { state } from './state.js';

const $ = id => document.getElementById(id);

const pianoVoice = { attack: 0.005, release: 0.4 };
const pianoGain = ctx.createGain();
pianoGain.gain.value = 0.7;
pianoGain.connect(ctx.destination);

const PIANO_KEY_MAP = {
  'a': 0, 'w': 1, 's': 2, 'e': 3, 'd': 4,
  'f': 5, 't': 6, 'g': 7, 'y': 8, 'h': 9,
  'u': 10, 'j': 11, 'k': 12, 'o': 13, 'l': 14,
  'p': 15, ';': 16
};

const activeNotes = {};

function midiToFreq(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

function playNote(freq) {
  const now = ctx.currentTime;
  const v = pianoVoice;
  const freqRatio = Math.min(freq / 261.63, 4);
  const decayTime = Math.max(0.8, 3.0 - freqRatio * 0.6);

  const noteGain = ctx.createGain();
  noteGain.gain.setValueAtTime(0.001, now);
  noteGain.gain.linearRampToValueAtTime(0.5, now + v.attack);
  noteGain.gain.exponentialRampToValueAtTime(0.3, now + 0.08);
  noteGain.gain.exponentialRampToValueAtTime(0.15, now + decayTime);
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
  noiseSrc.start(now);
  noiseSrc.stop(now + 0.05);

  return { nodes, noteGain };
}

function releaseNote(note) {
  if (!note) return;
  const now = ctx.currentTime;
  const release = pianoVoice.release;
  note.noteGain.gain.cancelScheduledValues(now);
  note.noteGain.gain.setValueAtTime(note.noteGain.gain.value, now);
  note.noteGain.gain.exponentialRampToValueAtTime(0.001, now + release);
  note.nodes.forEach(osc => { try { osc.stop(now + release); } catch(e) {} });
}

export function buildPianoKeys() {
  const pianoKeysEl = $('pianoKeys');
  pianoKeysEl.innerHTML = '';
  const isBlack = [0,1,0,1,0,0,1,0,1,0,1,0];
  const semiToKey = {};
  for (const [k, semi] of Object.entries(PIANO_KEY_MAP)) semiToKey[semi] = k;

  const whitePositions = [];
  let whiteCount = 0;
  for (let i = 0; i < 24; i++) {
    if (!isBlack[i % 12]) {
      whitePositions[i] = whiteCount * 36;
      whiteCount++;
    }
  }
  pianoKeysEl.style.width = (whiteCount * 36) + 'px';

  for (let i = 0; i < 24; i++) {
    if (isBlack[i % 12]) continue;
    const key = document.createElement('div');
    key.className = 'white-key';
    key.dataset.semi = i;
    key.style.position = 'absolute';
    key.style.left = whitePositions[i] + 'px';
    const hint = semiToKey[i];
    if (hint) key.innerHTML = `<span class="key-hint">${hint === ';' ? ';' : hint}</span>`;
    key.style.touchAction = 'none';
    key.addEventListener('pointerdown', () => pianoKeyDown(i));
    key.addEventListener('pointerup', () => pianoKeyUp(i));
    key.addEventListener('pointerleave', () => pianoKeyUp(i));
    pianoKeysEl.appendChild(key);
  }

  for (let i = 0; i < 24; i++) {
    if (!isBlack[i % 12]) continue;
    const key = document.createElement('div');
    key.className = 'black-key';
    key.dataset.semi = i;
    const prevWhite = whitePositions[i - 1];
    key.style.left = (prevWhite + 36 - 12) + 'px';
    const hint = semiToKey[i];
    if (hint) key.innerHTML = `<span class="key-hint">${hint}</span>`;
    key.style.touchAction = 'none';
    key.addEventListener('pointerdown', () => pianoKeyDown(i));
    key.addEventListener('pointerup', () => pianoKeyUp(i));
    key.addEventListener('pointerleave', () => pianoKeyUp(i));
    pianoKeysEl.appendChild(key);
  }
}

function pianoKeyDown(semi) {
  const noteId = 'mouse_' + semi;
  if (activeNotes[noteId]) return;
  if (ctx.state === 'suspended') ctx.resume();
  const midiNote = state.pianoOctave * 12 + semi + 12;
  activeNotes[noteId] = playNote(midiToFreq(midiNote));
  const el = $('pianoKeys').querySelector(`[data-semi="${semi}"]`);
  if (el) el.classList.add('key-active');
}

function pianoKeyUp(semi) {
  const noteId = 'mouse_' + semi;
  if (activeNotes[noteId]) {
    releaseNote(activeNotes[noteId]);
    delete activeNotes[noteId];
  }
  const el = $('pianoKeys').querySelector(`[data-semi="${semi}"]`);
  if (el) el.classList.remove('key-active');
}

export function togglePiano() {
  state.pianoMode = !state.pianoMode;
  $('piano').classList.toggle('open', state.pianoMode);
  $('pianoBtn').classList.toggle('active', state.pianoMode);
  if (state.pianoMode) buildPianoKeys();
}

// Allow ESC to close piano
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && state.pianoMode) {
    togglePiano();
  }
});

export function handlePianoKeyDown(k) {
  if (k === 'z') {
    state.pianoOctave = Math.max(1, state.pianoOctave - 1);
    $('pianoOctaveVal').textContent = state.pianoOctave;
    buildPianoKeys();
    return true;
  }
  if (k === 'x') {
    state.pianoOctave = Math.min(7, state.pianoOctave + 1);
    $('pianoOctaveVal').textContent = state.pianoOctave;
    buildPianoKeys();
    return true;
  }
  if (k in PIANO_KEY_MAP) {
    const semi = PIANO_KEY_MAP[k];
    const noteId = 'kb_' + semi;
    if (activeNotes[noteId]) return true;
    if (ctx.state === 'suspended') ctx.resume();
    const midiNote = state.pianoOctave * 12 + semi + 12;
    activeNotes[noteId] = playNote(midiToFreq(midiNote));
    const el = $('pianoKeys').querySelector(`[data-semi="${semi}"]`);
    if (el) el.classList.add('key-active');
    return true;
  }
  return false;
}

export function handlePianoKeyUp(k) {
  if (k in PIANO_KEY_MAP) {
    const semi = PIANO_KEY_MAP[k];
    const noteId = 'kb_' + semi;
    if (activeNotes[noteId]) {
      releaseNote(activeNotes[noteId]);
      delete activeNotes[noteId];
    }
    const el = $('pianoKeys').querySelector(`[data-semi="${semi}"]`);
    if (el) el.classList.remove('key-active');
  }
}
