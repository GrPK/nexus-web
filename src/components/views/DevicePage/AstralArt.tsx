// Flat drawings of a ROG Astral card for its device page, plain SVG: the card from
// the side and from its end (Level Sense turns them), the curved arrows that light up
// the way the card moved, the card's 12V-2x6 power connector with each pin's
// current colored by its state (Power detector), and the circuit board with its
// temperatures around the GPU chip (Thermal map).
import { useId, type ReactNode } from 'react';
import { connectorTone, heatColor, type BoardSpot, type PinTone, type StageExtent } from './astralUtils';

// Ids inside an inline SVG are page-wide, so each drawing prefixes its own.
function useSvgIds(): (name: string) => string {
  const base = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  return (name: string) => `${base}-${name}`;
}

const FONT = 'Segoe UI, Arial, sans-serif';
// Colors that sit on the page surface; the page stylesheet sets the --astral-* values per theme.
const LABEL = 'var(--astral-label, var(--text-dim))';
const NAME_COLOR = 'var(--astral-name, var(--text))';

// ── Level Sense ─────────────────────────────────────────────────────────────────

// Real card proportions, flat shapes, all measured from this body box. The side view
// turns about the bracket, so it is shown through a square centered there.
const BODY = { l: 30, t: 40, r: 478, b: 227, cy: 133 };
export const SAG_PIVOT = [22, BODY.cy] as const;
const SAG_HALF = 540;
export const SAG_VIEW = `${SAG_PIVOT[0] - SAG_HALF} ${SAG_PIVOT[1] - SAG_HALF} ${2 * SAG_HALF} ${2 * SAG_HALF}`;
/** The side view plus its arrow, in view units. */
export const SAG_EXTENT: StageExtent = { x0: 14, x1: 548, y0: 40, y1: 243, half: SAG_HALF, pivot: SAG_PIVOT };

// The end view leans about the bottom edge, where the card sits in its PCIe slot.
export const TILT_PIVOT = [147, BODY.b] as const;
const TILT_HALF = 300;
export const TILT_VIEW = `${TILT_PIVOT[0] - TILT_HALF} ${TILT_PIVOT[1] - TILT_HALF} ${2 * TILT_HALF} ${2 * TILT_HALF}`;
/** Symmetric about the slot, so the upright line runs through the middle of the card. */
export const TILT_EXTENT: StageExtent = {
  x0: TILT_PIVOT[0] - 165, x1: TILT_PIVOT[0] + 165, y0: BODY.t - 90, y1: BODY.b + 6, half: TILT_HALF, pivot: TILT_PIVOT,
};

const FRAME = '#23272d';
const EDGE = '#4b525c';
const DARK = '#0d0f12';
const METAL = '#9aa1ab';

// One fan, drawn once as a symbol: frame ring, swept blades and the hub.
const BLADES = Array.from({ length: 11 }, (_, i) => (i * 360) / 11);
const BLADE = 'M0 -12 C11 -19 15 -31 9 -41 L-1 -41 C3 -31 -1 -21 -9 -10 Z';

/** Fan side of a triple-fan card: bracket on the left, plate outline behind the fans, PCIe fingers below. */
export function AstralSideView() {
  const id = useSvgIds();
  return (
    <svg viewBox={SAG_VIEW} xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <path id={id('blade')} d={BLADE} fill="#3a3f47" stroke="#11141a" strokeWidth="0.8" />
        <symbol id={id('fan')} viewBox="-47 -47 94 94">
          <circle r="46" fill={DARK} stroke="#3a4048" strokeWidth="2" />
          {BLADES.map(a => <use key={a} href={`#${id('blade')}`} transform={`rotate(${a.toFixed(2)})`} />)}
          <circle r="12.5" fill="#5a616b" stroke={DARK} />
        </symbol>
      </defs>
      <path d="M14 70 H30 V252 H20 V246 H14 Z" fill={METAL} />
      {/* PCIe edge connector with its key notch */}
      <path d="M95 227 H215 V243 H124 V237 H118 V243 H95 Z" fill="#cbd2db" />
      <rect x={BODY.l} y={BODY.t} width={BODY.r - BODY.l} height={BODY.b - BODY.t} rx="9" fill={FRAME} stroke={EDGE} strokeWidth="1.5" />
      <path d="M38 52 H290 L338 98 V215 H38 Z" fill="none" stroke={EDGE} strokeWidth="1.5" strokeLinejoin="round" />
      {[104, 251, 400].map(x => <use key={x} href={`#${id('fan')}`} x={x - 74} y={BODY.cy - 74} width="148" height="148" />)}
    </svg>
  );
}

