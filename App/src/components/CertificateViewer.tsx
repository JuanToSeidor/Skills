import { backendUrl } from "@/lib/backendUrl";
import React from "react";
import { CaralIcon } from "iconcaral2";
import { Certificate } from "@/lib/api";
import BrandLogo from "./BrandLogo";
import { resolveCertificateConfig } from "@/lib/certificateConfig";

export const getBrandStyles = (brandName?: string) => {
  const brand = (brandName || "").toLowerCase().trim();
  switch (brand) {
    case "crestone":
      return {
        bgGradient: "from-[#0F2027] via-[#203A43] to-[#2C5364]",
        accentColor: "text-[#0086FF]",
        badgeColor: "bg-amber-100/90 text-amber-800 border-amber-200",
        brandTitle: "CRESTONE ACADEMY",
      };
    case "daiana":
      return {
        bgGradient: "from-[#2C3E50] to-[#FD746C]",
        accentColor: "text-purple-600",
        badgeColor: "bg-purple-100/90 text-purple-800 border-purple-200",
        brandTitle: "DAIANA TRAINING",
      };
    case "harbinger":
      return {
        bgGradient: "from-[#11998e] to-[#38ef7d]",
        accentColor: "text-rose-600",
        badgeColor: "bg-rose-100/90 text-rose-800 border-rose-200",
        brandTitle: "HARBINGER LEARNING",
      };
    default:
      return {
        bgGradient: "from-[#0D192C] via-[#1E3A8A] to-[#3B82F6]",
        accentColor: "text-[#0086FF]",
        badgeColor: "bg-sky-100/90 text-sky-850 border-sky-200",
        brandTitle: "SKILLS COMPLETO",
      };
  }
};

interface CertificateViewerProps {
  certificate: Certificate;
  studentName?: string;
  verificationUrl?: string;
  /** Overrides the course certificate image, e.g. a local file in the course creator preview. */
  imageUrlOverride?: string | null;
}

export default function CertificateViewer({
  certificate,
  studentName,
  verificationUrl,
  imageUrlOverride,
}: CertificateViewerProps) {
  const resolvedStudentName = studentName || (
    certificate.user?.nombre && certificate.user?.apellido
      ? `${certificate.user.nombre} ${certificate.user.apellido}`
      : certificate.user?.username || "Usuario de Skills"
  );

  const brandName = certificate.curso?.marca?.Nombre || certificate.marca || "Skills Academy";
  const brandStyles = getBrandStyles(brandName);
  const imageUrl = imageUrlOverride ?? (certificate.curso?.Certificado?.url
    ? `${backendUrl()}${certificate.curso.Certificado.url}`
    : (certificate.imagen?.url ? `${backendUrl()}${certificate.imagen.url}` : null));
  const brandIconName = certificate.marca || "Crestone";
  const config = resolveCertificateConfig(certificate.curso?.CertificadoConfig);

  const headerLogos = [
    config.mostrarLogoMarca && (
      <BrandLogo
        key="marca"
        marca={certificate.curso?.marca}
        fallbackName={brandIconName}
        mode="light"
        size={36}
        className="h-9 object-contain"
      />
    ),
    config.mostrarLogoSkills && <img key="skills" src="/img/Logo.png" alt="Skills" className="h-6 object-contain" />,
    config.mostrarLogoSeidor && (
      <img key="seidor" src="/img/seidor-analytics.png" alt="SEIDOR Analytics" className="h-6 object-contain" />
    ),
  ].filter(Boolean);

  return (
    <div className="w-full max-w-5xl mx-auto bg-white shadow-2xl rounded-3xl overflow-hidden flex flex-col md:flex-row border border-slate-200/50 print:border-none print:shadow-none print:m-0 print:rounded-none certificate-print-card">

      {/* Left Block (60%): Dynamic Diploma Details */}
      <div className="w-full md:w-[60%] bg-white p-8 md:p-14 flex flex-col justify-between min-h-[480px] print:w-[60%] print:p-8 certificate-print-left">
        <div>
          {/* Header Logos */}
          {headerLogos.length > 0 && (
            <div className="flex items-center gap-4 mb-10">
              {headerLogos.map((logo, index) => (
                <React.Fragment key={index}>
                  {index > 0 && <div className="w-px h-6 bg-gray-300" />}
                  {logo}
                </React.Fragment>
              ))}
            </div>
          )}

          {/* Title Content */}
          <p className="text-[12px] md:text-xs text-gray-500 mb-5">
            {config.textoOtorga}
          </p>
          <h2 className="text-3xl md:text-4.5xl font-extrabold text-info-main tracking-tight  capitalize">
            {resolvedStudentName}
          </h2>
          <p className="text-sm text-slate-500 max-w-md leading-relaxed mb-4">
            {config.textoFormacion}
          </p>
          <h3 className="text-xl md:text-2xl font-extrabold text-seidor-main tracking-tight uppercase leading-snug">
            {certificate.curso?.Titulo || "Curso de Especialización"}
          </h3>
        </div>

        {/* QR Code and Issuing Info at the Bottom */}
        <div className="flex items-end justify-between mt-12 pt-6 border-t border-slate-100">
          {verificationUrl && config.mostrarQR && (
            <div className="bg-white p-1.5 border border-slate-200 rounded-xl inline-block shadow-sm shrink-0">
              <img
                src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(verificationUrl)}`}
                alt="Código QR de Verificación"
                className="w-16 h-16 md:w-20 md:h-20"
              />
            </div>
          )}
          <div className="text-right text-xs text-slate-400 font-medium">
            <p className="uppercase text-[9px] font-bold tracking-wider text-slate-400">Entidad Emisora</p>
            <p className="text-slate-800 font-extrabold mt-0.5">{brandName}</p>
            <p className="text-[10px] text-slate-500 font-mono mt-1">ID: {certificate.codigo.slice(0, 8)}...</p>
          </div>
        </div>
      </div>

      {/* Right Block (40%): Image Background or Fallback Gradient */}
      <div
        className={`w-full md:w-[40%] min-h-[300px] md:min-h-full relative overflow-hidden flex items-center justify-center print:w-[40%] certificate-print-right ${imageUrl ? "" : `bg-gradient-to-br ${brandStyles.bgGradient}`
          }`}
        style={
          imageUrl
            ? {
              backgroundImage: `url(${imageUrl})`,
              backgroundSize: "cover",
              backgroundPosition: "center",
            }
            : {}
        }
      >
        {/* Fallback Graphic Rings and Logo */}
        {!imageUrl && (
          <>
            {/* SVG overlapping decorative circles */}
            <div className="absolute inset-0 opacity-20 pointer-events-none">
              <svg className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
                <circle cx="100%" cy="0" r="180" fill="none" stroke="white" strokeWidth="2" />
                <circle cx="100%" cy="0" r="280" fill="none" stroke="white" strokeWidth="2" />
                <circle cx="100%" cy="0" r="380" fill="none" stroke="white" strokeWidth="1.5" />
              </svg>
            </div>
            <div className="z-10 flex flex-col items-center gap-3">
              <BrandLogo
                marca={certificate.curso?.marca}
                fallbackName={brandIconName}
                mode="dark"
                size={70}
                className="h-16 object-contain drop-shadow-xl"
              />
              <span className="text-white font-extrabold text-sm tracking-widest uppercase">
                {brandStyles.brandTitle}
              </span>
            </div>
          </>
        )}
      </div>

    </div>
  );
}
