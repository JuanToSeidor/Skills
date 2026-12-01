/**
 * Display size of the workspace logos in the sidebar.
 *
 * Only the height is stored (workspace.logoAlto / logoCompactoAlto, same limits in the backend
 * schema); the width follows the image's proportion, so a logo is never stretched. The width
 * limit keeps it inside the sidebar: 320px open (minus padding and the collapse button), 80px closed.
 */
export interface LogoSizeSpec {
  min: number;
  max: number;
  maxWidth: number;
  /** Height when the workspace has not chosen one (the sidebar's original size). */
  default: number;
}

export const LOGO_SIZE = {
  logo: { min: 16, max: 64, maxWidth: 240, default: 32 },
  logoCompacto: { min: 24, max: 56, maxWidth: 56, default: 40 },
} satisfies Record<string, LogoSizeSpec>;

/** Tallest height that still fits the width limit for an image of this proportion (width / height). */
export function maxHeightFor(spec: LogoSizeSpec, ratio: number | null) {
  if (!ratio) return spec.max;
  return Math.max(spec.min, Math.min(spec.max, Math.floor(spec.maxWidth / ratio)));
}

export function clampHeight(spec: LogoSizeSpec, height: number, ratio: number | null) {
  return Math.min(maxHeightFor(spec, ratio), Math.max(spec.min, Math.round(height)));
}

/** Inline style for the logo `<img>`: fixed height, proportional width, never wider than the limit. */
export function logoStyle(spec: LogoSizeSpec, height: number | null | undefined): React.CSSProperties {
  return { height: height ?? spec.default, width: 'auto', maxWidth: spec.maxWidth, objectFit: 'contain' };
}
