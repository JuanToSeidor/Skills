import crypto from 'crypto';
import { ROLE_TYPES } from '../../../security/roles';
import { loadWorkspaceAdmin } from '../../../security/workspace-admin';
import { ensureUserWorkspaceLinks } from '../../../security/workspace-links';
import { BrandingError, getBranding, saveBranding } from '../../../workspace-admin/branding';
import { buildWorkspaceSummary } from '../../../workspace-admin/summary';

const USER_UID = 'plugin::users-permissions.user';
const ROLE_UID = 'plugin::users-permissions.role';
const CURSO_UID = 'api::curso.curso';
const WORKSPACE_UID = 'api::workspace.workspace';

/** Role given to the users a workspace admin creates. Admins are only created from Strapi. */
const STUDENT_ROLE = 'authenticated';

const MAX_NAME = 100;
const MAX_EMAIL = 254;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** No look-alike characters (0/O, 1/l/I), so the password can be read out or typed by hand. */
const PASSWORD_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
const PASSWORD_LENGTH = 12;

function temporaryPassword() {
  const bytes = crypto.randomBytes(PASSWORD_LENGTH);
  return Array.from(bytes, (b) => PASSWORD_ALPHABET[b % PASSWORD_ALPHABET.length]).join('');
}

type Input = { nombre: string; apellido: string; email: string };

/** Validates the create/edit body. Returns the error message, or the normalized input. */
function parseInput(body: unknown): string | Input {
  const { nombre, apellido, email } = (body ?? {}) as Record<string, unknown>;
  if (typeof nombre !== 'string' || !nombre.trim() || nombre.length > MAX_NAME) return 'El nombre es obligatorio.';
  if (typeof apellido !== 'string' || !apellido.trim() || apellido.length > MAX_NAME) return 'El apellido es obligatorio.';
  if (typeof email !== 'string' || email.length > MAX_EMAIL || !EMAIL_RE.test(email.trim())) return 'El email no es válido.';
  return { nombre: nombre.trim(), apellido: apellido.trim(), email: email.trim().toLowerCase() };
}

/**
 * Emails (and usernames, which are the email) are unique across every workspace,
 * because users sign in with them.
 */
async function emailTaken(email: string, exceptUserId?: number) {
  const where: Record<string, unknown> = { $or: [{ email: { $eqi: email } }, { username: { $eqi: email } }] };
  const found = await strapi.db.query(USER_UID).findOne({
    where: exceptUserId ? { $and: [where, { id: { $ne: exceptUserId } }] } : where,
    select: ['id'],
  });
  return !!found;
}

function toWorkspaceUser(u: any) {
  return {
    id: u.id,
    nombre: u.nombre ?? '',
    apellido: u.apellido ?? '',
    email: u.email ?? '',
    esAdmin: u.role?.type === ROLE_TYPES.workspaceAdmin,
    /** Still has the temporary password: has not signed in and changed it yet. */
    pendiente: !!u.mustChangePassword,
    bloqueado: !!u.blocked,
    cursos: Array.isArray(u.cursos) ? u.cursos.length : 0,
    certificados: Array.isArray(u.certificados) ? u.certificados.length : 0,
    createdAt: u.createdAt,
  };
}

const USER_FIELDS = ['id', 'nombre', 'apellido', 'email', 'mustChangePassword', 'blocked', 'createdAt'];
const USER_POPULATE = {
  role: { select: ['type'] },
  cursos: { select: ['id'] },
  certificados: { select: ['id'] },
};

async function findWorkspaceUser(id: number) {
  return strapi.db.query(USER_UID).findOne({ where: { id }, select: USER_FIELDS, populate: USER_POPULATE });
}

/** Draft and published rows of a document, keyed by status. */
async function rowsByStatus(uid: string, documentId: string) {
  const rows = await strapi.db.query(uid as any).findMany({ where: { documentId }, select: ['id', 'publishedAt'] });
  return {
    draft: rows.find((r: any) => !r.publishedAt) ?? null,
    published: rows.find((r: any) => !!r.publishedAt) ?? null,
  };
}

/**
 * Links (or unlinks) a course to a workspace the way the Document Service does: the draft
 * workspace with the draft course, the published workspace with the published course.
 *
 * When either one is published again, Strapi rebuilds the published version from the draft's
 * relations, so both pairs are needed for the change to survive. It is done on the rows
 * directly because publishing the workspace would rebuild it and could drop the users that are
 * linked only to its published version.
 */
