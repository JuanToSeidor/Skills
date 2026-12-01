"use client";

import { useEffect, useId, useMemo, useState } from "react";
import { Button, Chip } from "caralstable";
import { CaralIcon } from "iconcaral2";
import { RoleGuard } from "@/components/RoleGuard";
import { useConfirm } from "@/components/admin/ConfirmDialog";
import { FIELD, Field } from "@/components/admin/course-editor/CourseGeneralPanel";
import { FileDropzone, mediaValueUrl, type MediaValue } from "@/components/admin/course-editor/FileDropzone";
import { useUnsavedChangesGuard } from "@/components/admin/useUnsavedChangesGuard";
import { useAuth } from "@/context/AuthContext";
import { strapiApi, type WorkspaceBranding } from "@/lib/api";
import { ROLES } from "@/lib/roles";
import { getSubdomain } from "@/lib/tenant";
import { DEFAULT_ACCENT, DEFAULT_PRIMARY, isHexColor, readableOnWhiteText, themeVariables } from "@/lib/theme";
import { LOGO_SIZE, clampHeight, logoStyle, maxHeightFor, type LogoSizeSpec } from "@/lib/logoSize";

interface FormValues {
  nombre: string;
  slug: string;
  /** null: platform default. */
  colorAcento: string | null;
  colorPrincipal: string | null;
  /** Logo heights in px; null: default size. */
  logoAlto: number | null;
  logoCompactoAlto: number | null;
  logo: MediaValue | null;
  logoCompacto: MediaValue | null;
  banner: MediaValue | null;
}

const SLUG_RE = /^[a-z0-9](?:[a-z0-9-]{1,38}[a-z0-9])$/;

function toMediaValue(media: WorkspaceBranding["logo"]): MediaValue | null {
  return media ? { kind: "remote", url: media.url, mime: media.mime, name: media.name } : null;
}

function formFromBranding(b: WorkspaceBranding): FormValues {
  return {
    nombre: b.nombre,
    slug: b.slug,
    colorAcento: b.colorAcento,
    colorPrincipal: b.colorPrincipal,
    logoAlto: b.logoAlto,
    logoCompactoAlto: b.logoCompactoAlto,
    logo: toMediaValue(b.logo),
    logoCompacto: toMediaValue(b.logoCompacto),
    banner: toMediaValue(b.banner),
  };
}

const sameMedia = (a: MediaValue | null, b: MediaValue | null) =>
  a === b || (a?.kind === "remote" && b?.kind === "remote" && a.url === b.url);

function isDirty(values: FormValues, saved: FormValues | null) {
  if (!saved) return false;
  return (
    values.nombre !== saved.nombre ||
    values.slug !== saved.slug ||
    values.colorAcento !== saved.colorAcento ||
    values.colorPrincipal !== saved.colorPrincipal ||
    values.logoAlto !== saved.logoAlto ||
    values.logoCompactoAlto !== saved.logoCompactoAlto ||
    !sameMedia(values.logo, saved.logo) ||
    !sameMedia(values.logoCompacto, saved.logoCompacto) ||
    !sameMedia(values.banner, saved.banner)
  );
}

/** Domain the workspaces hang from: the current host without the workspace subdomain. */
function baseDomain() {
  if (typeof window === "undefined") return "";
  const host = window.location.host;
  const sub = getSubdomain();
  return sub && host.startsWith(`${sub}.`) ? host.slice(sub.length + 1) : host;
}

function Section({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-5 rounded-2xl border border-slate-100 bg-container p-6">
      <div className="flex flex-col gap-1">
        <h2 className="text-lg font-semibold text-neutral-900">{title}</h2>
        {description && <p className="text-sm text-neutral-800">{description}</p>}
      </div>
      {children}
    </section>
  );
}

interface ColorFieldProps {
  label: string;
  help: string;
  value: string | null;
  defaultValue: string;
  onChange: (value: string | null) => void;
  disabled: boolean;
  /** Message shown when white text on this color would be hard to read. */
  contrastWarning: string;
}

