import { STEPS, COLORS, KEY_POOL } from './constants.js';
import { state } from './state.js';
import { nextAvailableKey } from './grid-ui.js';

const $ = id => document.getElementById(id);

export function openEditor(row) {
  if (state.editingDrum === row) {
    state.editingDrum = -1;
    $('editor').classList.remove('open');
    $('app').classList.remove('editor-open');
    if (state.rebuildUI) state.rebuildUI();
    return;
  }
  state.editingDrum = row;
  $('editor').classList.add('open');
  $('app').classList.add('editor-open');
  if (state.rebuildUI) state.rebuildUI();
  renderEditor();
}

export function renderEditor() {
  const drum = state.drums[state.editingDrum];
  if (!drum) return;
  const editorEl = $('editor');

  let html = `<div class="editor-header">
    <input class="editor-title" style="color:${drum.color}" value="${drum.name}"
      oninput="renameDrum(this.value)" spellcheck="false">
    <div class="editor-actions">
      ${state.drums.length > 1 ? `<button onclick="removeDrum(${state.editingDrum})">Delete</button>` : ''}
    </div>
  </div>`;

  drum.layers.forEach((layer, li) => {
    const isOsc = layer.type === 'osc';
    html += `<div class="layer">
      <div class="layer-header">
        <span class="layer-type">${isOsc ? 'Oscillator' : 'Noise'}</span>
        <button class="layer-remove" onclick="removeLayer(${li})">Remove</button>
      </div>`;

    if (isOsc) {
      html += selectParam(li, 'wave', layer.wave, ['sine', 'triangle', 'square', 'sawtooth'])
        + sliderParam(li, 'freq', 'Frequency', layer.freq, 20, 2000, 1, 'Hz')
        + sliderParam(li, 'freqEnd', 'Freq End', layer.freqEnd, 10, 2000, 1, 'Hz')
        + sliderParam(li, 'freqDecay', 'Pitch Decay', layer.freqDecay, 0.01, 1, 0.01, 's')
        + sliderParam(li, 'attack', 'Attack', layer.attack || 0, 0, 0.2, 0.001, 's')
        + sliderParam(li, 'decay', 'Decay', layer.decay, 0.01, 2, 0.01, 's')
        + sliderParam(li, 'gain', 'Gain', layer.gain, 0, 1, 0.01, '');
    } else {
      html += selectParam(li, 'filter', layer.filter, ['highpass', 'lowpass', 'bandpass'])
        + sliderParam(li, 'filterFreq', 'Filter Freq', layer.filterFreq, 100, 15000, 10, 'Hz')
        + sliderParam(li, 'filterQ', 'Filter Q', layer.filterQ, 0.1, 10, 0.1, '')
        + sliderParam(li, 'attack', 'Attack', layer.attack || 0, 0, 0.2, 0.001, 's')
        + sliderParam(li, 'decay', 'Decay', layer.decay, 0.01, 1, 0.01, 's')
        + sliderParam(li, 'gain', 'Gain', layer.gain, 0, 1, 0.01, '')
        + sliderParam(li, 'count', 'Bursts', layer.count || 1, 1, 8, 1, '')
        + sliderParam(li, 'burstSpacing', 'Burst Gap', layer.burstSpacing || 0.01, 0.005, 0.05, 0.001, 's')
        + sliderParam(li, 'burstJitter', 'Burst Jitter', layer.burstJitter || 0, 0, 0.01, 0.001, 's');
    }
    html += '</div>';
  });

  html += `<div class="add-layer">
    <button onclick="addLayer('osc')">+ Oscillator</button>
    <button onclick="addLayer('noise')">+ Noise</button>
  </div>`;

  editorEl.innerHTML = html;
}

function sliderParam(li, key, label, value, min, max, step, unit) {
  return `<div class="param">
    <span class="param-name">${label}</span>
    <input type="range" min="${min}" max="${max}" step="${step}" value="${value}"
      oninput="setParam(${li},'${key}',+this.value); this.nextElementSibling.textContent=this.value+'${unit}'">
    <span class="param-val">${value}${unit}</span>
  </div>`;
}

function selectParam(li, key, value, options) {
  const opts = options.map(o => `<option${o === value ? ' selected' : ''}>${o}</option>`).join('');
  return `<div class="param">
    <span class="param-name">${key}</span>
    <select onchange="setParam(${li},'${key}',this.value)">${opts}</select>
  </div>`;
}

// Window-attached handlers for inline onclick
window.setParam = function(li, key, value) {
  state.drums[state.editingDrum].layers[li][key] = value;
  if (state.onChange) state.onChange();
};

window.renameDrum = function(name) {
  state.drums[state.editingDrum].name = name;
  if (state.rebuildUI) state.rebuildUI();
};

window.addLayer = function(type) {
  const defaults = type === 'osc'
    ? { type: 'osc', wave: 'sine', freq: 200, freqEnd: 80, freqDecay: 0.1, attack: 0, decay: 0.2, gain: 0.5 }
    : { type: 'noise', filter: 'highpass', filterFreq: 2000, filterQ: 1, attack: 0, decay: 0.1, gain: 0.4, count: 1, burstSpacing: 0.01, burstJitter: 0 };
  state.drums[state.editingDrum].layers.push(defaults);
  renderEditor();
  if (state.onChange) state.onChange();
};

window.removeLayer = function(li) {
  state.drums[state.editingDrum].layers.splice(li, 1);
  renderEditor();
  if (state.onChange) state.onChange();
};

window.removeDrum = function(row) {
  state.drums.splice(row, 1);
  state.pattern.splice(row, 1);
  state.editingDrum = -1;
  $('editor').classList.remove('open');
  $('app').classList.remove('editor-open');
  if (state.rebuildUI) state.rebuildUI();
};

window.openEditor = openEditor;

export function addDrum() {
  state.drums.push({
    name: 'New', key: nextAvailableKey(), color: COLORS[state.drums.length % COLORS.length], prob: 100,
    ghostEnabled: false,
    layers: [{ type: 'osc', wave: 'sine', freq: 200, freqEnd: 80, freqDecay: 0.1, attack: 0, decay: 0.2, gain: 0.5 }]
  });
  state.pattern.push(Array(STEPS).fill(0));
  if (state.rebuildUI) state.rebuildUI();
  openEditor(state.drums.length - 1);
}
