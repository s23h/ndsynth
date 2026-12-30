export type OscWave = 'sine' | 'triangle' | 'sawtooth' | 'square';
export type NoiseFilterType = 'lowpass' | 'highpass' | 'bandpass' | 'notch' | 'peaking' | 'lowshelf' | 'highshelf';

export interface OscLayer {
  type: 'osc';
  wave?: OscWave;
  freq: number;
  freqEnd?: number | null;
  freqDecay?: number;
  attack?: number;
  decay: number;
  gain: number;
}

export interface NoiseLayer {
  type: 'noise';
  filter?: NoiseFilterType;
  filterFreq?: number;
  filterQ?: number;
  attack?: number;
  decay: number;
  gain: number;
  count?: number;
  burstSpacing?: number;
  burstJitter?: number;
}

export type DrumLayer = OscLayer | NoiseLayer;

export interface DrumRecipe {
  name: string;
  key?: string | null;
  color: string;
  prob: number;
  ghostEnabled: boolean;
  chokeGroup?: string | null;
  humanize: number;
  ghostProb: number;
  layers: DrumLayer[];
}

export interface SoundLibraryEntry extends Omit<DrumRecipe, 'key' | 'humanize' | 'ghostProb'> {
  category: string;
  humanize?: number;
  ghostProb?: number;
}

export interface NdsynthHumanize {
  amount: number;
  ghostProb: number;
}

export interface NdsynthEffects {
  saturation: number;
  reverb: number;
}

export interface NdsynthSnapshot {
  drums: DrumRecipe[];
  pattern: number[][];
  bpm: number;
  swing: number;
  barLength: number;
  stepCounts: number[];
  humanize: NdsynthHumanize;
  effects: NdsynthEffects;
}

export interface NdsynthState extends NdsynthSnapshot {
  playing: boolean;
  recording: boolean;
  currentStep: number;
}

export interface NdsynthEngineOptions {
  /** Shared host AudioContext. If omitted in browser, creates a private one. */
  ctx?: AudioContext | null;
  /** Target AudioNode for engine.output. Defaults to ctx.destination; pass null to leave unconnected. */
  destination?: AudioNode | null;
  /** Optional prebuilt white-noise AudioBuffer. */
  noiseBuffer?: AudioBuffer;
  /** Initial builtin preset name (e.g. 'Broken Beat'). */
  preset?: string;
  /** Initial pattern/kit snapshot (takes precedence over preset). */
  initialState?: Partial<NdsynthSnapshot>;
  /** Disable async reverb IR creation (default true). */
  reverbEnabled?: boolean;
  /** Lookahead horizon in seconds for internal scheduler (default 0.1). */
  lookaheadSec?: number;
  /** Scheduler polling interval in ms (default 5). */
  scheduleIntervalMs?: number;
}

export interface NdsynthStepEvent {
  step: number;
  time: number;
  rowSteps: number[];
}

export interface NdsynthTriggerEvent {
  row: number;
  step: number;
  globalStep: number;
  time: number;
  velocity: number;
  toneOffset: number;
  ghost: boolean;
  source: 'seq' | 'manual';
  drum: DrumRecipe;
}

export interface NdsynthTransportEvent {
  playing: boolean;
  recording: boolean;
}

export interface NdsynthChangeEvent {
  kind:
    | 'bpm'
    | 'swing'
    | 'effects'
    | 'pattern'
    | 'load'
    | 'barLength'
    | 'stepCounts'
    | 'drums'
    | 'drum'
    | 'layer'
    | 'humanize';
  row?: number;
  step?: number;
  value?: number;
  layerIdx?: number;
}

export interface NdsynthEventMap {
  step: NdsynthStepEvent;
  trigger: NdsynthTriggerEvent;
  transport: NdsynthTransportEvent;
  change: NdsynthChangeEvent;
}

export interface TriggerOptions {
  time?: number;
  velocity?: number;
  toneOffset?: number;
  record?: boolean;
}

export interface NoteTriggerOptions {
  time?: number;
  velocity?: number;
  id?: string | number;
}

export interface NoteReleaseOptions {
  time?: number;
  release?: number;
}

export interface RecordHitOptions {
  step?: number;
  audioTime?: number;
  force?: boolean;
  value?: number;
}

export interface RenderDrumOptions {
  sampleRate?: number;
  duration?: number;
  velocity?: number;
  toneOffset?: number;
  effects?: boolean | Partial<NdsynthEffects>;
}

export interface NdsynthEngine {
  readonly ctx: AudioContext | null;
  readonly output: GainNode | null;
  readonly ready: Promise<void>;
  readonly state: NdsynthState;

