"use client";

import { useEffect, useId, useState } from "react";
import { Button, Drawer, Table, type Column } from "caralstable";
import { CaralIcon, type Icons } from "iconcaral2";
import { RoleGuard } from "@/components/RoleGuard";
import { mediaUrl } from "@/components/admin/courseDisplay";
import { FIELD, Field } from "@/components/admin/course-editor/CourseGeneralPanel";
import { FileDropzone, type MediaValue } from "@/components/admin/course-editor/FileDropzone";
import { useAuth } from "@/context/AuthContext";
import { strapiApi, type AdminMarca } from "@/lib/api";
import { ROLES } from "@/lib/roles";

/** Caral icons that are product or platform brands, offered as suggestions. */
const BRAND_ICONS = [
  "Crestone",
  "Daiana",
  "Doxa",
  "CloudCosting",
  "Harbinger",
  "Feelings",
  "IQ",
  "SAP",
  "PowerBI",
  "Fabric",
  "Databricks",
  "Snowflake",
  "OpenAI",
  "Gemini",
] as const;

interface MarcaFormValues {
  nombre: string;
  icon: string;
  page: string;
  logoLight: MediaValue | null;
  logoDark: MediaValue | null;
}

const EMPTY_FORM: MarcaFormValues = { nombre: "", icon: "", page: "", logoLight: null, logoDark: null };

function toMediaValue(media: AdminMarca["logoLight"]): MediaValue | null {
  return media ? { kind: "remote", url: media.url, mime: media.mime, name: media.name } : null;
}

function formFromMarca(marca: AdminMarca): MarcaFormValues {
  return {
    nombre: marca.nombre,
    icon: marca.icon,
    page: marca.page,
    logoLight: toMediaValue(marca.logoLight),
    logoDark: toMediaValue(marca.logoDark),
  };
}

function LogoThumb({ marca }: { marca: AdminMarca }) {
  if (!marca.logoLight) return <span className="text-neutral-800">-</span>;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={mediaUrl(marca.logoLight.url)} alt={marca.nombre} className="h-8 max-w-[120px] object-contain" />
  );
}

function IconCell({ icon }: { icon: string }) {
  if (!icon) return <span className="text-neutral-800">-</span>;
  return (
    <span className="inline-flex items-center gap-2 text-neutral-900">
      <CaralIcon name={icon as Icons} size={22} />
      {icon}
    </span>
  );
}

interface MarcaDrawerProps {
  /** null: closed. "new": create. Otherwise the brand being edited. */
  target: AdminMarca | "new" | null;
  onClose: () => void;
  onSaved: (marca: AdminMarca) => void;
}

function MarcaDrawer({ target, onClose, onSaved }: MarcaDrawerProps) {
  const { token } = useAuth();
  const ids = useId();
  const editing = target && target !== "new" ? target : null;
  // The page remounts the drawer (key) for each brand, so the form starts from that brand.
  const [values, setValues] = useState<MarcaFormValues>(() => (editing ? formFromMarca(editing) : EMPTY_FORM));
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const set = (patch: Partial<MarcaFormValues>) => setValues((current) => ({ ...current, ...patch }));

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!token) return;
    if (!values.nombre.trim()) {
      setError("El nombre es obligatorio.");
      return;
    }

    const input = {
      nombre: values.nombre.trim(),
      icon: values.icon.trim(),
      page: values.page.trim(),
      // A saved logo that the user removed (and did not replace).
      quitarLogoLight: !!editing?.logoLight && values.logoLight === null,
      quitarLogoDark: !!editing?.logoDark && values.logoDark === null,
    };
    const files = {
      logoLight: values.logoLight?.kind === "file" ? values.logoLight.file : null,
      logoDark: values.logoDark?.kind === "file" ? values.logoDark.file : null,
    };

    setIsSaving(true);
    setError(null);
    try {
      const saved = editing
        ? await strapiApi.updateAdminMarca(token, editing.documentId, input, files)
        : await strapiApi.createAdminMarca(token, input, files);
      onSaved(saved);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setIsSaving(false);
    }
  };

  const iconPreview = values.icon.trim();

  return (
    <Drawer
      isOpen={target !== null}
      onClose={isSaving ? () => {} : onClose}
      title={editing ? `Editar ${editing.nombre || "marca"}` : "Nueva marca"}
      size="md"
      className="!w-full sm:!w-[480px] !min-w-0"
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-5 p-5">
        <Field label="Nombre" htmlFor={`${ids}-nombre`}>
          <input
            id={`${ids}-nombre`}
            type="text"
            value={values.nombre}
            maxLength={80}
            disabled={isSaving}
            onChange={(e) => set({ nombre: e.target.value })}
            placeholder="Crestone"
            className={`${FIELD} px-3 py-2`}
          />
        </Field>

        <Field label="Icono" htmlFor={`${ids}-icon`}>
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-neutral-800 bg-neutral-400">
              {iconPreview ? <CaralIcon name={iconPreview as Icons} size={24} /> : null}
            </span>
            <input
              id={`${ids}-icon`}
              type="text"
              list={`${ids}-icons`}
              value={values.icon}
              maxLength={60}
              disabled={isSaving}
              onChange={(e) => set({ icon: e.target.value })}
              placeholder="Crestone"
              className={`${FIELD} px-3 py-2`}
            />
            <datalist id={`${ids}-icons`}>
              {BRAND_ICONS.map((name) => (
                <option key={name} value={name} />
              ))}
            </datalist>
          </div>
          <p className="text-xs text-neutral-800">
            Nombre de un icono de Caral. Se usa en el selector de marca del curso y en el certificado.
          </p>
        </Field>

        <Field label="Página del producto" htmlFor={`${ids}-page`}>
          <input
            id={`${ids}-page`}
            type="url"
            value={values.page}
            disabled={isSaving}
            onChange={(e) => set({ page: e.target.value })}
            placeholder="https://www.ejemplo.com/producto"
            className={`${FIELD} px-3 py-2`}
          />
        </Field>

        <Field label="Logo para fondo claro">
          <FileDropzone
            label="Arrastra o selecciona una imagen"
            accept="image/*"
            value={values.logoLight}
            onChange={(logoLight) => set({ logoLight })}
            disabled={isSaving}
          />
        </Field>

        <Field label="Logo para fondo oscuro">
          <FileDropzone
            label="Arrastra o selecciona una imagen"
            accept="image/*"
            value={values.logoDark}
            onChange={(logoDark) => set({ logoDark })}
            disabled={isSaving}
          />
        </Field>

        {error && <p className="text-sm text-red-600">{error}</p>}

        <div className="flex justify-end gap-3">
          <Button type="button" variant="ghost" hasBorder onClick={onClose} disabled={isSaving}>
            Cancelar
          </Button>
          <Button type="submit" variant="info" iconName="save" disabled={isSaving}>
            {isSaving ? "Guardando…" : editing ? "Guardar cambios" : "Crear marca"}
          </Button>
        </div>
      </form>
    </Drawer>
  );
}

