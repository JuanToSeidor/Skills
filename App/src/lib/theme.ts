/**
 * Workspace theme: the accent and primary colors chosen by the workspace admin, turned into
 * the CSS variables that Tailwind (tailwind.config.js) and caralstable read.
 *
 * Only the base color is stored; its shades are derived here so every component keeps its
 * look (hover, light backgrounds) with the new color. A color that is not set keeps the
 * platform default.
 */

/** Platform defaults (caralstable + globals.css). */
export const DEFAULT_ACCENT = '#0191FF';
export const DEFAULT_PRIMARY = '#07153A';

const HEX = /^#[0-9a-f]{6}$/i;

export function isHexColor(value: unknown): value is string {
  return typeof value === 'string' && HEX.test(value);
}

type Rgb = [number, number, number];

function toRgb(hex: string): Rgb {
  const n = Number.parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function toHex([r, g, b]: Rgb) {
  return `#${[r, g, b].map((c) => Math.round(c).toString(16).padStart(2, '0')).join('')}`.toUpperCase();
}

/** `amount` 0..1 of `target` mixed into `color`. */
function mix(color: Rgb, target: Rgb, amount: number): Rgb {
  return color.map((c, i) => c + (target[i] - c) * amount) as Rgb;
}

function toHsl([r, g, b]: Rgb): Rgb {
  const [rn, gn, bn] = [r / 255, g / 255, b / 255];
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h = max === rn ? ((gn - bn) / d + (gn < bn ? 6 : 0)) : max === gn ? (bn - rn) / d + 2 : (rn - gn) / d + 4;
  return [h * 60, s, l];
}

function fromHsl([h, s, l]: Rgb): Rgb {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return [(r + m) * 255, (g + m) * 255, (b + m) * 255];
}

const WHITE: Rgb = [255, 255, 255];
const BLACK: Rgb = [0, 0, 0];
const DARK_TEXT = '#242528';

/** WCAG relative luminance. */
function luminance(rgb: Rgb) {
  const [r, g, b] = rgb.map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG contrast ratio between two colors (1 to 21). */
export function contrastRatio(a: string, b: string) {
  const [l1, l2] = [luminance(toRgb(a)), luminance(toRgb(b))].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}

/** White text reads well on this background (WCAG AA for large text and UI: 3:1). */
export function readableOnWhiteText(background: string) {
  return contrastRatio(background, '#FFFFFF') >= 3;
}

export interface ThemeColors {
  colorAcento?: string | null;
  colorPrincipal?: string | null;
}

/** CSS variables for the chosen colors. Empty when both are the defaults. */
export function themeVariables({ colorAcento, colorPrincipal }: ThemeColors): Record<string, string> {
  const vars: Record<string, string> = {};

  if (isHexColor(colorAcento)) {
    // Shades match the default palette: #0191FF → hard #006ABB, light #99D3FF, 100 #EAF0FF.
    const accent = toRgb(colorAcento);
    const light = mix(accent, WHITE, 0.6);
    vars['--color-info-main'] = toHex(accent);
    vars['--color-info-hard'] = toHex(mix(accent, BLACK, 0.27));
    vars['--color-info-light'] = toHex(light);
    vars['--color-info-light-rgb'] = light.map(Math.round).join(',');
    vars['--color-info-100'] = toHex(mix(accent, WHITE, 0.9));
    vars['--color-seidor-light'] = toHex(mix(accent, WHITE, 0.4));
  }

  if (isHexColor(colorPrincipal)) {
    // The primary is a dark brand background; "hard" is its hover: same hue, lighter and a bit
    // less saturated (#07153A → #263C7A). On a light primary it goes darker instead.
    const primary = toRgb(colorPrincipal);
    const [h, s, l] = toHsl(primary);
    const hover = fromHsl([h, s * 0.7, l < 0.6 ? Math.min(1, l + 0.18) : l - 0.15]);
    vars['--color-seidor-main'] = toHex(primary);
    vars['--color-seidor-hard'] = toHex(hover);
    vars['--color-seidor-main-text'] = readableOnWhiteText(colorPrincipal) ? '#FAFAFA' : DARK_TEXT;
  }

  return vars;
}

/** The variables as a CSS declaration block. */
export function themeCss(colors: ThemeColors) {
  const vars = themeVariables(colors);
  const body = Object.entries(vars)
    .map(([name, value]) => `${name}:${value};`)
    .join('');
  // `:root:root` outranks the `:root` defaults of caralstable and globals.css regardless of order.
  return body ? `:root:root{${body}}` : '';
}
