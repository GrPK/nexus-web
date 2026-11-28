import { useContext, useState, type ReactNode } from 'react';
import { Headphones, Mic, SlidersHorizontal } from 'lucide-react';
import {
  setAstroBalance, setAstroBrightness, setAstroEq, setAstroNoiseGate, setAstroSidetone, setAstroTones,
  type AstroA50Eq, type AstroA50EqBand, type AstroA50EqTarget, type AstroA50Gate, type AstroA50State, type AstroA50Tones,
} from '../../../api/astroA50';
import { useTranslation } from '../../../lib/i18n';
import { ChipGroup } from '../../common/ChipGroup/ChipGroup';
import { EmptyState } from '../../common/EmptyState/EmptyState';
import { Notice } from '../../common/Notice/Notice';
import { SettingRow, SettingSlider, type SettingState } from '../../common/SettingRow/SettingRow';
import { SettingsSection } from '../../common/SettingsSection/SettingsSection';
import { Spinner } from '../../common/Spinner/Spinner';
import { TextInput } from '../../common/TextInput/TextInput';
import { ViewHeader } from '../../common/ViewHeader/ViewHeader';
import { InLogitechHub } from './logitechHubContext';
import { useAstroA50 } from './useAstroA50';
import styles from './AstroA50DevicePage.module.scss';

const P = 'devices.astroA50.';
type Tab = 'device' | 'headphones' | 'microphone';
type Change = (call: () => Promise<AstroA50State | null>) => Promise<boolean>;

const TABS: readonly { key: Tab; icon: ReactNode }[] = [
  { key: 'device', icon: <SlidersHorizontal size={14} /> },
  { key: 'headphones', icon: <Headphones size={14} /> },
  { key: 'microphone', icon: <Mic size={14} /> },
];
const BATTERY_STATE_KEYS: Partial<Record<string, string>> = {
  discharging: `${P}batteryDischarging`,
  charging: `${P}batteryCharging`,
  full: `${P}batteryFull`,
  unknown: `${P}batteryUnknown`,
};
const TONES: Record<'on' | 'off', SettingState['tone']> = { on: 'good', off: 'neutral' };
const TONE_CHOICES: readonly AstroA50Tones[] = ['none', 'minimal', 'all'];
// G HUB's order; only the settings the device lists are offered.
const GATE_CHOICES: readonly AstroA50Gate[] = ['off', 'night', 'home', 'tournament'];
const CUSTOM = '__custom__';
const HEADPHONES: AstroA50EqTarget = 'headphones';
const MICROPHONE: AstroA50EqTarget = 'microphone';

/** The type byte as two hex digits, the way the base station sends it. */
const kindHex = (kind: number) => `0x${kind.toString(16).toUpperCase().padStart(2, '0')}`;
/** G HUB shows the sidetone level as a percent of the top level, rounded down. */
const sidetonePercent = (level: number, max: number) => (max > 0 ? Math.floor((level * 100) / max) : 0);
const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

interface TabProps { state: AstroA50State; change: Change }

function Value({ children }: { children: ReactNode }) {
  return <span className={styles.value}>{children}</span>;
}

function HeadsetSection({ state }: { state: AstroA50State }) {
  const { t } = useTranslation();
  const notReported = t(`${P}notReported`);
  const connected = state.headsetConnected;
  return (
    <SettingsSection title={t(`${P}headset`)} boxClassName={styles.box}>
      <SettingRow
        label={t(`${P}connection`)}
        description={connected ? undefined : t(`${P}notConnectedHint`)}
        state={{ label: t(connected ? `${P}connected` : `${P}notConnected`), tone: connected ? TONES.on : TONES.off }}
      />
      <SettingRow label={t(`${P}battery`)} disabled={!connected}>
        <Value>{state.batteryPercent === undefined ? notReported : t(`${P}percent`, { percent: state.batteryPercent })}</Value>
      </SettingRow>
      <SettingRow label={t(`${P}batteryState`)} disabled={!connected}>
        <Value>{state.batteryState ? t(BATTERY_STATE_KEYS[state.batteryState] ?? `${P}batteryUnknown`) : notReported}</Value>
      </SettingRow>
    </SettingsSection>
  );
}