function ColorField({ label, help, value, defaultValue, onChange, disabled, contrastWarning }: ColorFieldProps) {
  const id = useId();
  const effective = value ?? defaultValue;
  // While typing, the box shows the draft; the color applies once it is a full #RRGGBB.
  const [draft, setDraft] = useState<string | null>(null);
  const text = draft ?? effective;

  const lowContrast = !readableOnWhiteText(effective);

  return (
    <Field label={label} htmlFor={id}>
      <div className="flex flex-wrap items-center gap-3">
        <input
          type="color"
          aria-label={`${label}: selector`}
          value={effective.toLowerCase()}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value.toUpperCase())}
          className="h-10 w-14 cursor-pointer rounded-md border border-neutral-800 bg-neutral-400 p-1 disabled:opacity-60"
        />
        <input
          id={id}
          type="text"
          value={text}
          maxLength={7}
          disabled={disabled}
          spellCheck={false}
          onChange={(e) => {
            const next = e.target.value.trim();
            setDraft(next);
            const hex = next.startsWith("#") ? next : `#${next}`;
            if (isHexColor(hex)) onChange(hex.toUpperCase());
          }}
          onBlur={() => setDraft(null)}
          className={`${FIELD} w-32 px-3 py-2 font-mono uppercase`}
        />
        {value === null ? (
          <Chip variant="default" label="Color de la plataforma" />
        ) : (
          <Button type="button" variant="ghost" size="sm" hasBorder iconName="sync" onClick={() => onChange(null)} disabled={disabled}>
            Usar el de la plataforma
          </Button>
        )}
      </div>
      <p className="text-xs text-neutral-800">{help}</p>
      {lowContrast && (
        <p className="flex items-center gap-2 text-sm text-warning-hard">
          <CaralIcon name="triangleExclamation" size={16} color="currentColor" />
          {contrastWarning}
        </p>
      )}
    </Field>
  );
}

/** Width / height of an image, read once it loads in the browser. */
function useImageRatio(src: string) {
  const [ratios, setRatios] = useState<Record<string, number>>({});
  useEffect(() => {
    if (ratios[src]) return;
    const img = new Image();
    img.onload = () => {
      if (img.naturalWidth && img.naturalHeight) setRatios((r) => ({ ...r, [src]: img.naturalWidth / img.naturalHeight }));
    };
    img.src = src;
  }, [src, ratios]);
  return ratios[src] ?? null;
}

interface LogoSizeFieldProps {
  label: string;
  spec: LogoSizeSpec;
  image: MediaValue | null;
  /** Shown (and measured) when the workspace has no logo of its own. */
  fallbackSrc: string;
  height: number | null;
  onChange: (height: number | null) => void;
  disabled: boolean;
  /** Usable width of the sidebar area the logo sits in, to preview it at real size. */
  frameWidth: number;
}

/**
 * Width and height of a logo, linked: only the height is stored and the width follows the
 * image's proportion, so changing either one resizes the other.
 */