/** The card seen from its free end: the fan shroud, the fin stack and the backplate. */
export function AstralEndView() {
  const id = useSvgIds();
  const x = 100;
  return (
    <svg viewBox={TILT_VIEW} xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <pattern id={id('fins')} width="20" height="5" patternUnits="userSpaceOnUse">
          <rect width="20" height="5" fill={DARK} /><rect width="20" height="1.6" fill="#3a3f47" />
        </pattern>
      </defs>
      <rect x={x} y={BODY.t} width="95" height={BODY.b - BODY.t} rx="5" fill={FRAME} stroke={EDGE} strokeWidth="1.5" />
      <rect x={x + 26} y={BODY.t + 8} width="57" height={BODY.b - BODY.t - 16} fill={`url(#${id('fins')})`} stroke={EDGE} />
      <rect x={x + 84} y={BODY.t} width="11" height={BODY.b - BODY.t} rx="3" fill={FRAME} stroke={EDGE} strokeWidth="1.5" />
    </svg>
  );
}

/** The two sides' names, level with the middle of the card on either side of the upright line; they hold still while the card leans. */
export function AstralTiltLabels({ fans, backplate }: { fans: string; backplate: string }) {
  return (
    <svg viewBox={TILT_VIEW} xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <text x={TILT_PIVOT[0] - 70} y="150" textAnchor="end" fontFamily={FONT} fontSize="19" fill={LABEL}>{fans}</text>
      <text x={TILT_PIVOT[0] + 70} y="150" textAnchor="start" fontFamily={FONT} fontSize="19" fill={LABEL}>{backplate}</text>
    </svg>
  );
}

// Neutral tones: the track and the lit end never carry a state color.
const LIT = 'var(--astral-lit, var(--text))';
const TRACK = 'var(--astral-track, var(--text))';
const PLUS = '+';
const MINUS = '-';

interface ArcArrowProps {
  viewBox: string;
  cx: number;
  cy: number;
  r: number;
  /** From a0 to a1 in degrees, screen convention (0 = right, +90 = down); the + end is at a1. */
  a0: number;
  a1: number;
  /** Which end lights up: 1 the + end, -1 the - end, 0 neither. */
  on: -1 | 0 | 1;
  /** Sizes everything drawn here (heads, markers, strokes) so both views show it the same size on screen. */
  k?: number;
  signGap: number;
}

/** A curved double arrow on a circle around (cx, cy). The end the card moved toward fills with the color and grows a little. */
export function AstralArcArrow({ viewBox, cx, cy, r, a0, a1, on, k = 1, signGap }: ArcArrowProps) {
  const rad = (d: number) => (d * Math.PI) / 180;
  const at = (a: number, rr = r): [number, number] => [cx + rr * Math.cos(rad(a)), cy + rr * Math.sin(rad(a))];
  const n = (v: number) => v.toFixed(1);
  const head = 18 * k;
  // Leave room for the heads at both ends; the heads point along the arc.
  const span = a1 - a0;
  const trim = (head / r) * (180 / Math.PI) * Math.sign(span);
  const s0 = at(a0 + trim);
  const s1 = at(a1 - trim);
  const large = Math.abs(span - 2 * trim) > 180 ? 1 : 0;
  const sweep = span > 0 ? 1 : 0;
  const arc = `M${n(s0[0])} ${n(s0[1])} A${r} ${r} 0 ${large} ${sweep} ${n(s1[0])} ${n(s1[1])}`;
  const arrowHead = (a: number, dir: number, active: boolean) => {
    // The tangent of an increasing angle is (-sin, cos); the + end points along it, the - end against.
    const tx = -Math.sin(rad(a)) * dir;
    const ty = Math.cos(rad(a)) * dir;
    const tip = at(a);
    const size = active ? head * 1.15 : head;
    const base = [tip[0] - tx * size, tip[1] - ty * size];
    const w = size * 0.62;
    const d = `M${n(tip[0])} ${n(tip[1])} L${n(base[0] - ty * w)} ${n(base[1] + tx * w)} `
      + `Q${n(base[0] + tx * size * 0.25)} ${n(base[1] + ty * size * 0.25)} ${n(base[0] + ty * w)} ${n(base[1] - tx * w)} Z`;
    return <path d={d} fill={active ? LIT : '#6b7280'} />;
  };
  const sign = (a: number, text: string, active: boolean): ReactNode => {
    const p = at(a, r + signGap * k);
    return (
      <g>
        <circle cx={n(p[0])} cy={n(p[1])} r={15 * k} fill={active ? 'var(--accent)' : '#2a2e35'} stroke={active ? 'var(--accent)' : '#4b525c'} strokeWidth={1.5 * k} />
        <text x={n(p[0])} y={n(p[1] + 6.5 * k)} textAnchor="middle" fontFamily={FONT} fontSize={20 * k} fontWeight="700"
          fill={active ? 'var(--accent-text)' : '#cbd2db'}>{text}</text>
      </g>
    );
  };
  return (
    <svg viewBox={viewBox} xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path d={arc} fill="none" stroke={TRACK} strokeWidth={12 * k} strokeLinecap="round" strokeOpacity="0.18" />
      <path d={arc} fill="none" stroke={TRACK} strokeWidth={5 * k} strokeLinecap="round" strokeOpacity="0.5" />
      {arrowHead(a1, Math.sign(span), on > 0)}
      {arrowHead(a0, -Math.sign(span), on < 0)}
      {sign(a1, PLUS, on > 0)}
      {sign(a0, MINUS, on < 0)}
    </svg>
  );
}