function DeviceSettings({ state, change }: TabProps) {
  const { t } = useTranslation();
  const notReported = t(`${P}notReported`);
  // A slider's value while it is dragged and until the headset answers.
  const [sidetone, setSidetone] = useState<number | null>(null);
  const [balance, setBalance] = useState<number | null>(null);
  const [brightness, setBrightness] = useState<number | null>(null);
  const sidetoneMax = state.sidetoneMax ?? 0;
  const mixMax = state.mixMax ?? 0;
  const middle = mixMax / 2;
  // The slider runs from game on the left to voice on the right; the device counts the other way.
  const balancePosition = state.mixBalance === undefined ? middle : mixMax - state.mixBalance;
  const balanceText = (pos: number) => {
    if (pos === middle) return t(`${P}balanceMiddle`);
    return pos < middle ? t(`${P}balanceGame`, { n: middle - pos }) : t(`${P}balanceVoice`, { n: pos - middle });
  };
  const toneOptions = TONE_CHOICES.map(key => ({ key, label: t(`${P}tones.${key}`) }));

  return (
    <SettingsSection title={t(`${P}deviceSettings`)} boxClassName={styles.box}>
      <SettingSlider
        label={t(`${P}sidetone`)}
        trackFill
        min={0}
        max={sidetoneMax}
        step={1}
        disabled={state.sidetoneLevel === undefined || sidetoneMax <= 0}
        value={sidetone ?? state.sidetoneLevel ?? 0}
        formatValue={v => t(`${P}percent`, { percent: sidetonePercent(v, sidetoneMax) })}
        onChange={v => setSidetone(v)}
        onCommit={v => { void change(() => setAstroSidetone(v)).then(() => setSidetone(cur => (cur === v ? null : cur))); }}
      />
      <SettingSlider
        label={t(`${P}balance`)}
        description={t(`${P}balanceHint`)}
        min={0}
        max={mixMax}
        step={1}
        disabled={state.mixBalance === undefined || mixMax <= 0}
        value={balance ?? balancePosition}
        formatValue={balanceText}
        onChange={v => setBalance(v)}
        onCommit={v => { void change(() => setAstroBalance(mixMax - v)).then(() => setBalance(cur => (cur === v ? null : cur))); }}
      />
      <SettingRow label={t(`${P}volume`)} description={t(`${P}volumeHint`)}>
        <Value>{state.volumeLevel === undefined ? notReported : t(`${P}raw`, { value: state.volumeLevel })}</Value>
      </SettingRow>
      <SettingRow label={t(`${P}sleepAfter`)} description={t(`${P}sleepHint`)}>
        <Value>{state.sleepMinutes === undefined ? notReported : t(`${P}minutes`, { n: state.sleepMinutes })}</Value>
      </SettingRow>
      <SettingSlider
        label={t(`${P}brightness`)}
        trackFill
        min={0}
        max={100}
        step={1}
        disabled={state.brightness === undefined}
        value={brightness ?? state.brightness ?? 0}
        formatValue={v => t(`${P}percent`, { percent: v })}
        onChange={v => setBrightness(v)}
        onCommit={v => { void change(() => setAstroBrightness(v)).then(() => setBrightness(cur => (cur === v ? null : cur))); }}
      />
      <SettingRow label={t(`${P}sounds`)} disabled={state.tones === undefined}>
        <ChipGroup
          ariaLabel={t(`${P}sounds`)}
          options={toneOptions}
          activeKey={state.tones ?? ''}
          onChange={key => { void change(() => setAstroTones(key as AstroA50Tones)); }}
        />
      </SettingRow>
    </SettingsSection>
  );
}

