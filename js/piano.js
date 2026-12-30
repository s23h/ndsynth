// Standalone piano UI adapter delegating audio synthesis to the headless engine
import { state, engine } from './state.js';

const $ = id => document.getElementById(id);

const PIANO_KEY_MAP = {
  'a': 0, 'w': 1, 's': 2, 'e': 3, 'd': 4,
  'f': 5, 't': 6, 'g': 7, 'y': 8, 'h': 9,
  'u': 10, 'j': 11, 'k': 12, 'o': 13, 'l': 14,
  'p': 15, ';': 16
};

const activeKeys = new Set();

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
  if (activeKeys.has(noteId)) return;
  activeKeys.add(noteId);
  const midiNote = state.pianoOctave * 12 + semi + 12;
  engine.triggerNote(midiNote, { id: noteId });
  const el = $('pianoKeys').querySelector(`[data-semi="${semi}"]`);
  if (el) el.classList.add('key-active');
}

function pianoKeyUp(semi) {
  const noteId = 'mouse_' + semi;
  if (activeKeys.delete(noteId)) {
    engine.releaseNote(noteId);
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
    if (activeKeys.has(noteId)) return true;
    activeKeys.add(noteId);
    const midiNote = state.pianoOctave * 12 + semi + 12;
    engine.triggerNote(midiNote, { id: noteId });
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
    if (activeKeys.delete(noteId)) {
      engine.releaseNote(noteId);
    }
    const el = $('pianoKeys').querySelector(`[data-semi="${semi}"]`);
    if (el) el.classList.remove('key-active');
  }
}
