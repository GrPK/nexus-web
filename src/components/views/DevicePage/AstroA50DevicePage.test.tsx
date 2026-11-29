import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AstroA50Eq, AstroA50EqBand, AstroA50State } from '../../../api/astroA50';
import { AstroA50DevicePage } from './AstroA50DevicePage';
import { InLogitechHub } from './logitechHubContext';

vi.mock('../../../lib/i18n', () => ({
  useTranslation: () => ({
    language: 'en',
    t: (key: string, vars?: Record<string, unknown>) => (vars ? `${key}:${JSON.stringify(vars)}` : key),
  }),
}));

const api = vi.hoisted(() => ({
  fetchAstroA50: vi.fn(),
  setAstroSidetone: vi.fn(),
  setAstroBalance: vi.fn(),
  setAstroBrightness: vi.fn(),
  setAstroTones: vi.fn(),
  setAstroNoiseGate: vi.fn(),
  setAstroEq: vi.fn(),
  setAstroVolume: vi.fn(),
  setAstroSleep: vi.fn(),
  setAstroRouting: vi.fn(),
}));
vi.mock('../../../api/astroA50', () => api);

const P = 'devices.astroA50.';

const band = (frequency: number, gain: number, q: number): AstroA50EqBand => ({ frequency, gain, q });
const eq = (bands: AstroA50EqBand[], over: Partial<AstroA50Eq> = {}): AstroA50Eq => ({
  bands,
  presets: ['Default', 'Gaming', 'Media'],
  minFrequency: 20,
  maxFrequency: 20000,
  minGain: -6,
  maxGain: 6,
  gainStep: 0.05,
  minQ: 1 / 32,
  maxQ: 255 / 32,
  ...over,
});
// The user's headphone curve (custom) and the Broadcast microphone preset, as the base station reported them.
const PHONES = [
  band(20, 2, 1), band(45, 1.85, 1), band(110, -0.2, 1), band(221, 0.15, 0.6875), band(500, 0.3, 1.5),
  band(1200, 0.6, 0.6875), band(2285, 0.55, 2), band(5000, 2.65, 0.6875), band(10000, 1, 1.5), band(17100, 1.7, 0.6875),
];
const BROADCAST = [80, 150, 250, 400, 800, 1500, 2500, 5000, 10000, 19000]
  .map((f, i) => band(f, [4, 4, 2.5, 1.5, 0, 0, 0, 0.5, 1, 1][i], 0.6875));

const state = (over: Partial<AstroA50State> = {}): AstroA50State => ({
  present: true,
  headsetConnected: true,
  name: 'A50',
  batteryPercent: 100,
  batteryRealPercent: 99,
  batteryState: 'full',
  externalPower: true,
  firmwareVersion: '1.3.24',
  firmware: [
    { entity: 0, version: '1.3.24', branch: 'main', kind: 0x00, valid: true },
    { entity: 2, version: '240.0.0', branch: '', kind: 0x05, valid: false },
    { entity: 3, version: '0.1.262', branch: 'main', kind: 0x48, valid: true },
  ],
  sidetoneLevel: 2,
  sidetoneMax: 6,
  mixBalance: 6,
  mixMax: 12,
  volumeLevel: 18,
  volumeMax: 21,
  brightness: 0,
  tones: 'all',
  noiseGate: 'off',
  noiseGateOptions: ['off', 'home', 'night', 'tournament'],
  sleepMinutes: 15,
  sleepOptions: [15, 30, 60],
  routing: {
    outputLevel: 26,
    max: 32,
    inputs: [
      { index: 0, source: 'mic', level: 16, muted: true, connected: true },
      { index: 1, source: 'game', level: 16, muted: false, connected: true },
      { index: 2, source: 'bluetooth', level: 16, muted: true, connected: false },
      { index: 3, source: 'voice', level: 16, muted: false, connected: true },
    ],
  },
  headphoneEq: eq(PHONES),
  micEq: eq(BROADCAST, { preset: 'Broadcast', presets: ['Default', 'Competition', 'Broadcast'], minFrequency: 60 }),
  ...over,
});

async function mount(s: AstroA50State | null) {
  api.fetchAstroA50.mockResolvedValue(s);
  await act(async () => { render(<AstroA50DevicePage />); });
  await act(async () => { await vi.advanceTimersByTimeAsync(0); });
}

const openTab = async (key: string) => {
  await act(async () => { fireEvent.click(screen.getByText(`${P}tab.${key}`)); });
};
const field = (n: number, name: string) =>
  screen.getByLabelText(`${P}bandField:${JSON.stringify({ n, field: `${P}${name}` })}`) as HTMLInputElement;
const typeAndEnter = async (input: HTMLInputElement, text: string) => {
  await act(async () => {
    input.value = text;
    fireEvent.keyDown(input, { key: 'Enter' });
    await vi.advanceTimersByTimeAsync(0);
  });
};

