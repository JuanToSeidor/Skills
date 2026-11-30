import { connection } from "next/server";
import { serverBackendUrl } from "@/lib/backendUrl";

/**
 * Sends runtime configuration from the container's environment to the browser
 * (read through `backendUrl()`). Render it first in the <head> of every root layout.
 *
 * `connection()` makes this render at request time, so the value is read when the
 * container runs instead of being frozen into the HTML at `next build`.
 */
export async function RuntimeEnv() {
  await connection();
  const env = { backendUrl: serverBackendUrl() };
  // Escape "<" so the value can never close the script tag.
  const json = JSON.stringify(env).replace(/</g, "\\u003c");
  return <script dangerouslySetInnerHTML={{ __html: `window.__SKILLS_ENV__=${json};` }} />;
}
