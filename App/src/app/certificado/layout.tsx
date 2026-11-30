import type { Metadata } from "next";
import "../globals.css";
import { RuntimeEnv } from "@/components/RuntimeEnv";

export const metadata: Metadata = {
  title: "Verificación de Certificado | SEIDOR",
  description: "Portal de verificación pública de certificados de entrenamiento.",
};

export default function CertificadoLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" suppressHydrationWarning>
      <head>
        <RuntimeEnv />
      </head>
      <body className="bg-slate-50 min-h-screen">
        {children}
      </body>
    </html>
  );
}
