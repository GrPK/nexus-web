import { fetchService } from './service';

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

/**
 * The Astro A50 (5th generation) headset as its base station reports it. Read-only.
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
  /** Raw value; the scale is not decoded yet. */
  sidetoneLevel?: number;
  /** Raw value; the scale is not decoded yet. */
  mixBalance?: number;
  noiseGate?: boolean;
  /** Raw value; the unit is not decoded yet. */
  autoSleep?: number;
}

export const fetchAstroA50 = (signal?: AbortSignal) => fetchService<AstroA50State>('/devices/astro-a50', signal);