function DeviceSection({ state }: { state: AstroA50State }) {
  const { t } = useTranslation();
  const notReported = t(`${P}notReported`);
  return (
    <SettingsSection title={t(`${P}device`)} description={t(`${P}firmwareHint`)} boxClassName={styles.box}>
      <SettingRow label={t(`${P}name`)}><Value>{state.name || notReported}</Value></SettingRow>
      <SettingRow label={t(`${P}firmware`)}><Value>{state.firmwareVersion || notReported}</Value></SettingRow>
      {state.firmware.map(part => (
        <SettingRow key={part.entity} label={t(`${P}part`, { entity: part.entity })}>
          <Value>
            {part.valid ? [part.version, part.branch].filter(Boolean).join(' ') : notReported}
            <span className={styles.kind}>{t(`${P}kind`, { kind: kindHex(part.kind) })}</span>
          </Value>
        </SettingRow>
      ))}
    </SettingsSection>
  );
}

type Field = 'frequency' | 'gain' | 'q';
const FIELDS: readonly Field[] = ['frequency', 'gain', 'q'];

const formatField = (field: Field, band: AstroA50EqBand) =>
  field === 'frequency' ? String(Math.round(band.frequency)) : field === 'gain' ? band.gain.toFixed(2) : band.q.toFixed(3);

/** A typed value brought into the band's range on the device's own steps, or null when it is not a number. */
function parseField(field: Field, typed: string, eq: AstroA50Eq): number | null {
  const n = Number(typed.trim().replace(',', '.').replace('−', '-'));
  if (typed.trim() === '' || !Number.isFinite(n)) return null;
  if (field === 'frequency') return Math.round(clamp(n, eq.minFrequency, eq.maxFrequency));
  if (field === 'gain') {
    // Steps per dB (20 for 0.05 dB): multiplying back by the step itself would leave float noise (60 x 0.05 = 3.0000000000000004).
    const perDb = Math.round(1 / eq.gainStep);
    return Math.round(clamp(n, eq.minGain, eq.maxGain) * perDb) / perDb;
  }
  return Math.round(clamp(n, eq.minQ, eq.maxQ) * 32) / 32;
}

/** One parametric EQ: the curated presets and the ten bands, each with frequency, gain and Q. */
function EqSection({ target, eq, change, title }: { target: AstroA50EqTarget; eq: AstroA50Eq; change: Change; title: string }) {
  const { t } = useTranslation();
  // Bumped to put a field back to the stored value after an entry that changed nothing.
  const [nonce, setNonce] = useState(0);
  const presetOptions = [
    ...eq.presets.map(name => ({ key: name, label: name })),
    ...(eq.preset ? [] : [{ key: CUSTOM, label: t(`${P}custom`), disabled: true }]),
  ];
  const fieldLabel = (field: Field) => t(`${P}${field}`);
  const commit = (index: number, field: Field, typed: string) => {
    const value = parseField(field, typed, eq);
    const band = eq.bands[index];
    if (value === null || value === band[field]) {
      setNonce(n => n + 1);
      return;
    }
    const bands = eq.bands.map((b, i) => (i === index ? { ...b, [field]: value } : b));
    void change(() => setAstroEq(target, { bands })).then(() => setNonce(n => n + 1));
  };

  return (
    <SettingsSection
      title={title}
      description={t(`${P}eqHint`, { min: eq.minFrequency, max: eq.maxFrequency })}
      boxClassName={styles.box}
    >
      <SettingRow label={t(`${P}preset`)}>
        <ChipGroup
          ariaLabel={t(`${P}preset`)}
          options={presetOptions}
          activeKey={eq.preset ?? CUSTOM}
          wrap
          onChange={key => { if (key !== CUSTOM) void change(() => setAstroEq(target, { preset: key })); }}
        />
      </SettingRow>
      <div className={styles.bands} role="table" aria-label={title}>
        <div className={styles.bandHead} role="row">
          <span role="columnheader" />
          {FIELDS.map(field => <span key={field} role="columnheader">{fieldLabel(field)}</span>)}
        </div>
        {eq.bands.map((band, index) => (
          <div key={`${index}-${nonce}`} className={styles.band} role="row">
            <span className={styles.bandName} role="rowheader">{t(`${P}band`, { n: index + 1 })}</span>
            {FIELDS.map(field => (
              <span key={field} role="cell" className={styles.bandCell}>
                <TextInput
                  size="sm"
                  mono
                  align="right"
                  value={formatField(field, band)}
                  ariaLabel={t(`${P}bandField`, { n: index + 1, field: fieldLabel(field) })}
                  onSubmit={typed => commit(index, field, typed)}
                  onBlur={typed => { if (typed !== formatField(field, band)) commit(index, field, typed); }}
                />
                <span className={styles.unit}>{field === 'q' ? null : t(`${P}unit.${field}`)}</span>
              </span>
            ))}
          </div>
        ))}
      </div>
    </SettingsSection>
  );
}

