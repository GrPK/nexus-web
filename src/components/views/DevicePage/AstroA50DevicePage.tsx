import { useContext, type ReactNode } from 'react';
import { Headphones } from 'lucide-react';
import type { AstroA50State } from '../../../api/astroA50';
import { useTranslation } from '../../../lib/i18n';
import { EmptyState } from '../../common/EmptyState/EmptyState';
import { Notice } from '../../common/Notice/Notice';
import { SettingRow, type SettingState } from '../../common/SettingRow/SettingRow';
import { SettingsSection } from '../../common/SettingsSection/SettingsSection';
import { Spinner } from '../../common/Spinner/Spinner';
import { ViewHeader } from '../../common/ViewHeader/ViewHeader';
import { InLogitechHub } from './logitechHubContext';
import { useAstroA50 } from './useAstroA50';
import styles from './AstroA50DevicePage.module.scss';

const P = 'devices.astroA50.';
const BATTERY_STATE_KEYS: Partial<Record<string, string>> = {
  discharging: `${P}batteryDischarging`,
  charging: `${P}batteryCharging`,
  full: `${P}batteryFull`,
  unknown: `${P}batteryUnknown`,
};

const TONES: Record<'on' | 'off', SettingState['tone']> = { on: 'good', off: 'neutral' };

/** The type byte as two hex digits, the way the base station sends it. */
const kindHex = (kind: number) => `0x${kind.toString(16).toUpperCase().padStart(2, '0')}`;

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

function SettingsValues({ state }: { state: AstroA50State }) {
  const { t } = useTranslation();
  const notReported = t(`${P}notReported`);
  const raw = (value: number | undefined) => (value === undefined ? notReported : t(`${P}raw`, { value }));
  return (
    <SettingsSection title={t(`${P}settings`)} description={t(`${P}settingsHint`)} boxClassName={styles.box}>
      <SettingRow label={t(`${P}sidetone`)}><Value>{raw(state.sidetoneLevel)}</Value></SettingRow>
      <SettingRow label={t(`${P}mix`)}><Value>{raw(state.mixBalance)}</Value></SettingRow>
      <SettingRow label={t(`${P}noiseGate`)}>
        <Value>{state.noiseGate === undefined ? notReported : t(state.noiseGate ? `${P}on` : `${P}off`)}</Value>
      </SettingRow>
      <SettingRow label={t(`${P}autoSleep`)}><Value>{raw(state.autoSleep)}</Value></SettingRow>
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

/** The Astro A50 (5th generation) page: what its base station reports. Read-only: nothing here changes the headset. */
export function AstroA50DevicePage() {
  const { t } = useTranslation();
  // Inside the Logitech page that page's tab row names the headset, so no header of its own.
  const embedded = useContext(InLogitechHub);
  const { state, loadFailed } = useAstroA50();

  return (
    <div className={styles.page}>
      {!embedded && (
        <ViewHeader
          // eslint-disable-next-line i18next/no-literal-string -- brand + model name
          title="Astro A50"
        />
      )}
      <div className={styles.body}>
        {loadFailed && <Notice tone="critical" role="alert">{t(`${P}loadFailed`)}</Notice>}
        {!state && !loadFailed && <div className={styles.loading}><Spinner size={28} /></div>}
        {state && !state.present && (
          <EmptyState icon={<Headphones size={40} />} title={t(`${P}notFound`)} hint={t(`${P}notFoundHint`)} />
        )}
        {state?.present && (
          <>
            <HeadsetSection state={state} />
            <SettingsValues state={state} />
            <DeviceSection state={state} />
          </>
        )}
      </div>
    </div>
  );
}
