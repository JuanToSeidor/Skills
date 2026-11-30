/**
 * Public URL of the Strapi backend, read at RUNTIME so one Docker image works in any
 * environment (the URL is set on the container, e.g. in Portainer).
 *
 * - Server: `SKILLS_BACKEND_URL` (not NEXT_PUBLIC_, so Next does not inline it at build).
 * - Browser: the value the server wrote into the page (see RuntimeEnv in the root layouts).
 * - Fallback: NEXT_PUBLIC_API_URL / NEXT_PUBLIC_STRAPI_URL, inlined at build (local dev).
 *
 * Always call it when the URL is needed (not at module load): in the browser the
 * injected value is only guaranteed once the page has loaded.
 */

declare global {
  interface Window {
    __SKILLS_ENV__?: { backendUrl?: string };
  }
}

const DEFAULT_BACKEND_URL = "http://localhost:1337";

/** Without trailing slash or `/api`, e.g. "https://api.skills.example.com". */
function normalize(url: string) {
  return url.trim().replace(/\/+$/, "").replace(/\/api$/, "");
}

const buildTimeUrl = () => process.env.NEXT_PUBLIC_STRAPI_URL || process.env.NEXT_PUBLIC_API_URL || DEFAULT_BACKEND_URL;

/** Server only: the value RuntimeEnv sends to the browser. */
export function serverBackendUrl() {
  return normalize(process.env.SKILLS_BACKEND_URL || buildTimeUrl());
}

export function backendUrl() {
  if (typeof window === "undefined") return serverBackendUrl();
  return normalize(window.__SKILLS_ENV__?.backendUrl || buildTimeUrl());
}

/** Strapi REST API base, e.g. "https://api.skills.example.com/api". */
export const apiUrl = () => `${backendUrl()}/api`;

/** Strapi's built-in MCP server (Streamable HTTP). */
export const mcpUrl = () => `${backendUrl()}/mcp`;