export default function AdminMarcasPage() {
  const { token } = useAuth();
  const [marcas, setMarcas] = useState<AdminMarca[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [target, setTarget] = useState<AdminMarca | "new" | null>(null);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;

    strapiApi
      .getAdminMarcas(token)
      .then((data) => {
        if (!cancelled) setMarcas(data);
      })
      .catch((err: Error) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [token]);

  const handleSaved = (saved: AdminMarca) => {
    setMarcas((current) =>
      [...current.filter((m) => m.documentId !== saved.documentId), saved].sort((a, b) =>
        a.nombre.localeCompare(b.nombre, "es", { sensitivity: "base" }),
      ),
    );
    setTarget(null);
  };

  const columns: Column<AdminMarca>[] = [
    { key: "logo", header: "Logo", width: "150px", render: (m) => <LogoThumb marca={m} /> },
    {
      key: "nombre",
      header: "Nombre",
      render: (m) => <span className="font-medium text-neutral-900">{m.nombre || "Sin nombre"}</span>,
    },
    { key: "icon", header: "Icono", width: "200px", render: (m) => <IconCell icon={m.icon} /> },
    {
      key: "page",
      header: "Página",
      render: (m) =>
        m.page ? (
          <a
            href={m.page}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="block max-w-xs truncate text-info-main hover:underline"
            title={m.page}
          >
            {m.page.replace(/^https?:\/\//, "")}
          </a>
        ) : (
          <span className="text-neutral-800">-</span>
        ),
    },
  ];

  return (
    <RoleGuard allow={[ROLES.courseAdmin]}>
      <div className="flex flex-col gap-6 w-full">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-col gap-1">
            <p className="text-neutral-800 text-sm font-medium">Administrador</p>
            <h1 className="text-2xl font-semibold text-neutral-900">Marcas</h1>
            <p className="text-neutral-800">
              Las marcas identifican el producto de cada curso: su logo aparece en el curso y en el certificado.
            </p>
          </div>

          <Button variant="info" size="lg" iconName="plus" onClick={() => setTarget("new")}>
            Nueva marca
          </Button>
        </div>

        {isLoading ? (
          <p className="text-neutral-800">Cargando marcas…</p>
        ) : error ? (
          <p className="text-red-600">{error}</p>
        ) : marcas.length === 0 ? (
          <p className="text-neutral-800">Todavía no hay marcas creadas.</p>
        ) : (
          <Table data={marcas} columns={columns} hasBorder className="!shadow-md" onRowClick={(marca) => setTarget(marca)} />
        )}
      </div>

      <MarcaDrawer
        key={target === null ? "closed" : target === "new" ? "new" : target.documentId}
        target={target}
        onClose={() => setTarget(null)}
        onSaved={handleSaved}
      />
    </RoleGuard>
  );
}