function LogoSizeField({ label, spec, image, fallbackSrc, height, onChange, disabled, frameWidth }: LogoSizeFieldProps) {
  const ids = { width: useId(), height: useId() };
  const src = image ? mediaValueUrl(image) : fallbackSrc;
  const ratio = useImageRatio(src);
  const maxHeight = maxHeightFor(spec, ratio);
  const effective = clampHeight(spec, height ?? spec.default, ratio);
  const width = ratio ? Math.round(effective * ratio) : null;

  // While typing, a box shows its draft; the size applies once the number is valid.
  const [draft, setDraft] = useState<{ field: "width" | "height"; text: string } | null>(null);

  const setHeight = (next: number) => onChange(clampHeight(spec, next, ratio));
  const onType = (field: "width" | "height", text: string) => {
    setDraft({ field, text });
    const n = Number.parseInt(text, 10);
    if (!Number.isFinite(n) || n <= 0) return;
    if (field === "height") setHeight(n);
    else if (ratio) setHeight(n / ratio);
  };

  const box = (field: "width" | "height", value: number | null, text: string) => (
    <div className="flex w-20 flex-col gap-1">
      <label htmlFor={ids[field]} className="text-xs text-neutral-800">
        {text}
      </label>
      <input
        id={ids[field]}
        type="number"
        inputMode="numeric"
        value={draft?.field === field ? draft.text : (value ?? "")}
        placeholder={value === null ? "—" : undefined}
        disabled={disabled || value === null}
        onChange={(e) => onType(field, e.target.value)}
        onBlur={() => setDraft(null)}
        className={`${FIELD} px-2 py-2`}
      />
    </div>
  );

  return (
    <div className="flex flex-col gap-3 rounded-md border border-neutral-800/20 p-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-medium text-neutral-900">{label}</span>
        {height !== null && (
          <button type="button" onClick={() => onChange(null)} disabled={disabled} className="whitespace-nowrap text-xs text-info-main hover:underline">
            Tamaño original
          </button>
        )}
      </div>

      <div className="flex items-end gap-2">
        {box("width", width, "Ancho (px)")}
        <span className="mb-2.5 text-neutral-800" title="Ancho y alto enlazados: se mantiene la proporción del logo">
          <CaralIcon name="link" size={16} color="currentColor" />
        </span>
        {box("height", effective, "Alto (px)")}
      </div>

      <input
        type="range"
        aria-label={`${label}: alto`}
        min={spec.min}
        max={maxHeight}
        value={effective}
        disabled={disabled}
        onChange={(e) => setHeight(Number(e.target.value))}
        className="w-full accent-[var(--color-info-main)]"
      />
      <p className="text-xs text-neutral-800">
        Alto entre {spec.min} y {maxHeight} px; ancho máximo {spec.maxWidth} px. El ancho sigue la proporción de la imagen.
      </p>

      {/* The logo's slot in the sidebar, at real size. */}
      <div className="rounded-md bg-container p-2 shadow-sm" style={{ width: frameWidth + 16, maxWidth: "100%" }}>
        <div className="flex items-center overflow-hidden" style={{ height: spec.max }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src} alt="" className={spec === LOGO_SIZE.logoCompacto ? "rounded-lg" : undefined} style={logoStyle(spec, effective)} />
        </div>
      </div>
    </div>
  );
}

