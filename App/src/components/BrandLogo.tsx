import { backendUrl } from "@/lib/backendUrl";
import React from "react";
import { CaralIcon } from "iconcaral2";


interface BrandLogoProps {
  marca?: {
    Nombre: string;
    LogoLight?: { url: string } | null;
    LogoDark?: { url: string } | null;
  } | null;
  fallbackName?: string;
  mode: "light" | "dark";
  size?: number;
  className?: string;
}

export default function BrandLogo({
  marca,
  fallbackName,
  mode,
  size = 36,
  className,
}: BrandLogoProps) {
  const brandName = marca?.Nombre || fallbackName || "Skills Academy";
  const brandIconName = fallbackName || "Crestone";

  const logoUrl = mode === "light" ? marca?.LogoLight?.url : marca?.LogoDark?.url;

  if (logoUrl) {
    return (
      <img
        src={`${backendUrl()}${logoUrl}`}
        alt={`Logo ${brandName}`}
        className={className}
      />
    );
  }

  return (
    <CaralIcon
      name={brandIconName as any}
      size={size}
      classname={mode === "dark" ? "text-white" : ""}
    />
  );
}
