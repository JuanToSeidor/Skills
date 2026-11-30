/**
 * marca controller
 *
 * Besides the core actions, the campus course admin can list, create and edit
 * brands (admin* actions). Brands are published on save, so they show up right
 * away in the course editor's brand selector.
 */

import { factories } from '@strapi/strapi';
import { ROLE_TYPES } from '../../../security/roles';

const UID = 'api::marca.marca';
const MEDIA = { fields: ['url', 'mime', 'name'] };

/** Caral icon/brand names are plain identifiers, e.g. "Crestone" or "CloudCosting". */
const ICON_PATTERN = /^[A-Za-z0-9]{1,60}$/;

/** The route permission already limits this to course_admin; this is a second check. */
async function isCourseAdmin(strapi: any, user: any): Promise<boolean> {
  const full = await strapi.db.query('plugin::users-permissions.user').findOne({
    where: { id: user.id },
    populate: ['role'],
  });
  return !!full && !full.blocked && full.role?.type === ROLE_TYPES.courseAdmin;
}

function toMedia(media: any) {
  const item = Array.isArray(media) ? media[0] : media;
  return item ? { url: item.url, mime: item.mime, name: item.name } : null;
}

function toAdminMarca(marca: any) {
  return {
    id: marca.id,
    documentId: marca.documentId,
    nombre: marca.Nombre ?? '',
    icon: marca.Icon ?? '',
    page: marca.Page ?? '',
    logoLight: toMedia(marca.LogoLight),
    logoDark: toMedia(marca.LogoDark),
    updatedAt: marca.updatedAt,
  };
}

/** koa-body gives an array when several files share a field name; keep the first. */
function single(file: any) {
  return Array.isArray(file) ? file[0] : file;
}

function isHttpUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

type MarcaForm = { error: string } | { data: Record<string, unknown> };

/**
 * Validate the multipart body shared by create and update: `data` (JSON) plus the
 * optional image files `logoLight` and `logoDark`. Files are uploaded only after every
 * check passed. `quitarLogoLight` / `quitarLogoDark` remove the saved logo.
 */
async function readMarcaForm(strapi: any, ctx: any): Promise<MarcaForm> {
  let input: any;
  try {
    const raw = ctx.request.body?.data;
    input = typeof raw === 'string' ? JSON.parse(raw) : raw;
  } catch {
    return { error: 'El campo "data" no es un JSON válido.' };
  }
  if (!input || typeof input !== 'object') return { error: 'Falta el campo "data".' };

  const nombre = typeof input.nombre === 'string' ? input.nombre.trim() : '';
  if (!nombre || nombre.length > 80) return { error: 'El nombre es obligatorio (máximo 80 caracteres).' };

  const icon = typeof input.icon === 'string' ? input.icon.trim() : '';
  if (icon && !ICON_PATTERN.test(icon)) return { error: 'El icono debe ser un nombre de icono de Caral, sin espacios (por ejemplo "Crestone").' };

  const page = typeof input.page === 'string' ? input.page.trim() : '';
  if (page && !isHttpUrl(page)) return { error: 'La página debe ser una URL que empiece por http:// o https://.' };

  const files = ctx.request.files || {};
  const logoLight = single(files.logoLight);
  const logoDark = single(files.logoDark);
  if (logoLight && !logoLight.mimetype?.startsWith('image/')) return { error: 'El logo para fondo claro debe ser una imagen.' };
  if (logoDark && !logoDark.mimetype?.startsWith('image/')) return { error: 'El logo para fondo oscuro debe ser una imagen.' };

  const data: Record<string, unknown> = { Nombre: nombre, Icon: icon || null, Page: page || null };

  const uploadService = strapi.plugin('upload').service('upload');
  const uploadOne = async (file: any) => {
    const [uploaded] = await uploadService.upload({ data: {}, files: file });
    return uploaded.id;
  };
  if (logoLight) data.LogoLight = await uploadOne(logoLight);
  else if (input.quitarLogoLight === true) data.LogoLight = null;
  if (logoDark) data.LogoDark = await uploadOne(logoDark);
  else if (input.quitarLogoDark === true) data.LogoDark = null;

  return { data };
}

export default factories.createCoreController(UID, ({ strapi }) => ({
  /** Every brand (latest version) for the campus brand admin. */
  async adminList(ctx) {
    const user = ctx.state.user;
    if (!user) return ctx.unauthorized();
    if (!(await isCourseAdmin(strapi, user))) return ctx.forbidden();

    const marcas = await strapi.documents(UID).findMany({
      status: 'draft',
      populate: { LogoLight: MEDIA, LogoDark: MEDIA },
      sort: 'Nombre:asc',
      limit: -1,
    } as any);

    ctx.body = { data: marcas.map(toAdminMarca) };
  },

  async adminCreate(ctx) {
    const user = ctx.state.user;
    if (!user) return ctx.unauthorized();
    if (!(await isCourseAdmin(strapi, user))) return ctx.forbidden();

    const form = await readMarcaForm(strapi, ctx);
    if ('error' in form) return ctx.badRequest(form.error);

    const created = await strapi.documents(UID).create({
      data: form.data as any,
      status: 'published',
      populate: { LogoLight: MEDIA, LogoDark: MEDIA },
    } as any);

    ctx.status = 201;
    ctx.body = { data: toAdminMarca(created) };
  },

  async adminUpdate(ctx) {
    const user = ctx.state.user;
    if (!user) return ctx.unauthorized();
    if (!(await isCourseAdmin(strapi, user))) return ctx.forbidden();

    const { documentId } = ctx.params;
    const existing = await strapi.documents(UID).findOne({ documentId, status: 'draft', fields: ['id'] } as any);
    if (!existing) return ctx.notFound('Marca no encontrada.');

    const form = await readMarcaForm(strapi, ctx);
    if ('error' in form) return ctx.badRequest(form.error);

    const updated = await strapi.documents(UID).update({
      documentId,
      data: form.data as any,
      status: 'published',
      populate: { LogoLight: MEDIA, LogoDark: MEDIA },
    } as any);

    ctx.body = { data: toAdminMarca(updated) };
  },
}));
