import { fetchService, postService } from './service';

/** One firmware part the base station reports (the base itself, its radios, parts of the headset). */
export interface AstroA50Firmware {
  entity: number;
  /** "major.minor.build". */
  version: string;
  branch: string;
  /** The part's type byte as reported; its meaning is not decoded yet. */
  kind: number;
  /** False for a part the base station lists without firmware. */
  valid: boolean;
}

export type AstroA50BatteryState = 'discharging' | 'charging' | 'full' | 'unknown';
export type AstroA50Tones = 'none' | 'minimal' | 'all';
export type AstroA50Gate = 'off' | 'night' | 'home' | 'tournament';
export type AstroA50EqTarget = 'headphones' | 'microphone';
export type AstroA50Source = 'mic' | 'game' | 'bluetooth' | 'voice' | 'input';

/** One source on the routing page. */
export interface AstroA50RoutingInput {
  index: number;
  source: AstroA50Source;
  /** 0 to the routing max. */
  level: number;
  muted: boolean;
  /** A source is attached (inferred from the base station's input bits). */
  connected: boolean;
}

/** What goes to the Stream Out port: the Stream port level and each source's level and mute. */
export interface AstroA50Routing {
  outputLevel: number;
  max: number;
  inputs: AstroA50RoutingInput[];
}

export interface AstroA50EqBand {
  /** Hz. */
  frequency: number;
  /** dB. */
  gain: number;
  q: number;
}

/** One parametric EQ: its ten bands, the curated preset they equal (if any), and G HUB's ranges. */
export interface AstroA50Eq {
  bands: AstroA50EqBand[];
  preset?: string;
  presets: string[];
  minFrequency: number;
  maxFrequency: number;
  minGain: number;
  maxGain: number;
  gainStep: number;
  minQ: number;
  maxQ: number;
}

/**
 * The Astro A50 (5th generation) headset as its base station reports it.
 * Fields the base station did not answer are absent.
 */
export interface AstroA50State {
  /** The base station is plugged in and answers. */
  present: boolean;
  /** The base station answered the battery question; false when the headset is off or out of range. */
  headsetConnected: boolean;
  name?: string;
  /** 0 to 100, rounded the way G HUB shows it. */
  batteryPercent?: number;
  batteryRealPercent?: number;
  batteryState?: AstroA50BatteryState;
  externalPower?: boolean;
  /** The base station's own firmware, e.g. "1.3.24". */
  firmwareVersion?: string;
  firmware: AstroA50Firmware[];
  /** 0 to sidetoneMax. */
  sidetoneLevel?: number;
  sidetoneMax?: number;
  /** 0 to mixMax; the middle is mixMax / 2. */
  mixBalance?: number;
  mixMax?: number;
  /** 0 to volumeMax. */
  volumeLevel?: number;
  volumeMax?: number;
  /** 0 to 100. */
  brightness?: number;
  tones?: AstroA50Tones;
  noiseGate?: AstroA50Gate;
  noiseGateOptions: AstroA50Gate[];
  sleepMinutes?: number;
  /** The sleep times that can be set. */
  sleepOptions: number[];
  headphoneEq?: AstroA50Eq;
  micEq?: AstroA50Eq;
  routing?: AstroA50Routing;
}

const BASE = '/devices/astro-a50';

export const fetchAstroA50 = (signal?: AbortSignal) => fetchService<AstroA50State>(BASE, signal);

// Every change answers with the state read back after it, or null when the headset did not take it.
export const setAstroSidetone = (value: number) => postService<AstroA50State>(`${BASE}/sidetone`, { value });

export const setAstroBalance = (value: number) => postService<AstroA50State>(`${BASE}/balance`, { value });

export const setAstroBrightness = (value: number) => postService<AstroA50State>(`${BASE}/brightness`, { value });

export const setAstroVolume = (value: number) => postService<AstroA50State>(`${BASE}/volume`, { value });

export const setAstroSleep = (minutes: number) => postService<AstroA50State>(`${BASE}/sleep`, { value: minutes });

/** A new Stream port level and/or changes to sources; what is left out keeps its value. */
export const setAstroRouting = (change: { output?: number; inputs?: { index: number; level?: number; muted?: boolean }[] }) =>
  postService<AstroA50State>(`${BASE}/routing`, change);

export const setAstroTones = (value: AstroA50Tones) => postService<AstroA50State>(`${BASE}/tones`, { value });

export const setAstroNoiseGate = (value: AstroA50Gate) => postService<AstroA50State>(`${BASE}/noise-gate`, { value });

/** A curated preset by name, or ten bands. */
export const setAstroEq = (target: AstroA50EqTarget, change: { preset: string } | { bands: AstroA50EqBand[] }) =>
  postService<AstroA50State>(`${BASE}/eq`, { target, ...change });