// ── Power detector ──────────────────────────────────────────────────────────────

// Green for fine, amber for a heads-up, red for a fault; the page stylesheet sets the --astral-* values per theme.
const OK_COLOR = 'var(--astral-ok, var(--good))';
const CAUTION_COLOR = 'var(--astral-caution, var(--warn))';
const FAULT_COLOR = 'var(--astral-fault, var(--bad))';
const FAULT_TEXT = 'var(--astral-fault-text, var(--bad))';
const PIN_COLOR: Record<PinTone, string> = { green: OK_COLOR, yellow: CAUTION_COLOR, red: FAULT_COLOR };
const CONNECTOR_NAME = '12V-2X6';
const PIN_RAIL = '12V';

interface ConnectorProps {
  /** Each 12V pin's current in amps and its tone, pin 1 first. */
  pins: readonly { amps: number; tone: PinTone; label: string }[];
  label: string;
}

/**
 * The card's 12V-2x6 connector seen from the front, headed by its state: the latch on top over the six 12V pins (with their reading), the six
 * ground pins under them, the four sense pins at the bottom and the pin numbers below.
 */
export function AstralConnector({ pins, label }: ConnectorProps) {
  const cell = 84;
  const gap = 8;
  const x0 = 320 - (6 * cell + 5 * gap) / 2;
  const values = [0, 1, 2, 3, 4, 5].map(i => (Number.isFinite(pins[i]?.amps) ? pins[i].amps : 0));
  const states = [0, 1, 2, 3, 4, 5].map(i => pins[i]?.tone ?? 'green');
  const status = connectorTone(states);
  const warn = status === 'red' ? FAULT_TEXT : CAUTION_COLOR;
  return (
    <svg viewBox="0 0 640 340" xmlns="http://www.w3.org/2000/svg" role="group" aria-label={label}>
      {status === 'green' ? (
        <g>
          <circle cx="268" cy="25" r="13" fill="none" stroke={OK_COLOR} strokeWidth="2.6" />
          <path d="M261.5 25.5 L266.5 30.5 L275 20.5" fill="none" stroke={OK_COLOR} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      ) : (
        <g>
          <path d="M268 11 L282 37 H254 Z" fill="none" stroke={warn} strokeWidth="2.6" strokeLinejoin="round" />
          <path d="M268 20 V28" stroke={warn} strokeWidth="2.8" strokeLinecap="round" />
          <circle cx="268" cy="32.5" r="1.7" fill={warn} />
        </g>
      )}
      <text x="292" y="33" fontFamily={FONT} fontSize="22" fontWeight="700" fill={status === 'green' ? NAME_COLOR : warn}>{CONNECTOR_NAME}</text>
      <g transform="translate(0 56)">
        <rect x="276" y="10" width="88" height="24" rx="5" fill="#2a2e35" stroke="#4b525c" strokeWidth="2" />
        <rect x="34" y="30" width="572" height="178" rx="16" fill="#1c1f24" stroke="#4b525c" strokeWidth="2.5" />
        {values.map((v, i) => {
          const x = x0 + i * (cell + gap);
          const fill = PIN_COLOR[states[i]];
          return (
            <g key={i} role="group" aria-label={pins[i]?.label}>
              <rect x={x} y="46" width={cell} height="72" rx="8" fill={fill} fillOpacity="0.16" stroke={fill} strokeWidth="2.5" />
              <text x={x + cell / 2} y="77" textAnchor="middle" fontFamily={FONT} fontSize="15" fill="#cbd2db">{PIN_RAIL}</text>
              <text x={x + cell / 2} y="104" textAnchor="middle" fontFamily={FONT} fontSize="20" fontWeight="700" fill="#f3f4f6">{`${v.toFixed(2)} A`}</text>
              <rect x={x} y="128" width={cell} height="64" rx="8" fill="#2a2e35" stroke="#3a3f47" strokeWidth="2" />
              <rect x={x + cell / 2 - 13} y="147" width="26" height="26" rx="4" fill="#0b0c0f" />
              <text x={x + cell / 2} y="268" textAnchor="middle" fontFamily={FONT} fontSize="17" fill={LABEL}>{i + 1}</text>
            </g>
          );
        })}
        {/* the sense pins sit in a strip of their own below the ground row */}
        <rect x="214" y="208" width="212" height="22" rx="6" fill="#1c1f24" stroke="#4b525c" strokeWidth="2" />
        {[0, 1, 2, 3].map(i => <rect key={i} x={236 + i * 46} y="213" width="30" height="12" rx="3" fill="#0b0c0f" />)}
      </g>
    </svg>
  );
}