/** Mock of the campus with the chosen colors and logos, scoped to this box. */
function Preview({ values }: { values: FormValues }) {
  const vars = useMemo(
    () =>
      themeVariables({
        // A color left empty shows the platform default, even if the saved one is applied to the page.
        colorAcento: values.colorAcento ?? DEFAULT_ACCENT,
        colorPrincipal: values.colorPrincipal ?? DEFAULT_PRIMARY,
      }),
    [values.colorAcento, values.colorPrincipal],
  );
  const logo = values.logo ? mediaValueUrl(values.logo) : "/img/Logo.png";
  const logoCompacto = values.logoCompacto ? mediaValueUrl(values.logoCompacto) : "/img/ico.png";

  const navItem = (icon: string, label: string, active = false) => (
    <div
      className={`flex items-center gap-2 rounded-md px-2.5 py-2 text-sm ${
        active ? "bg-info-100 font-semibold text-info-main" : "text-neutral-900"
      }`}
    >
      <CaralIcon name={icon as never} size={16} color="currentColor" />
      {label}
    </div>
  );

  return (
    <div style={vars as React.CSSProperties} className="flex flex-col gap-4">
      <div className="flex gap-3 rounded-xl border border-slate-200 bg-neutral-body p-3">
        {/* Expanded sidebar */}
        <div className="flex w-44 shrink-0 flex-col gap-3 rounded-r-xl bg-container p-2 shadow-sm">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={logo} alt="Logo extendido" className="self-start" style={{ ...logoStyle(LOGO_SIZE.logo, values.logoAlto), maxWidth: "100%" }} />
          <div className="flex flex-col gap-1">
            {navItem("house", "Home", true)}
            {navItem("book", "Cursos")}
            {navItem("learn", "Certificados")}
          </div>
        </div>
        {/* Collapsed sidebar */}
        <div className="flex w-12 shrink-0 flex-col items-center gap-3 rounded-r-xl bg-container p-1.5 shadow-sm">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={logoCompacto} alt="Logo compacto" className="rounded-md" style={{ ...logoStyle(LOGO_SIZE.logoCompacto, values.logoCompactoAlto), maxWidth: "100%" }} />
          <span className="flex h-8 w-8 items-center justify-center rounded-md bg-info-100 text-info-main">
            <CaralIcon name="house" size={16} color="currentColor" />
          </span>
          <span className="flex h-8 w-8 items-center justify-center text-neutral-900">
            <CaralIcon name="book" size={16} color="currentColor" />
          </span>
        </div>
        {/* Content */}
        <div className="flex min-w-0 flex-1 flex-col gap-3">
          <div className="flex flex-col gap-1 rounded-lg bg-seidor-main p-3 text-seidor-main-text">
            <span className="text-xs opacity-80">Color principal</span>
            <span className="text-sm font-bold">¡Bien hecho!</span>
          </div>
          <div className="flex flex-col gap-2 rounded-lg bg-container p-3">
            <span className="text-sm font-semibold text-neutral-900">Curso de ejemplo</span>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div className="h-full w-3/5 rounded-full bg-info-main" />
            </div>
            <span className="text-xs font-bold text-info-main">60%</span>
          </div>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button type="button" variant="info" size="sm">
          Botón de acento
        </Button>
        <Chip variant="info" label="Etiqueta" />
        <span className="text-sm text-info-main underline">Enlace</span>
      </div>
    </div>
  );
}

