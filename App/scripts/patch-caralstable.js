// caralstable@1.0.0 publica CSS inválido: `var(--size/p,16px)` y `var(--height/p,...)`
// llevan un "/" sin escapar dentro del nombre de la variable, y el parser CSS de
// Turbopack falla con "Unexpected token Delim('/')". Este script lo escapa tras cada
// `npm install` / `npm ci`. Es idempotente; se puede quitar cuando caralstable lo corrija.
const fs = require("fs");
const path = require("path");

const file = path.join(__dirname, "..", "node_modules", "caralstable", "dist", "index.css");
if (!fs.existsSync(file)) process.exit(0);

const css = fs.readFileSync(file, "utf8");
const fixed = css.replace(/var\(--(size|height)\/p,/g, "var(--$1\\/p,");
if (fixed !== css) {
  fs.writeFileSync(file, fixed);
  console.log("[patch-caralstable] CSS corregido");
}