// ── Thermal map ─────────────────────────────────────────────────────────────────

/** Where a reading sits: one of the four board zones, the GPU chip, or the memory chips. */
export type BoardSpotKey = BoardSpot | 'gpu' | 'memory';

export interface BoardReading {
  spot: BoardSpotKey;
  /** In °C, for the glow; absent without a reading. */
  celsius?: number;
  /** The reading as shown, in the user's unit. */
  text: string;
  /** The spot's name, shown above its reading. */
  name: string;
  /** A second reading in the same box, beside the first (the hot spot beside the GPU core). */
  second?: { name: string; text: string };
}

type Box = readonly [x: number, y: number, w: number, h: number];

const BOARD_W = 960;
const COPPER = '#c08a55';
const SILK = '#e5e7eb';
const MASK_HOLE = '#060709';
const READING_TEXT = '#f5f6f7';
const READING_NAME = '#aeb5bf';
const NO_READING = '#4b525c';
const steps = (from: number, to: number, step: number) => Array.from({ length: Math.ceil((to - from) / step) }, (_, i) => from + i * step);
const count = (n: number) => Array.from({ length: n }, (_, i) => i);

// The board as GPU Tweak III lays it out, with the RTX 5090's 16 GDDR7 chips around the GPU: four above, five on each side, two below.
const PACKAGE: Box = [222, 116, 196, 180];
const DIE: Box = [252, 150, 136, 112];
const VRAM_TOP: readonly Box[] = count(4).map((i): Box => [235 + i * 44, 70, 38, 30]);
const VRAM_LEFT: readonly Box[] = count(5).map((i): Box => [168, 124 + i * 34, 40, 28]);
const VRAM_RIGHT: readonly Box[] = count(5).map((i): Box => [432, 124 + i * 34, 40, 28]);
const VRAM_BOTTOM: readonly Box[] = count(2).map((i): Box => [277 + i * 48, 312, 38, 30]);
const VRAM = [...VRAM_TOP, ...VRAM_LEFT, ...VRAM_RIGHT, ...VRAM_BOTTOM];
// Power phases: a choke and its power stage per row, on both sides of the GPU.
const PHASE_ROWS = count(7).map(i => 48 + i * 46);
const CAP_ROWS = count(8).map(i => 62 + i * 40);
const COOLER_HOLES = [[204, 104], [436, 104], [204, 308], [436, 308]] as const;
const CORNER_HOLES = [[24, 24], [936, 24], [24, 376], [936, 376]] as const;
const EDGE_VIAS = [
  ...steps(44, 760, 16).map(x => [x, 16]), ...steps(44, 920, 16).map(x => [x, 384]),
  ...steps(44, 360, 16).map(y => [15, y]), ...steps(70, 360, 16).map(y => [945, y]),
] as const;
// Small parts scattered over the right end, in a fixed pattern.
const MICRO = count(46).map(i => [694 + ((i * 47) % 236), 118 + ((i * 71) % 222), i % 3 === 0] as const);
const CONTROLLERS = [[700, 212, 32], [770, 276, 22], [842, 226, 26]] as const;

