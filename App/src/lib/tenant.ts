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

/**
 * Workspaces are addressed by path: /w/<slug> is the workspace's login.
 * Subdomains (<slug>.<base domain>) need wildcard DNS + certificate on the
 * proxy, so they only apply when NEXT_PUBLIC_BASE_DOMAIN is set, plus
 * <slug>.localhost in local development.
 */
const WORKSPACE_PATH = /^\/w\/([a-z0-9-]+)(?:\/|$)/;
const LAST_WORKSPACE_KEY = "workspaceSlug";

export function getSubdomain(): string | null {
  if (typeof window === 'undefined') return null;

  const hostname = window.location.hostname.toLowerCase();
  const base = (process.env.NEXT_PUBLIC_BASE_DOMAIN || "localhost").toLowerCase();
  if (!hostname.endsWith(`.${base}`)) return null;

  const sub = hostname.slice(0, -(base.length + 1));
  // Only a single label in front of the base domain is a workspace.
  if (!sub || sub.includes('.') || sub === 'www') return null;
  return sub;
}

/** Slug of the workspace this page was opened for: /w/<slug> first, then the subdomain. */
export function getWorkspaceSlug(): string | null {
  if (typeof window === 'undefined') return null;
  const match = window.location.pathname.match(WORKSPACE_PATH);
  return match ? match[1] : getSubdomain();
}

/** Login page of a workspace. */
export function workspaceLoginPath(slug: string): string {
  return `/w/${encodeURIComponent(slug)}`;
}

/** Full address of a workspace, as shown to admins. */
export function workspaceAddress(slug: string): string {
  if (typeof window === 'undefined') return workspaceLoginPath(slug);
  return `${window.location.origin}${workspaceLoginPath(slug)}`;
}

/** Remembers the workspace the user signed in from, so logout and expired sessions return there. */
export function rememberWorkspace(slug: string | null) {
  try {
    if (slug) localStorage.setItem(LAST_WORKSPACE_KEY, slug);
    else localStorage.removeItem(LAST_WORKSPACE_KEY);
  } catch {
    // Storage unavailable: logout falls back to the generic login.
  }
}

/** Login page to send a signed-out user to. */
export function loginPath(): string {
  const current = getWorkspaceSlug();
  if (current) return workspaceLoginPath(current);
  try {
    const last = localStorage.getItem(LAST_WORKSPACE_KEY);
    if (last) return workspaceLoginPath(last);
  } catch {
    // Storage unavailable.
  }
  return '/login';
}

export async function fetchWorkspaceBySlug(slug: string): Promise<Workspace | null> {
  try {
    const response = await fetch(`${apiUrl()}/workspaces?filters[slug][$eq]=${encodeURIComponent(slug)}&populate=*`);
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
