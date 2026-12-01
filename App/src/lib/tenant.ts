import { apiUrl, backendUrl } from "@/lib/backendUrl";

export interface Workspace {
  id: number;
  documentId: string;
  nombre: string;
  slug: string;
  logo?: {
    url: string;
  };
  banner?: {
    url: string;
  };
  logoCompacto?: {
    url: string;
  };
  colorAcento?: string | null;
  colorPrincipal?: string | null;
}


export function getSubdomain(): string | null {
  if (typeof window === 'undefined') return null;

  const hostname = window.location.hostname;
  
  // Ignore IP addresses
  if (hostname.match(/^(\d{1,3}\.){3}\d{1,3}$/)) return null;

  const parts = hostname.split('.');
  
  // e.g., seidor.localhost -> parts = ["seidor", "localhost"]
  // e.g., seidor.skills.com -> parts = ["seidor", "skills", "com"]
  if (parts.length > 1) {
    const firstPart = parts[0];
    if (firstPart.toLowerCase() === 'www') return null;
    
    // In local development, if we use e.g. "seidor.localhost", parts are ["seidor", "localhost"]
    return firstPart;
  }

  return null;
}

export async function fetchWorkspaceBySlug(slug: string): Promise<Workspace | null> {
  try {
    const response = await fetch(`${apiUrl()}/workspaces?filters[slug][$eq]=${slug}&populate=*`);
    if (!response.ok) return null;
    
    const data = await response.json();
    if (data && data.data && data.data.length > 0) {
      const ws = data.data[0];
      
      // Map Strapi structure to flat Workspace object
      return {
        id: ws.id,
        documentId: ws.documentId,
        nombre: ws.nombre,
        slug: ws.slug,
        logo: ws.logo ? { url: `${backendUrl()}${ws.logo.url}` } : undefined,
        banner: ws.banner ? { url: `${backendUrl()}${ws.banner.url}` } : undefined,
        logoCompacto: ws.logoCompacto ? { url: `${backendUrl()}${ws.logoCompacto.url}` } : undefined,
        colorAcento: ws.colorAcento ?? null,
        colorPrincipal: ws.colorPrincipal ?? null,
      };
    }
    return null;
  } catch (err) {
    console.error('Failed to fetch workspace branding:', err);
    return null;
  }
}
