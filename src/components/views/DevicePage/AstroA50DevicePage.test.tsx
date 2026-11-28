import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AstroA50State } from '../../../api/astroA50';
import { AstroA50DevicePage } from './AstroA50DevicePage';
import { InLogitechHub } from './logitechHubContext';

vi.mock('../../../lib/i18n', () => ({
  useTranslation: () => ({
    language: 'en',
    t: (key: string, vars?: Record<string, unknown>) => (vars ? `${key}:${JSON.stringify(vars)}` : key),
  }),
}));

const api = vi.hoisted(() => ({ fetchAstroA50: vi.fn() }));
vi.mock('../../../api/astroA50', () => api);

const P = 'devices.astroA50.';

// What the user's base station reported (firmware 1.3.24), as the service sends it.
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
  sidetoneLevel: 0,
  mixBalance: 12,
  noiseGate: false,
  autoSleep: 60,
  ...over,
});

async function mount(s: AstroA50State | null) {
  api.fetchAstroA50.mockResolvedValue(s);
  await act(async () => { render(<AstroA50DevicePage />); });
  await act(async () => { await vi.advanceTimersByTimeAsync(0); });
}

describe('AstroA50DevicePage', () => {
  beforeEach(() => { vi.useFakeTimers(); vi.clearAllMocks(); });
  afterEach(() => { vi.useRealTimers(); });

  it('shows the headset as connected with its battery', async () => {
    await mount(state());

    expect(screen.getByText(`${P}connected`)).toBeInTheDocument();
    expect(screen.getByText(`${P}percent:{"percent":100}`)).toBeInTheDocument();
    expect(screen.getByText(`${P}batteryFull`)).toBeInTheDocument();
    expect(screen.queryByText(`${P}notConnectedHint`)).not.toBeInTheDocument();
  });

  it('shows the undecoded values as raw numbers and the noise gate as on or off', async () => {
    await mount(state());

    expect(screen.getByText(`${P}settingsHint`)).toBeInTheDocument();
    expect(screen.getByText(`${P}raw:{"value":0}`)).toBeInTheDocument();
    expect(screen.getByText(`${P}raw:{"value":12}`)).toBeInTheDocument();
    expect(screen.getByText(`${P}raw:{"value":60}`)).toBeInTheDocument();
    expect(screen.getByText(`${P}off`)).toBeInTheDocument();
  });

  it('lists the name and every firmware part with its type byte', async () => {
    await mount(state());

    expect(screen.getByText('A50')).toBeInTheDocument();
    expect(screen.getByText('1.3.24')).toBeInTheDocument();
    expect(screen.getByText(`${P}part:{"entity":0}`)).toBeInTheDocument();
    expect(screen.getByText('1.3.24 main')).toBeInTheDocument();
    expect(screen.getByText('0.1.262 main')).toBeInTheDocument();
    expect(screen.getByText(`${P}kind:{"kind":"0x48"}`)).toBeInTheDocument();
    expect(screen.getByText(`${P}kind:{"kind":"0x05"}`)).toBeInTheDocument();
    // The part without firmware says so instead of showing the placeholder version.
    expect(screen.queryByText('240.0.0')).not.toBeInTheDocument();
  });

  it('says when the headset does not answer and leaves the battery unreported', async () => {
    await mount(state({
      headsetConnected: false, batteryPercent: undefined, batteryRealPercent: undefined, batteryState: undefined, externalPower: undefined,
    }));

    expect(screen.getByText(`${P}notConnected`)).toBeInTheDocument();
    expect(screen.getByText(`${P}notConnectedHint`)).toBeInTheDocument();
    expect(screen.queryByText(/percent:/)).not.toBeInTheDocument();
    expect(screen.getAllByText(`${P}notReported`).length).toBeGreaterThanOrEqual(2);
  });

  it('shows the not found state without the base station', async () => {
    await mount({ present: false, headsetConnected: false, firmware: [] });

    expect(screen.getByText(`${P}notFound`)).toBeInTheDocument();
    expect(screen.queryByText(`${P}headset`)).not.toBeInTheDocument();
  });

  it('reports a failed read', async () => {
    await mount(null);

    expect(screen.getByRole('alert')).toHaveTextContent(`${P}loadFailed`);
  });

  it('leaves out its own header inside the Logitech page', async () => {
    api.fetchAstroA50.mockResolvedValue(state());
    let view!: ReturnType<typeof render>;
    await act(async () => {
      view = render(<InLogitechHub.Provider value><AstroA50DevicePage /></InLogitechHub.Provider>);
    });
    await act(async () => { await vi.advanceTimersByTimeAsync(0); });

    expect(view.container.querySelector('header')).toBeNull();
    expect(screen.getByText(`${P}connected`)).toBeInTheDocument();
  });

  it('has its own header on its own page', async () => {
    await mount(state());

    expect(document.querySelector('header')).not.toBeNull();
  });

  it('offers nothing that could change the headset', async () => {
    await mount(state());

    expect(screen.queryAllByRole('button')).toHaveLength(0);
    expect(screen.queryAllByRole('switch')).toHaveLength(0);
    expect(screen.queryAllByRole('checkbox')).toHaveLength(0);
    expect(screen.queryAllByRole('slider')).toHaveLength(0);
    expect(screen.queryAllByRole('textbox')).toHaveLength(0);
  });
});