// Memory fan-out from every chip to the package, the 12V feed to the right phases, and the controller lines.
const TRACES = [
  ...VRAM_TOP.flatMap(([x, y, , h]) => count(3).map(k => `M${x + 9 + k * 10} ${y + h} V${PACKAGE[1]}`)),
  ...VRAM_BOTTOM.flatMap(([x, y]) => count(3).map(k => `M${x + 9 + k * 10} ${y} V${PACKAGE[1] + PACKAGE[3]}`)),
  ...VRAM_LEFT.flatMap(([x, y, w]) => count(3).map(k => `M${x + w} ${y + 6 + k * 8} H${PACKAGE[0]}`)),
  ...VRAM_RIGHT.flatMap(([x, y]) => count(3).map(k => `M${x} ${y + 6 + k * 8} H${PACKAGE[0] + PACKAGE[2]}`)),
  'M780 60 H700 L668 92', 'M780 66 H704 L672 98', 'M780 72 H708 L676 104',
  'M700 220 H676 L668 212 H630', 'M700 228 H630', 'M700 236 H676 L668 244 H630', 'M770 286 H748 L732 270 V248', 'M842 238 H760 L748 226',
].join(' ');

/** Readings sit where GPU Tweak III puts them; the GPU core and the memory share the chip in the middle. */
const SPOT_AT: Record<BoardSpotKey, readonly [number, number]> = {
  top: [320, 85],
  left: [72, 206],
  right: [564, 206],
  bottom: [217, 327],
  gpu: [320, 181],
  memory: [320, 233],
};

// Rough text width for sizing a reading's box: CJK glyphs are about a square, the rest a little over half the size.
const textWidth = (s: string, size: number) => [...s].reduce((w, ch) => w + ((ch.codePointAt(0) ?? 0) > 0x2e80 ? size : size * 0.56), 0);

/** A 0402-size part: a dark body with copper ends. */
function Smd({ x, y, vertical = false }: { x: number; y: number; vertical?: boolean }) {
  const [w, h] = vertical ? [3.5, 7] : [7, 3.5];
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx="0.6" fill="#2c3036" />
      {vertical ? (
        <>
          <rect x={x} y={y} width={w} height="2" fill={COPPER} fillOpacity="0.75" />
          <rect x={x} y={y + h - 2} width={w} height="2" fill={COPPER} fillOpacity="0.75" />
        </>
      ) : (
        <>
          <rect x={x} y={y} width="2" height={h} fill={COPPER} fillOpacity="0.75" />
          <rect x={x + w - 2} y={y} width="2" height={h} fill={COPPER} fillOpacity="0.75" />
        </>
      )}
    </g>
  );
}

/**
 * The card's circuit board seen from the front, laid out like GPU Tweak III's thermal map: the GPU in the middle with its
 * memory around it, the power phases on both sides, capacitors and the 12V-2x6 connector at the right end. Each reading sits
 * on its spot with a soft glow in its temperature's color; the memory's glow lies over every memory chip.
 */
