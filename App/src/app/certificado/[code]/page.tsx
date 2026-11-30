"use client";

import React, { useState, useEffect, use } from "react";
import { strapiApi, Certificate } from "@/lib/api";
import { Button } from "caralstable";
import { CaralIcon } from "iconcaral2";
import Link from "next/link";
import CertificateViewer, { getBrandStyles } from "@/components/CertificateViewer";
import BrandLogo from "@/components/BrandLogo";

export default function CertificateVerificationPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = use(params);

  const [certificate, setCertificate] = useState<Certificate | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [verificationUrl, setVerificationUrl] = useState("");

  useEffect(() => {
    if (typeof window !== "undefined") {
      setVerificationUrl(`${window.location.origin}/certificado/${code}`);
    }
  }, [code]);

  useEffect(() => {
    if (!code) return;

    const verify = async () => {
      try {
        setIsLoading(true);
        setError(null);
        const data = await strapiApi.verifyCertificate(code);
        setCertificate(data);
      } catch (err: any) {
        console.error("Verification failed:", err);
        setError(err.message || "No se pudo verificar el certificado.");
      } finally {
        setIsLoading(false);
      }
    };

    verify();
  }, [code]);

  const handleCopyLink = () => {
    if (typeof window !== "undefined") {
      navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handlePrint = () => {
    if (typeof window !== "undefined") {
      window.print();
    }
  };



  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center font-sans p-6">
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="h-10 w-10 animate-spin rounded-full border-3 border-sky-600 border-t-transparent"></div>
          <p className="text-slate-650 font-bold text-sm">Validando autenticidad del certificado...</p>
        </div>
      </div>
    );
  }

  if (error || !certificate) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center font-sans p-6">
        <div className="bg-white rounded-3xl border border-slate-200 shadow-xl p-8 max-w-md w-full text-center flex flex-col items-center gap-4">
          <div className="bg-red-50 p-4 rounded-full text-red-500">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-8 h-8">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9 3.75h.008v.008H12v-.008Z" />
            </svg>
          </div>
          <h3 className="text-lg font-bold text-slate-800">Verificación Fallida</h3>
          <p className="text-slate-500 text-sm leading-relaxed">
            {error || "No pudimos encontrar ningún certificado con el código de verificación ingresado."}
          </p>
          <div className="h-px bg-slate-100 w-full my-1" />
          <Link href="/campus" className="w-full" style={{ textDecoration: 'none' }}>
            <Button variant="info" style={{ width: '100%' }}>
              Ir al Campus
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  const studentName = certificate.user?.nombre && certificate.user?.apellido
    ? `${certificate.user.nombre} ${certificate.user.apellido}`
    : certificate.user?.username || "Usuario de Skills";

  const brandName = certificate.curso?.marca?.Nombre || certificate.marca || "Skills Academy";
  const brandStyles = getBrandStyles(brandName);

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col justify-between font-sans print:bg-white">
      {/* 1. Global Public Header (Figma dark navy style) */}
      <header className="bg-[#0D192C] px-8 py-4 flex items-center justify-between shadow-md shrink-0 print:hidden">
        <div className="flex items-center gap-3">
          <BrandLogo
            marca={certificate.curso?.marca}
            fallbackName={certificate.marca || "Crestone"}
            mode="dark"
            size={40}
            className="h-10 object-contain"
          />
        </div>

        <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-slate-350">
          <Link href="/campus" className="hover:text-white transition-colors text-slate-300" style={{ textDecoration: 'none' }}>Inicio</Link>
          <Link href="/campus/cursos" className="hover:text-white transition-colors text-slate-300" style={{ textDecoration: 'none' }}>Cursos</Link>
          <Link href="/campus/certificados" className="text-white font-bold border-b-2 border-sky-500 pb-1" style={{ textDecoration: 'none' }}>Certificados</Link>
        </nav>

        <div className="flex items-center gap-4">
          <Button variant="ghost" isIconButton iconName="mesagge" size="sm" className="text-slate-300" />
          <div className="w-8 h-8 rounded-full bg-sky-500 text-white flex items-center justify-center font-bold text-xs">
            {studentName.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)}
          </div>
        </div>
      </header>

      {/* 2. Main Verified Certificate Viewer Container */}
      <main className="flex-1 flex flex-col items-center justify-center p-6 md:p-12 max-w-5xl mx-auto w-full print:p-0 print:m-0">

        {/* Verification Status Banner */}
        <div className="w-full max-w-4xl bg-[#ECFDF5] border border-[#A7F3D0] rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-8 shadow-sm print:hidden">
          <div className="flex items-center gap-3">
            <div className="bg-[#10B981] p-2 rounded-full text-white shrink-0">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-5 h-5">
                <path fillRule="evenodd" d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.05-.143Z" clipRule="evenodd" />
              </svg>
            </div>
            <div>
              <p className="text-emerald-900 font-extrabold text-sm">Certificado Verificado Oficialmente</p>
              <p className="text-emerald-700 text-xs mt-0.5">Este documento es legítimo y fue emitido a través del sistema de entrenamiento.</p>
            </div>
          </div>
          <div className={`text-[10px] sm:text-xs font-mono px-3 py-1.5 rounded-xl border font-bold ${brandStyles.badgeColor} shrink-0`}>
            Cod: {code}
          </div>
        </div>

        {/* 3. Certificate Split Layout Card */}
        <CertificateViewer
          certificate={certificate}
          studentName={studentName}
          verificationUrl={verificationUrl}
        />

        {/* 4. Verified Action Buttons */}
        <div className="w-full max-w-4xl flex justify-end items-center gap-4 mt-8 print:hidden">
          <Button
            variant="ghost"
            onClick={handlePrint}
            iconName="arrowDownToLine"
          >

            Descargar PDF

          </Button>
          <Button
            variant="success"
            onClick={handleCopyLink}
          >
            {copied ? "¡Enlace Copiado!" : "Copiar enlace de verificacion"}
          </Button>
        </div>

        {/* Footer Brand Logo */}
        <div className="flex items-center justify-center gap-1.5 py-10 opacity-75 print:hidden">
          <span className="text-[11px] font-extrabold tracking-widest text-[#091E42]/80 uppercase">SEIDOR</span>
          <div className="w-px h-3.5 bg-slate-350" />
          <span className="text-[11px] font-semibold text-sky-600 tracking-wider">analytics</span>
        </div>

      </main>


    </div>
  );
}
