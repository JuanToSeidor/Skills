"use client";

import { backendUrl } from "@/lib/backendUrl";
import { Toggle } from "caralstable";
import { CaralIcon, type Icons } from "iconcaral2";
import type { Marca } from "@/lib/api";
import { CERTIFICATE_TEXT_MAX, DEFAULT_CERTIFICATE_CONFIG, type CertificateConfig } from "@/lib/certificateConfig";
import { FileDropzone, type MediaValue } from "./FileDropzone";

interface CertificateEditorProps {
  config: CertificateConfig;
  onChange: (patch: Partial<CertificateConfig>) => void;
  courseTitle: string;
  marca: Marca | undefined;
  /** Image shown on the right side of the certificate. */
  image: MediaValue | null;
  onImageChange: (value: MediaValue | null) => void;
  disabled?: boolean;
}

/**
 * Certificate tab of the course creator: edit the two texts in place and
 * switch each element on or off. Hidden elements stay visible but faded.
 */
export function CertificateEditor({ config, onChange, courseTitle, marca, image, onImageChange, disabled }: CertificateEditorProps) {
  return (
    <div className="flex w-full flex-col overflow-hidden rounded-lg border border-neutral-500 md:flex-row">
      <div className="flex min-h-[561px] min-w-0 flex-1 flex-col justify-between gap-6 p-2.5">
        <div className="flex flex-wrap items-center gap-2.5 p-2.5">
          <Switchable
            visible={config.mostrarLogoMarca}
            onToggle={(v) => onChange({ mostrarLogoMarca: v })}
            label="logo de la marca"
            disabled={disabled}
          >
            <MarcaLogo marca={marca} />
          </Switchable>
          <Divider />
          <Switchable
            visible={config.mostrarLogoSkills}
            onToggle={(v) => onChange({ mostrarLogoSkills: v })}
            label="logo de Skills"
            disabled={disabled}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/img/Logo.png" alt="Skills" className="h-[29px] w-auto object-contain" />
          </Switchable>
          <Divider />
          <Switchable
            visible={config.mostrarLogoSeidor}
            onToggle={(v) => onChange({ mostrarLogoSeidor: v })}
            label="logo de SEIDOR Analytics"
            disabled={disabled}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/img/seidor-analytics.png" alt="SEIDOR Analytics" className="h-[27px] w-[118px] object-contain" />
          </Switchable>
        </div>

        <div className="flex flex-col gap-[5px]">
          <EditableText
            value={config.textoOtorga}
            onChange={(textoOtorga) => onChange({ textoOtorga })}
            fallback={DEFAULT_CERTIFICATE_CONFIG.textoOtorga}
            label="Texto antes del nombre del alumno"
            className="text-neutral-900"
            disabled={disabled}
          />
          <p className="break-words text-[48px] font-extrabold leading-normal text-info-main">Nombre Persona</p>
          <EditableText
            value={config.textoFormacion}
            onChange={(textoFormacion) => onChange({ textoFormacion })}
            fallback={DEFAULT_CERTIFICATE_CONFIG.textoFormacion}
            label="Texto antes del nombre del curso"
            className="max-w-[487px] text-neutral-800"
            disabled={disabled}
          />
          <p className="break-words text-[30px] font-semibold leading-[35px] tracking-[-0.225px] text-info-main">
            {courseTitle.trim() || "[Nombre del Curso o Programa]"}
          </p>
        </div>

        <div className="flex items-end gap-2.5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/img/certificado-qr-muestra.png"
            alt="QR de verificación (muestra)"
            className={`size-[164px] rounded-md bg-white object-cover transition-opacity ${config.mostrarQR ? "" : "opacity-30"}`}
          />
          <Toggle
            checked={config.mostrarQR}
            onChange={(v) => onChange({ mostrarQR: v })}
            label="habilitar QR"
            disabled={disabled}
          />
        </div>
      </div>

      <div className="min-h-[240px] w-full shrink-0 md:w-[361px]">
        <FileDropzone
          label="Cargar o arrastrar portada"
          accept="image/*"
          value={image}
          onChange={onImageChange}
          size="fill"
          disabled={disabled}
        />
      </div>
    </div>
  );
}

function Switchable({
  visible,
  onToggle,
  label,
  disabled,
  children,
}: {
  visible: boolean;
  onToggle: (visible: boolean) => void;
  label: string;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-center gap-2.5">
      <div className={`transition-opacity ${visible ? "" : "opacity-30"}`} aria-hidden={!visible}>
        {children}
      </div>
      <span className="sr-only">Mostrar {label}</span>
      <Toggle checked={visible} onChange={onToggle} disabled={disabled} />
    </div>
  );
}

function Divider() {
  return <div className="w-px self-stretch bg-neutral-800" />;
}

/** Brand logo as in the design: the uploaded logo, or its Caral icon plus the name. */
function MarcaLogo({ marca }: { marca: Marca | undefined }) {
  if (!marca) {
    return <span className="text-sm text-neutral-800">Elige una marca</span>;
  }
  if (marca.LogoLight?.url) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={`${backendUrl()}${marca.LogoLight.url}`} alt={marca.Nombre} className="h-7 w-auto object-contain" />;
  }
  return (
    <span className="flex items-center gap-2.5">
      {marca.Icon && <CaralIcon name={marca.Icon as Icons} size={24} />}
      <span className="text-xl font-semibold leading-7 tracking-[-0.1px] text-neutral-900">{marca.Nombre}</span>
    </span>
  );
}

/**
 * Text edited in place: looks like the certificate text, shows a border on hover and focus.
 * Left empty, it goes back to the default text (the certificate never shows a blank line).
 */
function EditableText({
  value,
  onChange,
  fallback,
  label,
  className = "",
  disabled,
}: {
  value: string;
  onChange: (value: string) => void;
  fallback: string;
  label: string;
  className?: string;
  disabled?: boolean;
}) {
  return (
    <textarea
      value={value}
      onChange={(e) => onChange(e.target.value)}
      onBlur={() => {
        if (!value.trim()) onChange(fallback);
      }}
      aria-label={label}
      title="Haz clic para editar"
      maxLength={CERTIFICATE_TEXT_MAX}
      rows={1}
      disabled={disabled}
      className={`-mx-1.5 w-full resize-none rounded-md border border-dashed border-transparent bg-transparent px-1.5 leading-6 [field-sizing:content] hover:border-neutral-800 focus:border-info-main focus:outline-none disabled:hover:border-transparent ${className}`}
    />
  );
}