export function AstralBoardMap({ readings, label }: { readings: readonly BoardReading[]; label: string }) {
  const id = useSvgIds();
  const url = (name: string) => `url(#${id(name)})`;
  const chip = (x: number, y: number, size: number) => (
    <g key={`${x}-${y}`}>
      <rect x={x} y={y} width={size} height={size} rx="2" fill={url('stage')} stroke="#0b0d10" strokeWidth="1" />
      <circle cx={x + 4} cy={y + 4} r="1.4" fill="#4a515a" />
    </g>
  );
  const choke = (x: number, y: number, w: number, h: number) => (
    <g key={`${x}-${y}`}>
      <rect x={x} y={y} width={w} height={h} rx="5" fill={url('choke')} stroke="#2b3037" strokeWidth="1" />
      <rect x={x + 4} y={y + 4} width={w - 8} height={h - 8} rx="3" fill={url('choke-top')} />
      <rect x={x + 6} y={y + 5} width={w - 12} height="1.2" fill="#fff" fillOpacity="0.14" />
    </g>
  );
  const cap = (cx: number, cy: number, r: number) => (
    <g key={`${cx}-${cy}`}>
      <circle cx={cx} cy={cy} r={r + 2.5} fill="none" stroke={SILK} strokeOpacity="0.14" strokeWidth="0.9" />
      <circle cx={cx} cy={cy} r={r} fill={url('cap')} stroke="#2a2e35" strokeWidth="1" />
      <circle cx={cx} cy={cy} r={r * 0.45} fill="none" stroke="#30353c" strokeWidth="1.2" />
    </g>
  );
  const [px, py, pw, ph] = PACKAGE;
  const [dx, dy, dw, dh] = DIE;
  return (
    <svg viewBox="0 0 960 400" xmlns="http://www.w3.org/2000/svg" role="group" aria-label={label}>
      <defs>
        <linearGradient id={id('mask')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#171b20" /><stop offset="1" stopColor="#0f1215" />
        </linearGradient>
        <radialGradient id={id('vignette')} cx="0.33" cy="0.52" r="0.55">
          <stop offset="0" stopColor="#232a31" stopOpacity="0.9" /><stop offset="1" stopColor="#232a31" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={id('choke')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#868d97" /><stop offset="1" stopColor="#474d55" />
        </linearGradient>
        <linearGradient id={id('choke-top')} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#6a717a" /><stop offset="1" stopColor="#3a3f46" />
        </linearGradient>
        <linearGradient id={id('stage')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#30353d" /><stop offset="1" stopColor="#16191d" />
        </linearGradient>
        <linearGradient id={id('vram')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2a2f36" /><stop offset="1" stopColor="#141619" />
        </linearGradient>
        <linearGradient id={id('substrate')} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#1f2a25" /><stop offset="1" stopColor="#141b18" />
        </linearGradient>
        <linearGradient id={id('die')} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#47505c" /><stop offset="0.45" stopColor="#1c2027" /><stop offset="1" stopColor="#2a3038" />
        </linearGradient>
        <radialGradient id={id('cap')} cx="0.4" cy="0.35" r="0.7">
          <stop offset="0" stopColor="#a2a9b2" /><stop offset="0.7" stopColor="#5b616a" /><stop offset="1" stopColor="#3b4047" />
        </radialGradient>
        {readings.map(r => r.celsius !== undefined && (
          <radialGradient key={r.spot} id={id(`glow-${r.spot}`)}>
            <stop offset="0" stopColor={heatColor(r.celsius)} stopOpacity={r.spot === 'memory' ? 0.42 : 0.5} />
            <stop offset="1" stopColor={heatColor(r.celsius)} stopOpacity="0" />
          </radialGradient>
        ))}
      </defs>

      {/* solder mask, with copper planes under both phase sections showing through */}
      <rect x="8" y="8" width="944" height="384" rx="18" fill={url('mask')} stroke="#2f353d" strokeWidth="1.5" />
      <rect x="8" y="8" width="944" height="384" rx="18" fill={url('vignette')} />
      {[[40, 36, 124, 330], [482, 36, 150, 330]].map(([x, y, w, h]) => (
        <rect key={x} x={x} y={y} width={w} height={h} rx="8" fill={COPPER} fillOpacity="0.05" stroke={COPPER} strokeOpacity="0.12" strokeWidth="1" />
      ))}
      <path d={TRACES} fill="none" stroke={COPPER} strokeOpacity="0.32" strokeWidth="1.1" />
      {COOLER_HOLES.map(([cx, cy]) => (
        <g key={`${cx}-${cy}`}><circle cx={cx} cy={cy} r="8" fill={COPPER} fillOpacity="0.35" /><circle cx={cx} cy={cy} r="4.6" fill={MASK_HOLE} /></g>
      ))}
      {EDGE_VIAS.map(([cx, cy]) => (
        <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="1.7" fill="#08090b" stroke={COPPER} strokeOpacity="0.4" strokeWidth="0.9" />
      ))}
      {CORNER_HOLES.map(([cx, cy]) => (
        <g key={`${cx}-${cy}`}><circle cx={cx} cy={cy} r="6.5" fill={COPPER} fillOpacity="0.3" /><circle cx={cx} cy={cy} r="3.8" fill={MASK_HOLE} /></g>
      ))}

      {/* left phases: small parts by the edge, chokes, power stages, decoupling */}
      {steps(40, 362, 14).map(y => <Smd key={y} x={22} y={y} />)}
      {PHASE_ROWS.map(y => (
        <g key={y}>
          {choke(50, y, 42, 34)}
          {chip(102, y + 5, 24)}
          <Smd x={138} y={y + 6} vertical /><Smd x={146} y={y + 6} vertical />
        </g>
      ))}
      {/* right phases: decoupling, power stages, chokes, power stages, then the capacitor column */}
      {PHASE_ROWS.map(y => (
        <g key={y}>
          <Smd x={486} y={y + 6} vertical /><Smd x={494} y={y + 6} vertical />
          {chip(506, y + 5, 24)}
          {choke(540, y - 1, 46, 36)}
          {chip(596, y + 5, 24)}
        </g>
      ))}
      {CAP_ROWS.map(y => cap(654, y, 11))}

      {/* the 12V-2x6 connector by the top edge, its sense pins, one current shunt per 12V pin, input capacitors */}
      <rect x="776" y="18" width="132" height="40" rx="4" fill="#0b0c0e" stroke="#2a2e35" strokeWidth="1.2" />
      <rect x="778" y="19.5" width="128" height="2" fill="#fff" fillOpacity="0.06" />
      {count(12).map(i => {
        const x = 785 + (i % 6) * 19;
        const y = 24 + Math.floor(i / 6) * 16;
        return (
          <g key={i}>
            <rect x={x} y={y} width="13" height="12" rx="2" fill="#040506" stroke="#1c1f24" strokeWidth="0.8" />
            <circle cx={x + 6.5} cy={y + 6} r="2.4" fill={COPPER} fillOpacity="0.8" />
          </g>
        );
      })}
      <rect x="912" y="24" width="22" height="28" rx="3" fill="#0b0c0e" stroke="#2a2e35" strokeWidth="1" />
      {count(4).map(i => <rect key={i} x={916 + (i % 2) * 8} y={28 + Math.floor(i / 2) * 12} width="6" height="8" rx="1" fill="#040506" />)}
      {count(6).map(i => (
        <g key={i}>
          <rect x={784 + i * 20} y="68" width="14" height="7" rx="1" fill="#30343a" />
          <rect x={784 + i * 20} y="68" width="3" height="7" fill={COPPER} fillOpacity="0.85" />
          <rect x={795 + i * 20} y="68" width="3" height="7" fill={COPPER} fillOpacity="0.85" />
        </g>
      ))}
      {[[712, 40], [740, 40], [712, 70], [740, 70]].map(([cx, cy]) => cap(cx, cy, 11))}
      {[862, 888, 914].map(cx => cap(cx, 118, 10))}
      {CONTROLLERS.map(([x, y, s]) => (
        <g key={x}>
          <rect x={x - 3} y={y - 3} width={s + 6} height={s + 6} rx="2" fill="none" stroke={SILK} strokeOpacity="0.12" strokeWidth="0.8" />
          {chip(x, y, s)}
        </g>
      ))}
      {/* fan headers on the bottom edge, the BIOS switch on the top edge */}
      {[786, 826].map(x => (
        <g key={x}>
          <rect x={x} y="362" width="30" height="12" rx="1.5" fill="#d9dce1" fillOpacity="0.85" stroke="#8b9099" strokeWidth="0.8" />
          {count(4).map(k => <rect key={k} x={x + 4 + k * 6.5} y="366" width="3.5" height="4" fill="#2a2e35" />)}
        </g>
      ))}
      <rect x="680" y="13" width="24" height="10" rx="1.5" fill="#22262c" stroke="#3a3f47" strokeWidth="0.8" />
      <rect x="683" y="15" width="8" height="6" rx="1" fill="#c9ced6" />
      <g opacity="0.75">
        {MICRO.map(([x, y, v]) => <Smd key={`${x}-${y}`} x={x} y={y} vertical={v} />)}
      </g>

      {/* memory chips */}
      {VRAM.map(([x, y, w, h]) => (
        <g key={`${x}-${y}`}>
          <rect x={x - 2.5} y={y - 2.5} width={w + 5} height={h + 5} rx="2" fill="none" stroke={SILK} strokeOpacity="0.12" strokeWidth="0.8" />
          <rect x={x} y={y} width={w} height={h} rx="2.5" fill={url('vram')} stroke="#0a0b0d" strokeWidth="1" />
          <rect x={x + 2} y={y + 1.2} width={w - 4} height="1" fill="#fff" fillOpacity="0.08" />
          <circle cx={x + 4.5} cy={y + 4.5} r="1.5" fill="#3d434b" />
        </g>
      ))}

      {/* the GPU package: substrate with its capacitors, and the bare chip */}
      <rect x={px - 4} y={py - 4} width={pw + 8} height={ph + 8} rx="8" fill="none" stroke={SILK} strokeOpacity="0.14" strokeWidth="0.9" />
      <rect x={px} y={py} width={pw} height={ph} rx="6" fill={url('substrate')} stroke="#2c3631" strokeWidth="1.2" />
      {count(9).map(k => (
        <g key={k}><Smd x={266 + k * 12} y={128} vertical /><Smd x={266 + k * 12} y={282} vertical /></g>
      ))}
      {count(7).map(k => (
        <g key={k}><Smd x={232} y={162 + k * 14} /><Smd x={401} y={162 + k * 14} /></g>
      ))}
      <rect x={dx} y={dy} width={dw} height={dh} rx="3" fill={url('die')} stroke="#5a636e" strokeWidth="1.2" />
      <path d={`M${dx} ${dy} H${dx + dw * 0.62} L${dx} ${dy + dh * 0.72} Z`} fill="#fff" fillOpacity="0.05" />
      <rect x={dx + 2} y={dy + 2} width={dw - 4} height={dh - 4} rx="2" fill="none" stroke="#fff" strokeOpacity="0.05" />

      {/* every glow before any reading, so none covers a neighbouring one */}
      {readings.map(r => {
        if (r.celsius === undefined) return null;
        if (r.spot === 'memory') {
          return <g key={r.spot}>{VRAM.map(([x, y, w, h]) => <circle key={`${x}-${y}`} cx={x + w / 2} cy={y + h / 2} r="27" fill={url('glow-memory')} />)}</g>;
        }
        const [cx, cy] = r.spot === 'gpu' ? [dx + dw / 2, dy + dh / 2] : SPOT_AT[r.spot];
        return <circle key={r.spot} cx={cx} cy={cy} r={r.spot === 'gpu' ? 70 : 74} fill={url(`glow-${r.spot}`)} />;
      })}
      {readings.map(r => {
        // One column per reading in the box, each as wide as its longer line, a thin divider between two.
        const parts = r.second ? [{ name: r.name, text: r.text }, r.second] : [{ name: r.name, text: r.text }];
        const cols = parts.map(p => Math.max(textWidth(p.name, 11), textWidth(p.text, 19) * 1.05) + (r.second ? 22 : 26));
        const inner = cols.reduce((sum, c) => sum + c, 0);
        const w = Math.max(92, inner);
        const cx = Math.min(Math.max(SPOT_AT[r.spot][0], 16 + w / 2), BOARD_W - 16 - w / 2);
        const cy = SPOT_AT[r.spot][1];
        const left = cx - inner / 2;
        return (
          <g key={r.spot} role="group" aria-label={parts.map(p => `${p.name}, ${p.text}`).join(', ')}>
            <rect x={cx - w / 2} y={cy - 23} width={w} height="46" rx="9" fill="#0b0d10"
              stroke={r.celsius === undefined ? NO_READING : heatColor(r.celsius)} strokeWidth="1.6" />
            {parts.map((p, i) => {
              const mid = left + cols.slice(0, i).reduce((sum, c) => sum + c, 0) + cols[i] / 2;
              return (
                <g key={p.name}>
                  <text x={mid} y={cy - 7} textAnchor="middle" fontFamily={FONT} fontSize="11" fill={READING_NAME}>{p.name}</text>
                  <text x={mid} y={cy + 15} textAnchor="middle" fontFamily={FONT} fontSize="19" fontWeight="700" fill={READING_TEXT}>{p.text}</text>
                </g>
              );
            })}
            {r.second && <rect x={left + cols[0] - 0.5} y={cy - 15} width="1" height="30" fill="#2a2f37" />}
          </g>
        );
      })}
    </svg>
  );
}
