"use client";

import { backendUrl } from "@/lib/backendUrl";
import React, { useState, useEffect } from "react";
import { strapiApi, Certificate } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { Button, Chip } from "caralstable";
import { CaralIcon } from "iconcaral2";
import Link from "next/link";
import CertificateViewer, { getBrandStyles } from "@/components/CertificateViewer";
import BrandLogo from "@/components/BrandLogo";

export default function CertificadosPage() {
  const { user, token } = useAuth();
  const [certificates, setCertificates] = useState<Certificate[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedCertificate, setSelectedCertificate] = useState<Certificate | null>(null);
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [copiedDetail, setCopiedDetail] = useState(false);

  useEffect(() => {
    if (!token) return;

    const fetchCerts = async () => {
      try {
        setIsLoading(true);
        const data = await strapiApi.getUserCertificates(token);
        setCertificates(data);
      } catch (err) {
        console.error("Failed to fetch certificates:", err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchCerts();
  }, [token]);

  const handleCopyLink = (cert: Certificate) => {
    if (typeof window !== "undefined") {
      const url = `${window.location.origin}/certificado/${cert.codigo}`;
      navigator.clipboard.writeText(url);

      if (selectedCertificate) {
        setCopiedDetail(true);
        setTimeout(() => setCopiedDetail(false), 2000);
      } else {
        setCopiedId(cert.id);
        setTimeout(() => setCopiedId(null), 2000);
      }
    }
  };

  const handlePrint = () => {
    if (typeof window !== "undefined") {
      window.print();
    }
  };

  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString("es-ES", {
        day: "numeric",
        month: "long",
        year: "numeric",
      });
    } catch (e) {
      return dateString;
    }
  };



  if (isLoading) {
    return (
      <div className="flex flex-col gap-8 w-full mx-auto pb-20 justify-center items-center min-h-[400px]">
        <div className="h-10 w-10 animate-spin rounded-full border-3 border-sky-600 border-t-transparent"></div>
        <p className="text-slate-500 font-bold text-sm">Cargando tus certificados...</p>
      </div>
    );
  }

  // Detail View of selected certificate
  if (selectedCertificate) {
    const studentName = user?.nombre && user?.apellido
      ? `${user.nombre} ${user.apellido}`
      : user?.username || "Usuario de Skills";

    const verificationUrl = typeof window !== "undefined"
      ? `${window.location.origin}/certificado/${selectedCertificate.codigo}`
      : "";

    return (
      <div className="flex flex-col gap-8 w-full mx-auto pb-20 print:p-0 print:m-0">

        {/* Header section (Figma layout) */}
        <div className="flex items-center justify-between print:hidden">
          <div className="flex gap-2 items-center text-xl">
            <span className="text-neutral-800 font-normal">Hola</span>
            <span className="font-bold text-neutral-900">{user?.username || "Daniel"}</span>
          </div>
          <div className="flex gap-3">
            <Button variant="ghost" iconName="search" isIconButton className="border-neutral-500 h-11 w-11 shadow-sm" />
            <Button variant="ghost" iconName="bell" isIconButton className="border-neutral-500 h-11 w-11 shadow-sm" />
            <Button variant="ghost" className="border-neutral-500 h-11 shadow-sm gap-2">
              <span className="text-info-main font-bold">{user?.Exp ?? 0}</span>
              <Chip hasBorder label="XP" justIcon iconName="bolt" variant="warning" />
            </Button>
          </div>
        </div>

        {/* Back Link */}
        <div className="print:hidden">
          <Button
            variant="ghost"
            onClick={() => setSelectedCertificate(null)}
            className="flex items-center gap-1 text-slate-500 font-bold hover:text-slate-800 transition-colors"
          >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5 8.25 12l7.5-7.5" />
            </svg>
            Volver a mis certificados
          </Button>
        </div>

        {/* Detailed Certificate split card */}
        <CertificateViewer
          certificate={selectedCertificate}
          studentName={studentName}
          verificationUrl={verificationUrl}
        />

        {/* Action buttons */}
        <div className="w-full max-w-4xl mx-auto flex justify-end items-center gap-4 mt-8 print:hidden">
          <Button
            variant="ghost"
            onClick={handlePrint}
            iconName="arrowDownToLine"
          >
            Descargar PDF
          </Button>
          <Button
            variant="success"
            onClick={() => handleCopyLink(selectedCertificate)}
          >
            {copiedDetail ? "¡Enlace Copiado!" : "Copiar enlace de verificacion"}
          </Button>
        </div>

      </div>
    );
  }

  // List View of all certificates
  return (
    <div className="flex flex-col gap-8 w-full mx-auto pb-20">
      {/* Header section (Figma layout) */}
      <div className="flex items-center justify-between">
        <div className="flex gap-2 items-center text-xl">
          <span className="text-neutral-800 font-normal">Hola</span>
          <span className="font-bold text-neutral-900">{user?.username || "Daniel"}</span>
        </div>
        <div className="flex gap-3">
          <Button variant="ghost" iconName="search" isIconButton className="border-neutral-500 h-11 w-11 shadow-sm" />
          <Button variant="ghost" iconName="bell" isIconButton className="border-neutral-500 h-11 w-11 shadow-sm" />
          <Button variant="ghost" className="border-neutral-500 h-11 shadow-sm gap-2">
            <span className="text-info-main font-bold">{user?.Exp ?? 0}</span>
            <Chip hasBorder label="XP" justIcon iconName="bolt" variant="warning" />
          </Button>
        </div>
      </div>

      <div>
        <h2 className="text-2xl font-bold text-slate-800 mb-2">Mis Certificados</h2>
        <p className="text-slate-500 text-sm">Consulta, descarga y comparte las certificaciones oficiales obtenidas en la plataforma.</p>
      </div>

      {certificates.length === 0 ? (
        /* Empty State */
        <div className="bg-white rounded-3xl border border-slate-200/70 p-12 text-center flex flex-col items-center gap-4 max-w-xl mx-auto mt-6 shadow-sm">
          <div className="bg-slate-50 p-4 rounded-full text-slate-400">
            <CaralIcon name="certificate" size={40} />
          </div>
          <h3 className="text-lg font-bold text-slate-800">Aún sin certificados</h3>
          <p className="text-slate-500 text-sm leading-relaxed max-w-md">
            No tienes certificaciones acumuladas todavía. Completa el 100% de las lecciones publicadas de un curso para emitir tu certificado seguro al instante.
          </p>
          <div className="h-px bg-slate-100 w-full my-2" />
          <Link href="/campus/cursos" style={{ textDecoration: 'none' }}>
            <Button variant="info" className="px-6 font-semibold">
              Explorar Cursos
            </Button>
          </Link>
        </div>
      ) : (
        /* Grid of certificates (Figma 288-2004 inspired cards) */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 w-full items-stretch mt-4">
          {certificates.map((cert) => {
            const courseTitle = cert.curso?.Titulo || "Curso Completado";
            const formattedDate = formatDate(cert.fecha);
            const certBrandName = cert.curso?.marca?.Nombre || cert.marca;
            const brandStyles = getBrandStyles(certBrandName);
            const hasImage = !!cert.curso?.Certificado?.url || !!cert.imagen?.url;

            return (
              <div
                key={cert.id}
                className="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-md flex flex-col justify-between hover:shadow-xl transition-all duration-300"
              >
                {/* Visual Card Header (Mock miniature layout) */}
                <div
                  className={`h-32 relative flex items-center justify-center p-4 ${(cert.curso?.Certificado?.url || cert.imagen?.url) ? "" : `bg-gradient-to-br ${brandStyles.bgGradient}`
                    }`}
                  style={
                    (cert.curso?.Certificado?.url || cert.imagen?.url)
                      ? {
                        backgroundImage: `url(${backendUrl()}${cert.curso?.Certificado?.url || cert.imagen?.url})`,
                        backgroundSize: "cover",
                        backgroundPosition: "center",
                      }
                      : {}
                  }
                >
                  {!(cert.curso?.Certificado?.url || cert.imagen?.url) && (
                    <div className="absolute inset-0 opacity-10 pointer-events-none">
                      <svg className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
                        <circle cx="100%" cy="0" r="100" fill="none" stroke="white" strokeWidth="1.5" />
                        <circle cx="100%" cy="0" r="180" fill="none" stroke="white" strokeWidth="1" />
                      </svg>
                    </div>
                  )}
                  {!(cert.curso?.Certificado?.url || cert.imagen?.url) && (
                    <div className="z-10 flex flex-col items-center gap-1.5 text-center">
                      <BrandLogo
                        marca={cert.curso?.marca}
                        fallbackName={cert.marca || "Crestone"}
                        mode="dark"
                        size={36}
                        className="h-9 object-contain drop-shadow-md"
                      />
                      <span className="text-[9px] font-extrabold tracking-widest text-white/95 uppercase font-mono">
                        {certBrandName || "Skills"}
                      </span>
                    </div>
                  )}
                  <div className="absolute top-3 right-3 bg-white/10 backdrop-blur-md px-2 py-0.5 rounded-lg border border-white/20 text-[9px] font-mono text-white">
                    {hasImage ? "Gráfico" : "Digital"}
                  </div>
                </div>

                {/* Card Info Body */}
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div className="mb-4">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">
                      Emitido el {formattedDate}
                    </span>
                    <h3 className="text-base font-extrabold text-slate-800 mt-1 leading-snug line-clamp-2">
                      {courseTitle}
                    </h3>
                  </div>

                  {/* Actions buttons */}
                  <div className="flex items-center gap-3 pt-3 border-t border-slate-100">
                    <Button
                      variant="ghost"
                      onClick={() => handleCopyLink(cert)}
                      className="flex-1"
                    >
                      <div className="flex items-center justify-center gap-1.5">
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-3.5 h-3.5">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M7.217 10.907a2.25 2.25 0 1 0 0 2.186m0-2.186c.18.324.283.696.283 1.093s-.103.77-.283 1.093m0-2.186 9.566-5.314m-9.566 7.5 9.566 5.314m0 0a2.25 2.25 0 1 0 3.935 2.186 2.25 2.25 0 0 0-3.935-2.186Zm0-12.814a2.25 2.25 0 1 0 3.933-2.185 2.25 2.25 0 0 0-3.933 2.185Z" />
                        </svg>
                        {copiedId === cert.id ? "¡Copiado!" : "Compartir"}
                      </div>
                    </Button>
                    <Button
                      variant="info"
                      onClick={() => setSelectedCertificate(cert)}
                      className="flex-1 font-semibold"
                    >
                      Ver
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