export default function AdminPersonalizacionPage() {
  const { token, reloadUser } = useAuth();
  const [confirm, confirmDialog] = useConfirm();
  const ids = { nombre: useId(), slug: useId() };

  const [saved, setSaved] = useState<FormValues | null>(null);
  const [values, setValues] = useState<FormValues | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<React.ReactNode>(null);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    strapiApi
      .getWorkspaceBranding(token)
      .then((branding) => {
        if (cancelled) return;
        const form = formFromBranding(branding);
        setSaved(form);
        setValues(form);
      })
      .catch((err: Error) => {
        if (!cancelled) setLoadError(err.message);
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [token]);

  const dirty = values ? isDirty(values, saved) : false;
  useUnsavedChangesGuard(dirty, confirm);

  const set = (patch: Partial<FormValues>) => {
    setValues((current) => (current ? { ...current, ...patch } : current));
    setNotice(null);
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!token || !values || !saved) return;
    setError(null);
    setNotice(null);

    const nombre = values.nombre.trim();
    const slug = values.slug.trim().toLowerCase();
    if (!nombre) return setError("El nombre es obligatorio.");
    if (!SLUG_RE.test(slug)) {
      return setError("El slug debe tener entre 3 y 40 caracteres: letras minúsculas, números y guiones (no al principio ni al final).");
    }

    const slugChanged = slug !== saved.slug;
    if (slugChanged) {
      const ok = await confirm({
        title: "¿Cambiar la dirección del workspace?",
        description: `Tu equipo pasará a entrar por ${slug}.${baseDomain()}. Quienes usen la dirección anterior (${saved.slug}.${baseDomain()}) no podrán iniciar sesión hasta usar la nueva. Las sesiones abiertas siguen funcionando.`,
        confirmText: "Cambiar dirección",
        tone: "warning",
      });
      if (!ok) return;
    }

    setIsSaving(true);
    try {
      const branding = await strapiApi.updateWorkspaceBranding(
        token,
        {
          nombre,
          slug,
          colorAcento: values.colorAcento,
          colorPrincipal: values.colorPrincipal,
          logoAlto: values.logoAlto,
          logoCompactoAlto: values.logoCompactoAlto,
          // A saved image the admin removed and did not replace.
          quitarLogo: !!saved.logo && values.logo === null,
          quitarLogoCompacto: !!saved.logoCompacto && values.logoCompacto === null,
          quitarBanner: !!saved.banner && values.banner === null,
        },
        {
          logo: values.logo?.kind === "file" ? values.logo.file : null,
          logoCompacto: values.logoCompacto?.kind === "file" ? values.logoCompacto.file : null,
          banner: values.banner?.kind === "file" ? values.banner.file : null,
        },
      );
      const form = formFromBranding(branding);
      setSaved(form);
      setValues(form);
      // The sidebar logos and the page colors come from the user's workspace.
      await reloadUser();

      const onOldAddress = slugChanged && getSubdomain() === saved.slug;
      const newUrl = `${window.location.protocol}//${branding.slug}.${baseDomain()}/login`;
      setNotice(
        onOldAddress ? (
          <>
            Cambios guardados. La nueva dirección del workspace es{" "}
            <a href={newUrl} className="font-semibold underline">
              {branding.slug}.{baseDomain()}
            </a>
            .
          </>
        ) : (
          "Cambios guardados. Tu equipo ya ve la nueva personalización."
        ),
      );
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDiscard = () => {
    setValues(saved);
    setError(null);
    setNotice(null);
  };

  return (
    <RoleGuard allow={[ROLES.workspaceAdmin]}>
      <form onSubmit={handleSubmit} className="flex w-full flex-col gap-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-col gap-1">
            <p className="text-neutral-800 text-sm font-medium">Administrador</p>
            <h1 className="text-2xl font-semibold text-neutral-900">Personalización</h1>
            <p className="text-neutral-800">El nombre, la dirección, los colores y los logos que ve tu equipo en el campus.</p>
          </div>
          {values && (
            <div className="flex gap-3">
              <Button type="button" variant="ghost" hasBorder onClick={handleDiscard} disabled={!dirty || isSaving}>
                Descartar
              </Button>
              <Button type="submit" variant="info" iconName="save" disabled={!dirty || isSaving}>
                {isSaving ? "Guardando…" : "Guardar cambios"}
              </Button>
            </div>
          )}
        </div>

        {error && <p className="text-sm text-red-600">{error}</p>}
        {notice && <p className="text-sm text-success-hard">{notice}</p>}

        {isLoading ? (
          <p className="text-neutral-800">Cargando personalización…</p>
        ) : loadError || !values ? (
          <p className="text-red-600">{loadError ?? "No se pudo cargar la personalización."}</p>
        ) : (
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_420px]">
            <div className="flex flex-col gap-6">
              <Section title="Identidad">
                <Field label="Nombre del workspace" htmlFor={ids.nombre}>
                  <input
                    id={ids.nombre}
                    type="text"
                    value={values.nombre}
                    maxLength={80}
                    disabled={isSaving}
                    onChange={(e) => set({ nombre: e.target.value })}
                    className={`${FIELD} px-3 py-2`}
                  />
                </Field>
                <Field label="Dirección (slug)" htmlFor={ids.slug}>
                  <div className="flex items-center gap-0">
                    <input
                      id={ids.slug}
                      type="text"
                      value={values.slug}
                      maxLength={40}
                      disabled={isSaving}
                      spellCheck={false}
                      onChange={(e) => set({ slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "") })}
                      className={`${FIELD} rounded-r-none px-3 py-2 font-mono`}
                    />
                    <span className="whitespace-nowrap rounded-r-md border border-l-0 border-neutral-800 bg-neutral-500 px-3 py-2 font-mono text-sm text-neutral-800">
                      .{baseDomain()}
                    </span>
                  </div>
                  <p className="text-xs text-neutral-800">
                    Es el subdominio por el que tu equipo entra al campus. Si lo cambias, la dirección anterior deja de servir para iniciar sesión.
                  </p>
                </Field>
              </Section>

              <Section title="Colores" description="Se aplican a todo el campus de tu workspace. La vista previa se actualiza mientras eliges.">
                <ColorField
                  label="Color de acento"
                  help="Botones, enlaces, el menú seleccionado y las barras de progreso."
                  value={values.colorAcento}
                  defaultValue={DEFAULT_ACCENT}
                  onChange={(colorAcento) => set({ colorAcento })}
                  disabled={isSaving}
                  contrastWarning="Es un color claro: el texto blanco de los botones se leerá con dificultad."
                />
                <ColorField
                  label="Color principal"
                  help="El color oscuro de marca: fondos destacados, títulos y la pantalla de logros."
                  value={values.colorPrincipal}
                  defaultValue={DEFAULT_PRIMARY}
                  onChange={(colorPrincipal) => set({ colorPrincipal })}
                  disabled={isSaving}
                  contrastWarning="Es un color claro: sobre él se usará texto oscuro, y los fondos de marca perderán fuerza."
                />
              </Section>

              <Section title="Logos" description="PNG o SVG con fondo transparente. Máximo 5 MB por imagen.">
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                  <Field label="Logo extendido">
                    <FileDropzone
                      label="Arrastra o selecciona una imagen"
                      accept="image/*"
                      value={values.logo}
                      onChange={(logo) => set({ logo })}
                      disabled={isSaving}
                    />
                    <p className="text-xs text-neutral-800">Horizontal (por ejemplo 240×64). Menú lateral abierto, inicio y login.</p>
                    <LogoSizeField
                      label="Tamaño en el menú abierto"
                      spec={LOGO_SIZE.logo}
                      image={values.logo}
                      fallbackSrc="/img/Logo.png"
                      height={values.logoAlto}
                      onChange={(logoAlto) => set({ logoAlto })}
                      disabled={isSaving}
                      frameWidth={240}
                    />
                  </Field>
                  <Field label="Logo compacto">
                    <FileDropzone
                      label="Arrastra o selecciona una imagen"
                      accept="image/*"
                      value={values.logoCompacto}
                      onChange={(logoCompacto) => set({ logoCompacto })}
                      disabled={isSaving}
                    />
                    <p className="text-xs text-neutral-800">Cuadrado (por ejemplo 80×80). Menú lateral cerrado.</p>
                    <LogoSizeField
                      label="Tamaño en el menú cerrado"
                      spec={LOGO_SIZE.logoCompacto}
                      image={values.logoCompacto}
                      fallbackSrc="/img/ico.png"
                      height={values.logoCompactoAlto}
                      onChange={(logoCompactoAlto) => set({ logoCompactoAlto })}
                      disabled={isSaving}
                      frameWidth={56}
                    />
                  </Field>
                </div>
                <Field label="Banner">
                  <FileDropzone
                    label="Arrastra o selecciona una imagen"
                    accept="image/*"
                    value={values.banner}
                    onChange={(banner) => set({ banner })}
                    disabled={isSaving}
                  />
                  <p className="text-xs text-neutral-800">
                    Ocupa todo el bloque destacado del inicio (244 px de alto) y es el fondo del login. Usa una imagen horizontal de
                    proporción 4:1 (por ejemplo 1600×400) con lo importante al centro: los bordes se recortan según el ancho de pantalla.
                  </p>
                </Field>
              </Section>
            </div>

            <div className="xl:sticky xl:top-0 xl:self-start">
              <Section title="Vista previa">
                <Preview values={values} />
              </Section>
            </div>
          </div>
        )}
      </form>
      {confirmDialog}
    </RoleGuard>
  );
}