function NotDecoded({ text }: { text: string }) {
  return <SettingsSection boxClassName={styles.box}><SettingRow description={text} /></SettingsSection>;
}

function DeviceTab({ state, change }: TabProps) {
  return (
    <>
      <HeadsetSection state={state} />
      <DeviceSettings state={state} change={change} />
      <DeviceSection state={state} />
    </>
  );
}

function HeadphonesTab({ state, change }: TabProps) {
  const { t } = useTranslation();
  return state.headphoneEq
    ? <EqSection target={HEADPHONES} eq={state.headphoneEq} change={change} title={t(`${P}headphonesEq`)} />
    : <NotDecoded text={t(`${P}eqNotRead`)} />;
}

function MicrophoneTab({ state, change }: TabProps) {
  const { t } = useTranslation();
  const gateOptions = GATE_CHOICES
    .filter(key => state.noiseGateOptions.includes(key))
    .map(key => ({ key, label: t(`${P}gate.${key}`) }));
  return (
    <>
      <SettingsSection title={t(`${P}noiseGate`)} description={t(`${P}noiseGateHint`)} boxClassName={styles.box}>
        <SettingRow label={t(`${P}noiseGate`)} disabled={state.noiseGate === undefined}>
          <ChipGroup
            ariaLabel={t(`${P}noiseGate`)}
            options={gateOptions}
            activeKey={state.noiseGate ?? ''}
            onChange={key => { void change(() => setAstroNoiseGate(key as AstroA50Gate)); }}
          />
        </SettingRow>
      </SettingsSection>
      {state.micEq
        ? <EqSection target={MICROPHONE} eq={state.micEq} change={change} title={t(`${P}micEq`)} />
        : <NotDecoded text={t(`${P}eqNotRead`)} />}
    </>
  );
}

/**
 * The Astro A50 (5th generation) page, laid out like G HUB's: the device settings, the headphone
 * EQ, and the microphone (noise gate and EQ). Every change is read back from the headset before it
 * shows. The device volume and the sleep timer are only shown: changing them is not decoded yet.
 */
export function AstroA50DevicePage() {
  const { t } = useTranslation();
  const [tab, setTab] = useState<Tab>('device');
  // Inside the Logitech page that page's tab row names the headset, so no header of its own and
  // every section one under the other, like the other Logitech devices.
  const embedded = useContext(InLogitechHub);
  const { state, loadFailed, failure, change } = useAstroA50();

  return (
    <div className={styles.page}>
      {!embedded && (
        <ViewHeader
          // eslint-disable-next-line i18next/no-literal-string -- brand + model name
          title="Astro A50"
          tabs={state?.present ? TABS.map(({ key, icon }) => ({ key, icon, label: t(`${P}tab.${key}`) })) : undefined}
          activeTab={tab}
          onTabChange={key => setTab(key as Tab)}
        />
      )}
      <div className={styles.body}>
        {failure && <Notice tone="critical" role="alert">{t(failure)}</Notice>}
        {loadFailed && <Notice tone="critical" role="alert">{t(`${P}loadFailed`)}</Notice>}
        {!state && !loadFailed && <div className={styles.loading}><Spinner size={28} /></div>}
        {state && !state.present && (
          <EmptyState icon={<Headphones size={40} />} title={t(`${P}notFound`)} hint={t(`${P}notFoundHint`)} />
        )}
        {state?.present && (
          <div className={styles.tab}>
            {(embedded || tab === 'device') && <DeviceTab state={state} change={change} />}
            {(embedded || tab === 'headphones') && <HeadphonesTab state={state} change={change} />}
            {(embedded || tab === 'microphone') && <MicrophoneTab state={state} change={change} />}
          </div>
        )}
      </div>
    </div>
  );
}
