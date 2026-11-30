/**
 * Per-course certificate options, stored in the course field `CertificadoConfig` (JSON).
 * The backend keeps only these keys (backend-app/src/api/curso/controllers/curso.ts).
 */
export interface CertificateConfig {
  /** Text above the student name. */
  textoOtorga: string;
  /** Text above the course name. */
  textoFormacion: string;
  mostrarLogoMarca: boolean;
  mostrarLogoSkills: boolean;
  mostrarLogoSeidor: boolean;
  mostrarQR: boolean;
}

/** Courses without a saved config look like the certificate did before it was configurable. */
export const DEFAULT_CERTIFICATE_CONFIG: CertificateConfig = {
  textoOtorga: "¡Felicitaciones! Este certificado se otorga con orgullo a:",
  textoFormacion:
    "Por haber demostrado su compromiso con el aprendizaje continuo y culminar con éxito la formación en:",
  mostrarLogoMarca: true,
  mostrarLogoSkills: true,
  mostrarLogoSeidor: false,
  mostrarQR: true,
};

export const CERTIFICATE_TEXT_MAX = 300;

/** Fill missing or invalid keys with the defaults. Empty texts fall back too. */
export function resolveCertificateConfig(raw: unknown): CertificateConfig {
  const source = raw && typeof raw === "object" ? (raw as Partial<Record<keyof CertificateConfig, unknown>>) : {};
  const text = (key: "textoOtorga" | "textoFormacion") =>
    typeof source[key] === "string" && (source[key] as string).trim() ? (source[key] as string) : DEFAULT_CERTIFICATE_CONFIG[key];
  const flag = (key: "mostrarLogoMarca" | "mostrarLogoSkills" | "mostrarLogoSeidor" | "mostrarQR") =>
    typeof source[key] === "boolean" ? (source[key] as boolean) : DEFAULT_CERTIFICATE_CONFIG[key];

  return {
    textoOtorga: text("textoOtorga"),
    textoFormacion: text("textoFormacion"),
    mostrarLogoMarca: flag("mostrarLogoMarca"),
    mostrarLogoSkills: flag("mostrarLogoSkills"),
    mostrarLogoSeidor: flag("mostrarLogoSeidor"),
    mostrarQR: flag("mostrarQR"),
  };
}