describe('AstroA50DevicePage', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.clearAllMocks();
    for (const set of [api.setAstroSidetone, api.setAstroBalance, api.setAstroBrightness, api.setAstroTones, api.setAstroNoiseGate,
      api.setAstroEq, api.setAstroVolume, api.setAstroSleep, api.setAstroRouting]) {
      set.mockResolvedValue(state());
    }
  });
  afterEach(() => { vi.useRealTimers(); });

  it('shows the headset as connected with its battery', async () => {
    await mount(state());

    expect(screen.getByText(`${P}connected`)).toBeInTheDocument();
    expect(screen.getByText(`${P}percent:{"percent":100}`)).toBeInTheDocument();
    expect(screen.getByText(`${P}batteryFull`)).toBeInTheDocument();
    expect(screen.queryByText(`${P}notConnectedHint`)).not.toBeInTheDocument();
  });

  it('puts sidetone, balance and brightness on sliders, game on the left', async () => {
    await mount(state({ mixBalance: 12 }));

    expect((screen.getByRole('slider', { name: `${P}sidetone` }) as HTMLInputElement).value).toBe('2');
    // The device counts 12 at the game end; the slider has game on the left.
    expect((screen.getByRole('slider', { name: `${P}balance` }) as HTMLInputElement).value).toBe('0');
    expect((screen.getByRole('slider', { name: `${P}brightness` }) as HTMLInputElement).value).toBe('0');
  });

  it('shows sidetone and volume as G HUB rounds them', async () => {
    await mount(state());

    // Level 2 of 6 is 34 % (rounded up), level 18 of 21 is 85 % (rounded down).
    expect(screen.getByText(`${P}percent:{"percent":34}`)).toBeInTheDocument();
    expect(screen.getByText(`${P}percent:{"percent":85}`)).toBeInTheDocument();
    expect((screen.getByRole('slider', { name: `${P}volume` }) as HTMLInputElement).value).toBe('18');
  });

  it('offers the sleep times and sends the one picked', async () => {
    await mount(state());

    expect(screen.getByText(`${P}minutes:{"n":15}`)).toBeInTheDocument();
    await act(async () => { fireEvent.click(screen.getByText(`${P}minutes:{"n":30}`)); await vi.advanceTimersByTimeAsync(0); });

    expect(api.setAstroSleep).toHaveBeenCalledWith(30);
  });

  it('lays out the routing like G HUB, with the disconnected source greyed out', async () => {
    await mount(state());
    await openTab('routing');

    expect((screen.getByRole('slider', { name: `${P}streamPort` }) as HTMLInputElement).value).toBe('26');
    expect((screen.getByRole('slider', { name: `${P}source.game` }) as HTMLInputElement).value).toBe('16');
    expect(screen.getByText(`${P}disconnected`)).toBeInTheDocument();
    expect((screen.getByRole('slider', { name: `${P}source.bluetooth` }) as HTMLInputElement).disabled).toBe(true);
    // 26 of 32 shows as 81 %, 16 of 32 as 50 %.
    expect(screen.getByText(`${P}percent:{"percent":81}`)).toBeInTheDocument();
  });

  it('mutes and unmutes a source', async () => {
    await mount(state());
    await openTab('routing');

    const game = screen.getByRole('button', { name: `${P}mute:{"name":"${P}source.game"}` });
    expect(game).toHaveAttribute('aria-pressed', 'false');
    await act(async () => { fireEvent.click(game); await vi.advanceTimersByTimeAsync(0); });
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: `${P}unmute:{"name":"${P}source.mic"}` })); await vi.advanceTimersByTimeAsync(0); });

    expect(api.setAstroRouting).toHaveBeenNthCalledWith(1, { inputs: [{ index: 1, muted: true }] });
    expect(api.setAstroRouting).toHaveBeenNthCalledWith(2, { inputs: [{ index: 0, muted: false }] });
  });

  it('changes the sounds setting', async () => {
    await mount(state());

    await act(async () => { fireEvent.click(screen.getByText(`${P}tones.minimal`)); await vi.advanceTimersByTimeAsync(0); });

    expect(api.setAstroTones).toHaveBeenCalledWith('minimal');
  });

  it('lists the name and every firmware part with its type byte', async () => {
    await mount(state());

    expect(screen.getByText('A50')).toBeInTheDocument();
    expect(screen.getByText('1.3.24')).toBeInTheDocument();
    expect(screen.getByText('1.3.24 main')).toBeInTheDocument();
    expect(screen.getByText(`${P}kind:{"kind":"0x48"}`)).toBeInTheDocument();
    expect(screen.queryByText('240.0.0')).not.toBeInTheDocument();
  });

  it('offers only the noise gate settings the device takes', async () => {
    await mount(state({ noiseGateOptions: ['off', 'night'] }));
    await openTab('microphone');

    expect(screen.getByText(`${P}gate.night`)).toBeInTheDocument();
    expect(screen.queryByText(`${P}gate.tournament`)).not.toBeInTheDocument();
    await act(async () => { fireEvent.click(screen.getByText(`${P}gate.night`)); await vi.advanceTimersByTimeAsync(0); });
    expect(api.setAstroNoiseGate).toHaveBeenCalledWith('night');
  });

  it('marks a custom headphone curve and switches to a preset', async () => {
    await mount(state());
    await openTab('headphones');

    expect(screen.getByText(`${P}custom`)).toBeInTheDocument();
    await act(async () => { fireEvent.click(screen.getByText('Gaming')); await vi.advanceTimersByTimeAsync(0); });

    expect(api.setAstroEq).toHaveBeenCalledWith('headphones', { preset: 'Gaming' });
  });

  it('shows the microphone preset the bands equal, without a custom chip', async () => {
    await mount(state());
    await openTab('microphone');

    expect(screen.getByText('Broadcast')).toBeInTheDocument();
    expect(screen.queryByText(`${P}custom`)).not.toBeInTheDocument();
  });

  it('sends a typed band gain with the other bands unchanged', async () => {
    await mount(state());
    await openTab('headphones');

    const gain = field(1, 'gain');
    expect(gain.value).toBe('2.00');
    await typeAndEnter(gain, '3');

    expect(api.setAstroEq).toHaveBeenCalledTimes(1);
    const [target, change] = api.setAstroEq.mock.calls[0] as [string, { bands: AstroA50EqBand[] }];
    expect(target).toBe('headphones');
    expect(change.bands[0]).toEqual({ frequency: 20, gain: 3, q: 1 });
    expect(change.bands.slice(1)).toEqual(PHONES.slice(1));
  });

  it('brings typed values into G HUB\'s ranges and ignores text that is not a number', async () => {
    await mount(state());
    await openTab('headphones');

    await typeAndEnter(field(2, 'gain'), '9');
    await typeAndEnter(field(3, 'frequency'), '5');
    await typeAndEnter(field(4, 'q'), 'abc');

    const sent = api.setAstroEq.mock.calls.map(c => (c[1] as { bands: AstroA50EqBand[] }).bands);
    expect(sent).toHaveLength(2);
    expect(sent[0][1].gain).toBe(6);
    expect(sent[1][2].frequency).toBe(20);
  });

  it('says when the headset did not take a change', async () => {
    api.setAstroTones.mockResolvedValue(null);
    await mount(state());

    await act(async () => { fireEvent.click(screen.getByText(`${P}tones.none`)); await vi.advanceTimersByTimeAsync(0); });

    expect(screen.getByRole('alert')).toHaveTextContent(`${P}failed`);
  });

  it('says when the headset does not answer and leaves the battery unreported', async () => {
    await mount(state({
      headsetConnected: false, batteryPercent: undefined, batteryRealPercent: undefined, batteryState: undefined, externalPower: undefined,
    }));

    expect(screen.getByText(`${P}notConnected`)).toBeInTheDocument();
    expect(screen.getByText(`${P}notConnectedHint`)).toBeInTheDocument();
    expect(screen.getAllByText(`${P}notReported`).length).toBeGreaterThanOrEqual(2);
  });

  it('shows the not found state without the base station, and no tabs', async () => {
    await mount({ present: false, headsetConnected: false, firmware: [], noiseGateOptions: [], sleepOptions: [] });

    expect(screen.getByText(`${P}notFound`)).toBeInTheDocument();
    expect(screen.queryByText(`${P}tab.device`)).not.toBeInTheDocument();
  });

  it('inside the Logitech page shows every section without its own header', async () => {
    api.fetchAstroA50.mockResolvedValue(state());
    let view!: ReturnType<typeof render>;
    await act(async () => {
      view = render(<InLogitechHub.Provider value><AstroA50DevicePage /></InLogitechHub.Provider>);
    });
    await act(async () => { await vi.advanceTimersByTimeAsync(0); });

    expect(view.container.querySelector('header')).toBeNull();
    expect(screen.getByText(`${P}connected`)).toBeInTheDocument();
    expect(screen.getByText(`${P}headphonesEq`)).toBeInTheDocument();
    expect(screen.getByText(`${P}gate.night`)).toBeInTheDocument();
    expect(screen.getByText(`${P}streamPort`)).toBeInTheDocument();
  });

  it('has its own header and tabs on its own page', async () => {
    await mount(state());

    expect(document.querySelector('header')).not.toBeNull();
    expect(screen.getByText(`${P}tab.headphones`)).toBeInTheDocument();
    expect(screen.queryByText(`${P}headphonesEq`)).not.toBeInTheDocument();
  });

  it('reports a failed read', async () => {
    await mount(null);

    expect(screen.getByRole('alert')).toHaveTextContent(`${P}loadFailed`);
  });
});