async function setCourseLink(workspaceDocId: string, cursoDocId: string, enabled: boolean) {
  const [ws, curso] = await Promise.all([rowsByStatus(WORKSPACE_UID, workspaceDocId), rowsByStatus(CURSO_UID, cursoDocId)]);
  for (const status of ['draft', 'published'] as const) {
    const wsRow = ws[status];
    const cursoRow = curso[status];
    if (!wsRow || !cursoRow) continue;
    await strapi.db.query(WORKSPACE_UID).update({
      where: { id: wsRow.id },
      data: { cursos: enabled ? { connect: [{ id: cursoRow.id }] } : { disconnect: [{ id: cursoRow.id }] } },
    });
  }
}

/** Published courses enabled for the workspace (what its students see). */
async function enabledCourseDocIds(workspaceDocId: string) {
  const rows = await strapi.db.query(CURSO_UID).findMany({
    where: { publishedAt: { $notNull: true }, workspaces: { documentId: workspaceDocId } },
    select: ['documentId'],
  });
  return new Set<string>(rows.map((r: any) => r.documentId));
}

function toThumb(media: any) {
  const thumb = Array.isArray(media) ? media[0] : media;
  if (!thumb) return null;
  return {
    url: thumb.formats?.small?.url ?? thumb.formats?.medium?.url ?? thumb.url,
    alt: thumb.alternativeText ?? '',
  };
}

