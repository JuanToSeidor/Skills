/**
 * Course JSON fields that the campus course admin saves (certificate options and rules).
 * Shared by the course form and the course import.
 */

const CERT_TEXT_KEYS = ['textoOtorga', 'textoFormacion'] as const;
const CERT_FLAG_KEYS = ['mostrarLogoMarca', 'mostrarLogoSkills', 'mostrarLogoSeidor', 'mostrarQR'] as const;
const CERT_TEXT_MAX = 300;

/** Course rules (General tab): only these on/off flags are kept. */
const RULE_KEYS = ['mostrarRespuestaCorrecta', 'sancionarTrampa', 'puntosPorVelocidad'] as const;

export function sanitizeReglas(raw: unknown): Record<string, boolean> | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const out: Record<string, boolean> = {};
  for (const key of RULE_KEYS) {
    const value = (raw as Record<string, unknown>)[key];
    if (typeof value === 'boolean') out[key] = value;
  }
  return Object.keys(out).length > 0 ? out : null;
}

/**
 * Keep only the known certificate options (texts and visibility flags).
 * The shape is mirrored in App/src/lib/certificateConfig.ts.
 */
export function sanitizeCertificadoConfig(raw: unknown): Record<string, string | boolean> | null {
  if (!raw || typeof raw !== 'object') return null;
  const source = raw as Record<string, unknown>;
  const clean: Record<string, string | boolean> = {};
  for (const key of CERT_TEXT_KEYS) {
    if (typeof source[key] === 'string') clean[key] = (source[key] as string).trim().slice(0, CERT_TEXT_MAX);
  }
  for (const key of CERT_FLAG_KEYS) {
    if (typeof source[key] === 'boolean') clean[key] = source[key] as boolean;
  }
  return Object.keys(clean).length > 0 ? clean : null;
}
