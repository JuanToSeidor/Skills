/**
 * Workspace branding edited by its workspace admin from the campus "Personalización" page:
 * name, slug (the tenant subdomain), accent and primary colors, and the logos.
 */

const WORKSPACE_UID = 'api::workspace.workspace';

const MEDIA = { fields: ['url', 'mime', 'name', 'width', 'height'] };
const POPULATE = { logo: MEDIA, logoCompacto: MEDIA, banner: MEDIA };

const HEX_COLOR = /^#[0-9a-f]{6}$/i;
/** Lowercase letters, digits and inner hyphens: it is used as a subdomain. */
const SLUG = /^[a-z0-9](?:[a-z0-9-]{1,38}[a-z0-9])$/;
/** Subdomains the platform uses or may use. */
const RESERVED_SLUGS = new Set(['www', 'api', 'admin', 'app', 'campus', 'skills', 'portal', 'mail', 'static', 'cdn', 'login']);

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

/** Image fields of the form: multipart file name → workspace attribute and its label for errors. */
const IMAGES = [
  { field: 'logo', attribute: 'logo', label: 'El logo extendido', remove: 'quitarLogo' },
  { field: 'logoCompacto', attribute: 'logoCompacto', label: 'El logo compacto', remove: 'quitarLogoCompacto' },
  { field: 'banner', attribute: 'banner', label: 'El banner', remove: 'quitarBanner' },
] as const;

export class BrandingError extends Error {
  constructor(public status: 400 | 409, message: string) {
    super(message);
  }
}

function toMedia(media: any) {
  const item = Array.isArray(media) ? media[0] : media;
  return item ? { url: item.url, mime: item.mime, name: item.name } : null;
}

function toBranding(ws: any) {
  return {
    nombre: ws.nombre ?? '',
    slug: ws.slug ?? '',
    colorAcento: ws.colorAcento ?? null,
    colorPrincipal: ws.colorPrincipal ?? null,
    logoAlto: ws.logoAlto ?? null,
    logoCompactoAlto: ws.logoCompactoAlto ?? null,
    logo: toMedia(ws.logo),
    logoCompacto: toMedia(ws.logoCompacto),
    banner: toMedia(ws.banner),
  };
}

/** koa-body gives an array when several files share a field name; keep the first. */
function single(file: any) {
  return Array.isArray(file) ? file[0] : file;
}

/** `null`/"" clears the color (back to the platform default). */
function readColor(value: unknown, label: string): string | null {
  if (value === null || value === undefined || value === '') return null;
  if (typeof value !== 'string' || !HEX_COLOR.test(value)) {
    throw new BrandingError(400, `${label} debe ser un color hexadecimal como #0191FF.`);
  }
  return value.toUpperCase();
}

/**
 * Display height of a logo in px; `null` keeps the default. Only the height is stored: the
 * width follows the image's own proportion, so a logo can never be stretched.
 */
function readHeight(value: unknown, label: string, min: number, max: number): number | null {
  if (value === null || value === undefined || value === '') return null;
  if (typeof value !== 'number' || !Number.isInteger(value) || value < min || value > max) {
    throw new BrandingError(400, `${label} debe ser un número entero entre ${min} y ${max} px.`);
  }
  return value;
}

export async function getBranding(strapi: any, workspaceDocId: string) {
  // The draft holds the latest saved values; it is always published right after saving.
  const ws = await strapi.documents(WORKSPACE_UID).findOne({ documentId: workspaceDocId, status: 'draft', populate: POPULATE });
  return ws ? toBranding(ws) : null;
}

/**
 * Validates the multipart body (`data` JSON plus the optional image files `logo`,
 * `logoCompacto` and `banner`), uploads the images only after every check passed, and
 * saves and publishes the workspace.
 *
 * Saving goes through the Document Service (update + publish), like every other content in
 * the campus admin. Publishing rebuilds the published version from the draft, and Strapi
 * moves the relations owned by other types (the workspace's users) to the new version.
 */
export async function saveBranding(strapi: any, workspaceDocId: string, ctx: any) {
  let input: any;
  try {
    const raw = ctx.request.body?.data;
    input = typeof raw === 'string' ? JSON.parse(raw) : raw;
  } catch {
    throw new BrandingError(400, 'El campo "data" no es un JSON válido.');
  }
  if (!input || typeof input !== 'object') throw new BrandingError(400, 'Falta el campo "data".');

  const nombre = typeof input.nombre === 'string' ? input.nombre.trim() : '';
  if (!nombre || nombre.length > 80) throw new BrandingError(400, 'El nombre es obligatorio (máximo 80 caracteres).');

  const slug = typeof input.slug === 'string' ? input.slug.trim().toLowerCase() : '';
  if (!SLUG.test(slug)) {
    throw new BrandingError(400, 'El slug debe tener entre 3 y 40 caracteres: letras minúsculas, números y guiones (no al principio ni al final).');
  }
  if (RESERVED_SLUGS.has(slug)) throw new BrandingError(400, `"${slug}" está reservado por la plataforma. Elige otro slug.`);
  const taken = await strapi.db.query(WORKSPACE_UID).findOne({
    where: { slug, documentId: { $ne: workspaceDocId } },
    select: ['id'],
  });
  if (taken) throw new BrandingError(409, 'Ese slug ya lo usa otro workspace.');

  const data: Record<string, unknown> = {
    nombre,
    slug,
    colorAcento: readColor(input.colorAcento, 'El color de acento'),
    colorPrincipal: readColor(input.colorPrincipal, 'El color principal'),
    // Same limits as the schema; they keep the logo inside the sidebar.
    logoAlto: readHeight(input.logoAlto, 'El alto del logo extendido', 16, 64),
    logoCompactoAlto: readHeight(input.logoCompactoAlto, 'El alto del logo compacto', 24, 56),
  };

  const files = ctx.request.files || {};
  const uploads: { attribute: string; file: any }[] = [];
  for (const image of IMAGES) {
    const file = single(files[image.field]);
    if (file) {
      if (!file.mimetype?.startsWith('image/')) throw new BrandingError(400, `${image.label} debe ser una imagen.`);
      if (file.size > MAX_IMAGE_BYTES) throw new BrandingError(400, `${image.label} no puede pesar más de 5 MB.`);
      uploads.push({ attribute: image.attribute, file });
    } else if (input[image.remove] === true) {
      data[image.attribute] = null;
    }
  }

  const uploadService = strapi.plugin('upload').service('upload');
  for (const { attribute, file } of uploads) {
    const [uploaded] = await uploadService.upload({ data: {}, files: file });
    data[attribute] = uploaded.id;
  }

  const saved = await strapi.documents(WORKSPACE_UID).update({
    documentId: workspaceDocId,
    data,
    status: 'published',
    populate: POPULATE,
  });
  return toBranding(saved);
}