export default {
  /** Learning summary of the admin's workspace: totals, per course and per student (dashboard). */
  async summary(ctx: any) {
    const admin = await loadWorkspaceAdmin(ctx);
    if (!admin) return;
    ctx.body = { data: await buildWorkspaceSummary(strapi, admin.workspace.documentId) };
  },

  /** Every user of the admin's workspace, admins included. */
  async listUsers(ctx: any) {
    const admin = await loadWorkspaceAdmin(ctx);
    if (!admin) return;

    const users = await strapi.db.query(USER_UID).findMany({
      // By documentId: a user can be linked to the draft or the published row of the workspace.
      where: { workspace: { documentId: admin.workspace.documentId } },
      select: USER_FIELDS,
      populate: USER_POPULATE,
      orderBy: [{ nombre: 'asc' }, { apellido: 'asc' }, { id: 'asc' }],
    });

    ctx.body = { data: users.map(toWorkspaceUser) };
  },

  /**
   * Creates a student in the admin's workspace with a temporary password, returned only in
   * this response. The student must change it the first time they sign in.
   */
  async createUser(ctx: any) {
    const admin = await loadWorkspaceAdmin(ctx);
    if (!admin) return;

    const input = parseInput(ctx.request.body);
    if (typeof input === 'string') return ctx.badRequest(input);
    if (await emailTaken(input.email)) return ctx.conflict('Ya existe un usuario con ese email.');

    const role = await strapi.db.query(ROLE_UID).findOne({ where: { type: STUDENT_ROLE }, select: ['id'] });
    if (!role) return ctx.internalServerError('No existe el rol de alumno.');

    const password = temporaryPassword();
    const created = await strapi.plugin('users-permissions').service('user').add({
      username: input.email,
      email: input.email,
      nombre: input.nombre,
      apellido: input.apellido,
      password,
      provider: 'local',
      confirmed: true,
      blocked: false,
      mustChangePassword: true,
      role: role.id,
    });

    try {
      await strapi.db.query(USER_UID).update({ where: { id: created.id }, data: { workspace: admin.workspace.id } });
      // Also the other version (draft/published) of the workspace, so publishing it keeps the user.
      await ensureUserWorkspaceLinks(strapi, [created.id]);
    } catch (error) {
      // A user without a workspace would see the courses of no one; do not leave it behind.
      await strapi.db.query(USER_UID).delete({ where: { id: created.id } });
      throw error;
    }

    strapi.log.info(`[workspace-admin] User ${admin.id} created user ${created.id} in workspace "${admin.workspace.slug}".`);

    ctx.status = 201;
    ctx.body = { data: { user: toWorkspaceUser(await findWorkspaceUser(created.id)), temporaryPassword: password } };
  },

  /** Edits the name and email of a student of the admin's workspace. Admins are edited from Strapi. */
  async updateUser(ctx: any) {
    const admin = await loadWorkspaceAdmin(ctx);
    if (!admin) return;

    const id = Number(ctx.params.id);
    if (!Number.isInteger(id) || id <= 0) return ctx.badRequest('Usuario inválido.');

    const target = await strapi.db.query(USER_UID).findOne({
      where: { id },
      select: ['id', 'email', 'username'],
      populate: { role: { select: ['type'] }, workspace: { select: ['documentId'] } },
    });
    // Same answer for "does not exist" and "is in another workspace".
    if (!target || target.workspace?.documentId !== admin.workspace.documentId) return ctx.notFound('Usuario no encontrado.');
    if (target.role?.type !== STUDENT_ROLE) {
      return ctx.forbidden('Los administradores solo se pueden editar desde el panel de Strapi.');
    }

    const input = parseInput(ctx.request.body);
    if (typeof input === 'string') return ctx.badRequest(input);

    const data: Record<string, unknown> = { nombre: input.nombre, apellido: input.apellido };
    if (input.email !== String(target.email).toLowerCase()) {
      if (await emailTaken(input.email, id)) return ctx.conflict('Ya existe un usuario con ese email.');
      data.email = input.email;
      // Users created here sign in with the email, which is also their username.
      if (String(target.username).toLowerCase() === String(target.email).toLowerCase()) data.username = input.email;
    }

    await strapi.db.query(USER_UID).update({ where: { id }, data });

    ctx.body = { data: toWorkspaceUser(await findWorkspaceUser(id)) };
  },

  /**
   * Every published course of the platform, with whether it is enabled for the admin's workspace
   * and how many of its users have started it. Drafts are left out: students could not open them.
   */
  async listCourses(ctx: any) {
    const admin = await loadWorkspaceAdmin(ctx);
    if (!admin) return;
    const wsDocId = admin.workspace.documentId;

    const [cursos, enabled, users] = await Promise.all([
      strapi.documents(CURSO_UID).findMany({
        status: 'published',
        fields: ['Titulo', 'DescripcionCorta', 'Nivel'],
        populate: {
          Miniatura: { fields: ['url', 'formats', 'alternativeText'] },
          marca: { fields: ['Nombre'] },
        },
        sort: 'Titulo:asc',
        limit: -1,
      } as any),
      enabledCourseDocIds(wsDocId),
      strapi.db.query(USER_UID).findMany({
        where: { workspace: { documentId: wsDocId } },
        select: ['id'],
        populate: { cursos: { select: ['documentId'] } },
      }),
    ]);

    // A user can be linked to the draft and the published row of a course: count people, not links.
    const startedBy = new Map<string, Set<number>>();
    for (const u of users as any[]) {
      for (const c of u.cursos ?? []) {
        if (!startedBy.has(c.documentId)) startedBy.set(c.documentId, new Set());
        startedBy.get(c.documentId)!.add(u.id);
      }
    }

    ctx.body = {
      data: (cursos as any[]).map((c) => ({
        documentId: c.documentId,
        titulo: c.Titulo ?? '',
        descripcionCorta: c.DescripcionCorta ?? '',
        nivel: c.Nivel ?? null,
        marca: c.marca?.Nombre ?? null,
        miniatura: toThumb(c.Miniatura),
        habilitado: enabled.has(c.documentId),
        alumnos: startedBy.get(c.documentId)?.size ?? 0,
      })),
    };
  },

  /** Enables (`{ habilitado: true }`) or disables a published course for the admin's workspace. */
  async setCourseEnabled(ctx: any) {
    const admin = await loadWorkspaceAdmin(ctx);
    if (!admin) return;

    const documentId = String(ctx.params.documentId ?? '');
    const { habilitado } = (ctx.request.body ?? {}) as Record<string, unknown>;
    if (typeof habilitado !== 'boolean') return ctx.badRequest('Falta indicar si el curso queda habilitado.');

    const curso = await strapi.db.query(CURSO_UID).findOne({
      where: { documentId, publishedAt: { $notNull: true } },
      select: ['id'],
    });
    // Only published courses are offered; a draft-only course cannot be enabled.
    if (!curso) return ctx.notFound('El curso no existe o no está publicado.');

    await setCourseLink(admin.workspace.documentId, documentId, habilitado);
    strapi.log.info(
      `[workspace-admin] User ${admin.id} ${habilitado ? 'enabled' : 'disabled'} course ${documentId} in workspace "${admin.workspace.slug}".`
    );

    const enabled = await enabledCourseDocIds(admin.workspace.documentId);
    ctx.body = { data: { documentId, habilitado: enabled.has(documentId) } };
  },

  /** Name, slug, colors and logos of the admin's workspace. */
  async getBranding(ctx: any) {
    const admin = await loadWorkspaceAdmin(ctx);
    if (!admin) return;
    const branding = await getBranding(strapi, admin.workspace.documentId);
    if (!branding) return ctx.notFound('Workspace no encontrado.');
    ctx.body = { data: branding };
  },

  /** Saves and publishes the branding of the admin's workspace (multipart: `data` + image files). */
  async updateBranding(ctx: any) {
    const admin = await loadWorkspaceAdmin(ctx);
    if (!admin) return;
    try {
      const branding = await saveBranding(strapi, admin.workspace.documentId, ctx);
      strapi.log.info(`[workspace-admin] User ${admin.id} updated the branding of workspace "${branding.slug}".`);
      ctx.body = { data: branding };
    } catch (error) {
      if (error instanceof BrandingError) {
        ctx.status = error.status;
        ctx.body = { data: null, error: { status: error.status, message: error.message } };
        return;
      }
      throw error;
    }
  },
};
