# ndsynth (`stochastic.fm`)

Zero-dependency, non-deterministic Web Audio drum synthesizer and stochastic step sequencer.

Runs standalone as a static web app **or** as a headless ES module (`js/engine.js`) you can plug into any UI and Web Audio graph.

## Running Standalone

No build step required — serve the directory with any static server:

```bash
python3 -m http.server 8000
```

- `/` — full `stochastic.fm` drum machine UI
- `/?embed` — pared-down iframe player (grid view, default beat, no `localStorage` writes)

## Headless Engine API

Import directly from `js/engine.js` (or via `package.json` exports `"ndsynth"` / `"ndsynth/engine"`). Zero import-time side effects (no DOM, `window`, `localStorage`, or auto-created `AudioContext`). TypeScript types live in `js/engine.d.ts`.

### Quick Start

```js
import { createNdsynthEngine, renderDrum, SOUND_LIBRARY } from './js/engine.js';

const ctx = new AudioContext();
const synBus = ctx.createGain();
synBus.connect(ctx.destination);

const synth = createNdsynthEngine({
  ctx,
  destination: synBus, // routes synth.output -> synBus (defaults to ctx.destination)
  preset: 'Yookay',
});
await synth.ready; // waits for synthetic reverb IR (dry path is live immediately)

synth.on('trigger', ({ row, step, time, velocity, ghost }) => {
  // flash pad / LED / scope using exact AudioContext `time`
});

synth.play();
synth.trigger(0, { velocity: 0.9 }); // manual hit (accepts row index or raw DrumRecipe)
synth.panic();                       // stops transport + cuts active voices & reverb tail in 5ms
```

### External Clock Sync

Drive `ndsynth` sample-accurately from a host lookahead scheduler instead of calling `play()`:

```js
// Inside your host scheduler:
synth.scheduleStep(stepIndex, audioTime, stepDurationSec);

// Live quantized recording works under external clock too:
synth.setRecording(true);
synth.recordHit(row, { audioTime }); // or { step }
```

### Offline Drum Bounce (`renderDrum`)

Render any drum recipe to an `AudioBuffer` via `OfflineAudioContext` using the exact same voice + effects DSP:

```js
const kick = SOUND_LIBRARY.find(s => s.name === 'Kick');

// Punchy waveshaped/compressed sample without a reverb tail (peak < 1.0 for 16-bit WAV):
const buf = await renderDrum(kick, {
  sampleRate: ctx.sampleRate,
  effects: { saturation: synth.state.effects.saturation, reverb: 0 },
});
```

Pass `effects: false` for raw unshaped layers, or `effects: synth.state.effects` to include the reverb tail. Duration is auto-sized from layer envelopes (+ reverb tail) unless `duration` is specified.

## API Reference

### Top-level Exports (`js/engine.js`)

| Export | Description |
| --- | --- |
| `createNdsynthEngine(opts?)` | Create a headless engine instance |
| `renderDrum(drum, opts?)` | Offline-render a drum recipe to `Promise<AudioBuffer>` |
| `estimateDrumDuration(drum, opts?)` | Estimate render length in seconds |
| `createCommunityClient({ apiBase?, fetch? })` | Headless client for `stochastic.fm/api` tracks |
| `SOUND_LIBRARY` | Built-in drum/bass recipes (24 sounds across Kicks, Snares, Hats, Claps, Toms, Perc, Bass) |
| `DEFAULT_DRUMS` | Default 7-track kit |
| `BUILTIN_PRESETS` | Built-in presets (`Yookay`, `Broken Beat`, `Gospel Chops`, `Trap Roll`, …) |
| `normalizeStateSnapshot(saved?)` | Validate/migrate a pattern snapshot |
| `midiToFreq(midi)` | MIDI note number → Hz |

### `createNdsynthEngine(opts?)`

Options: `{ ctx?, destination?, noiseBuffer?, preset?, initialState?, reverbEnabled?, lookaheadSec?, scheduleIntervalMs? }`.
Pass `destination: null` to leave `engine.output` unconnected.

**Properties:** `ctx`, `output` (`GainNode`), `ready` (`Promise<void>`), `state`.

**Transport & Clock**
- `play({ atTime?, startStep? })` / `stop()` / `togglePlay()`
- `setBpm(bpm)` — fractional BPM (`20–300`)
- `setSwing(swing)` — odd-step delay (`0–100`)
- `scheduleStep(step, audioTime?, stepDuration?)` — run one stochastic step at exact `audioTime`
- `setRecording(bool)` / `recordHit(row, { step?, audioTime?, force?, value? })`

**Voices & Audio**
- `trigger(rowOrDrum, { time?, velocity?, toneOffset?, record? })`
- `triggerNote(midiNote, { time?, velocity?, id? })` / `releaseNote(noteOrId, { time?, release? })` — clean electric-piano voice routed to `output`
- `setEffects({ saturation?, reverb? })`
- `panic(fadeSec = 0.005)` — stops playback, cuts active voices, swaps the reverb `ConvolverNode` so tails silence cleanly while staying immediately playable
- `dispose()` — stops timers, disconnects audio graph, closes `ctx` if engine-owned

**Pattern, Kit & Presets**
- `setCell(row, step, value)` — cell values: `0` = off, `-1` = inherit row `prob`, `1–100` = explicit % probability
- `clearPattern()`, `setBarLength(len, { tile? })`, `setRowStepCount(row, count)` (polymetric rows)
- `addDrum(recipeOrName, { key?, color? })`, `removeDrum(row)`, `swapDrumSound(row, recipeOrName)`, `updateDrum(row, patch)`
- `addLayer(row, layer)`, `updateLayer(row, layerIdx, patch)`, `removeLayer(row, layerIdx)`
- `setGlobalHumanize(amount)`, `setGlobalGhostProb(prob)`
- `getState()`, `getSnapshot()`, `loadState(snapshot)`, `loadPreset(name)`, `listPresets()`
- `effectiveProb(row, step)`, `rowStepCount(row)`

**Events (`engine.on(event, fn)` → unsubscribe)**
- `'step'` → `{ step, time, rowSteps }`
- `'trigger'` → `{ row, step, globalStep, time, velocity, toneOffset, ghost, source: 'seq' | 'manual', drum }`
- `'transport'` → `{ playing, recording }`
- `'change'` → `{ kind, row?, step?, value?, layerIdx? }`

## Architecture

- `js/synth-core.js` — pure Web Audio voice synth (osc/noise layers, choke groups, piano), swappable-reverb effects rack, and `renderDrum`
- `js/engine.js` + `js/engine.d.ts` — headless state, stochastic sequencer, dual-mode clock, event emitter, community API client
- `js/sound-library.js`, `js/drum-recipes.js`, `js/humanizer.js` — pure data & timing/velocity/tone jitter math
- `index.html`, `js/main.js`, `js/*-ui.js`, `js/state.js` — standalone `stochastic.fm` DOM UI built on top of `createNdsynthEngine`