  getState(): NdsynthState;
  getSnapshot(): NdsynthSnapshot;
  loadState(saved: Partial<NdsynthSnapshot>): void;
  loadPreset(name: string): boolean;
  listPresets(): string[];
  effectiveProb(row: number, step: number): number;
  rowStepCount(row: number): number;

  play(opts?: { atTime?: number; startStep?: number }): void;
  stop(): void;
  togglePlay(): boolean;
  setRecording(recording: boolean): void;
  setBpm(bpm: number): void;
  setSwing(swing: number): void;

  /** Run one stochastic step at exact AudioContext time (for external clock sync). */
  scheduleStep(step: number, audioTime?: number, stepDuration?: number): NdsynthStepEvent;
  /** Quantized live recording into the pattern (works under internal or external clock). */
  recordHit(row: number, opts?: RecordHitOptions): { row: number; step: number; value: number } | null;

  /** Trigger a drum by row index or raw DrumRecipe object. */
  trigger(rowOrDrum: number | DrumRecipe | SoundLibraryEntry, opts?: TriggerOptions): void;
  /** Play an electric piano voice by MIDI note number. */
  triggerNote(midiNote: number, opts?: NoteTriggerOptions): string | number | null;
  /** Release an active electric piano voice by MIDI note or trigger id. */
  releaseNote(noteOrId: string | number, opts?: NoteReleaseOptions): void;

  setEffects(patch: Partial<NdsynthEffects>): void;
  /** Stop playback, cut active voices & flush reverb tail cleanly in fadeSec (default 5ms). */
  panic(fadeSec?: number): void;

  setCell(row: number, step: number, value: number): void;
  clearPattern(): void;
  setBarLength(len: number, opts?: { tile?: boolean }): void;
  setRowStepCount(row: number, count: number): void;
  addDrum(recipeOrName: string | DrumRecipe | SoundLibraryEntry, opts?: { key?: string | null; color?: string }): number;
  removeDrum(row: number): boolean;
  swapDrumSound(row: number, recipeOrName: string | DrumRecipe | SoundLibraryEntry): boolean;
  updateDrum(row: number, patch: Partial<DrumRecipe>): boolean;
  addLayer(row: number, layer: DrumLayer): number;
  updateLayer(row: number, layerIdx: number, patch: Partial<DrumLayer>): boolean;
  removeLayer(row: number, layerIdx: number): boolean;
  setGlobalHumanize(amount: number): void;
  setGlobalGhostProb(prob: number): void;

  on<K extends keyof NdsynthEventMap>(event: K, fn: (payload: NdsynthEventMap[K]) => void): () => void;
  dispose(): void;
}

export interface CommunityTrackSummary {
  id: string;
  name: string;
  author: string;
  listens?: number;
  upvotes?: number;
  downvotes?: number;
  created_at: string;
}

export interface CommunityTrack extends CommunityTrackSummary {
  pattern: string | NdsynthSnapshot;
}

export interface CommunityClient {
  readonly apiBase: string;
  fetchTracks(sort?: 'top' | 'new', limit?: number, offset?: number): Promise<CommunityTrackSummary[]>;
  fetchTrack(id: string): Promise<CommunityTrack>;
  publishTrack(name: string, author: string, patternJson: NdsynthSnapshot): Promise<{ id: string; [key: string]: unknown }>;
  recordListen(id: string): Promise<void>;
  vote(trackId: string, direction: 'up' | 'down', undo?: boolean): Promise<{ ok: boolean; undone: boolean }>;
}

export const SOUND_LIBRARY: SoundLibraryEntry[];
export const DEFAULT_DRUMS: DrumRecipe[];
export const BUILTIN_PRESETS: Record<string, Partial<NdsynthSnapshot>>;
export const COLORS: string[];
export const KEY_POOL: string[];

export function createNdsynthEngine(opts?: NdsynthEngineOptions): NdsynthEngine;
export function renderDrum(drum: DrumRecipe | SoundLibraryEntry, opts?: RenderDrumOptions): Promise<AudioBuffer>;
export function estimateDrumDuration(drum: DrumRecipe | SoundLibraryEntry, opts?: { effects?: boolean | Partial<NdsynthEffects> }): number;
export function midiToFreq(midi: number): number;
export function normalizeStateSnapshot(saved?: Partial<NdsynthSnapshot>): NdsynthSnapshot;
export function createCommunityClient(opts?: { apiBase?: string; fetch?: typeof fetch }): CommunityClient;
