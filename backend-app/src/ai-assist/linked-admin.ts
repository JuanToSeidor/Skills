import crypto from 'crypto';
import type { Core } from '@strapi/strapi';
import { ROLE_TYPES } from '../security/roles';

/**
 * "AI assist": lets a campus course admin connect an AI client to Strapi's built-in
 * MCP server (`/mcp`).
 *
 * That server only accepts admin tokens, which belong to a Strapi admin-panel account.
 * Campus course admins are users-permissions users, so each one is linked (by email)
 * to an admin account that has only the AI_ASSIST_ROLE role, and their tokens are
 * created for that account. The role only reaches course content, which is what
 * course_admin can already edit from the campus.
 */

export const AI_ASSIST_ROLE = {
  code: 'skills-ai-assist',
  name: 'Skills AI assist',
  description: 'Cuentas creadas por el campus para los tokens MCP de los administradores de cursos. Solo cursos y lecciones.',
};

/** Content types the AI client can fully manage (list, read, create, edit, delete, publish). */
const MANAGED_SUBJECTS = ['api::curso.curso', 'api::leccion.leccion'];
/** Content types it can only read, so it can resolve their relations. */
const READ_ONLY_SUBJECTS = ['api::marca.marca'];
/** Fields hidden from the campus course admin too: enrolled users, issued certificates, workspaces. */
const HIDDEN_FIELDS: Record<string, string[]> = {
  'api::curso.curso': ['users', 'certificados', 'workspaces'],
};

const READ_ACTION = 'plugin::content-manager.explorer.read';

/** Media library access, needed for course thumbnails, videos and lesson files. */
const UPLOAD_PERMISSIONS = [
  { action: 'plugin::upload.read' },
  { action: 'plugin::upload.assets.create' },
  { action: 'plugin::upload.assets.update' },
  { action: 'plugin::upload.assets.download' },
  { action: 'plugin::upload.assets.copy-link' },
];

/** Allowed token lifespans in days (the values Strapi accepts). `null` means no expiry. */
export const TOKEN_LIFESPAN_DAYS = [7, 30, 90] as const;

const DAY_IN_MS = 24 * 60 * 60 * 1000;

/** Token names are unique across Strapi, so each one carries its owner's id. */
const tokenNamePrefix = (adminUserId: number | string) => `[ai-assist:${adminUserId}] `;

export function displayTokenName(name: string) {
  return name.replace(/^\[ai-assist:[^\]]+\] /, '');
}

export class AiAssistError extends Error {
  constructor(public status: 400 | 403 | 404 | 409, message: string) {
    super(message);
  }
}

function buildRolePermissions(strapi: Core.Strapi) {
  const permissionService = strapi.service('admin::permission') as any;
  const contentTypeService = strapi.service('admin::content-type') as any;

  const actions = permissionService.actionProvider.values().filter((a: any) => a.section === 'contentTypes');
  const allowed = [...MANAGED_SUBJECTS, ...READ_ONLY_SUBJECTS];
  const restrictedSubjects = Object.keys(strapi.contentTypes).filter((uid) => !allowed.includes(uid));

  const permissions = contentTypeService
    .getPermissionsWithNestedFields(actions, { restrictedSubjects })
    .filter((p: any) => MANAGED_SUBJECTS.includes(p.subject) || p.action === READ_ACTION)
    .map((p: any) => {
      const hidden = HIDDEN_FIELDS[p.subject];
      if (!hidden || !Array.isArray(p.properties?.fields)) return p;
      const fields = p.properties.fields.filter((f: string) => !hidden.some((h) => f === h || f.startsWith(`${h}.`)));
      return { ...p, properties: { ...p.properties, fields } };
    });

  return [...permissions, ...UPLOAD_PERMISSIONS];
}

/** Create the AI assist admin role and keep its permissions in sync with the code. Runs on boot. */
export async function ensureAiAssistRole(strapi: Core.Strapi) {
  const roleService = strapi.service('admin::role') as any;

  let role = await strapi.db.query('admin::role').findOne({ where: { code: AI_ASSIST_ROLE.code } });
  if (!role) {
    role = await roleService.create(AI_ASSIST_ROLE);
    strapi.log.info(`[ai-assist] Created admin role "${AI_ASSIST_ROLE.name}".`);
  }

  // Plugins (e.g. i18n) add the properties their actions need, as for Strapi's default roles.
  const built = buildRolePermissions(strapi);
  const permissions = await roleService.hooks.willCreateDefaultRolePermissions.call(built).catch(() => built);
  await roleService.assignPermissions(role.id, Array.isArray(permissions) ? permissions : built);
  return role;
}

async function getRole(strapi: Core.Strapi) {
  const role = await strapi.db.query('admin::role').findOne({ where: { code: AI_ASSIST_ROLE.code } });
  if (!role) throw new Error('[ai-assist] Admin role missing, it is created on boot.');
  return role;
}

/** Admin account only used for AI assist: its only role is AI_ASSIST_ROLE. */
function isAiAssistOnly(adminUser: any) {
  const roles = adminUser?.roles ?? [];
  return roles.length === 1 && roles[0].code === AI_ASSIST_ROLE.code;
}

async function findAdminByEmail(strapi: Core.Strapi, email: string) {
  return strapi.db.query('admin::user').findOne({
    where: { email: email.toLowerCase() },
    populate: ['roles'],
  });
}

/**
 * The admin account linked to a campus course admin, created on first use.
 * Refuses to reuse an admin account that has other roles (for example a Super Admin
 * with the same email): its tokens would get far more than course content.
 */
export async function getOrCreateLinkedAdmin(strapi: Core.Strapi, platformUser: any) {
  const email = String(platformUser.email || '').toLowerCase();
  if (!email) throw new AiAssistError(400, 'Tu usuario no tiene email.');

  const existing = await findAdminByEmail(strapi, email);
  if (existing) {
    if (!isAiAssistOnly(existing)) {
      throw new AiAssistError(
        409,
        'Tu email ya tiene una cuenta en el panel de Strapi con otros permisos. Crea el token desde el panel (/admin) o pide a un administrador que lo revise.'
      );
    }
    if (existing.isActive !== true || existing.blocked === true) {
      return strapi.db.query('admin::user').update({
        where: { id: existing.id },
        data: { isActive: true, blocked: false },
        populate: ['roles'],
      });
    }
    return existing;
  }

  const role = await getRole(strapi);
  const created = await (strapi.service('admin::user') as any).create({
    firstname: platformUser.nombre || platformUser.username || email,
    lastname: platformUser.apellido || '',
    email,
    // Nobody knows this password: the account is only used through its tokens.
    password: `${crypto.randomBytes(32).toString('hex')}Aa1`,
    registrationToken: null,
    isActive: true,
    roles: [role.id],
  });
  strapi.log.info(`[ai-assist] Created linked admin account for campus user ${platformUser.id}.`);
  return strapi.db.query('admin::user').findOne({ where: { id: created.id }, populate: ['roles'] });
}

const tokenService = (strapi: Core.Strapi) => strapi.service('admin::api-token-admin') as any;

function toTokenDto(token: any) {
  return {
    id: token.id,
    name: displayTokenName(token.name),
    description: token.description || '',
    lifespanDays: token.lifespan ? Math.round(Number(token.lifespan) / DAY_IN_MS) : null,
    expiresAt: token.expiresAt ?? null,
    lastUsedAt: token.lastUsedAt ?? null,
    createdAt: token.createdAt,
  };
}

async function ownedTokens(strapi: Core.Strapi, adminUserId: number) {
  return strapi.db.query('admin::api-token').findMany({
    where: { kind: 'admin', adminUserOwner: { id: adminUserId } },
    orderBy: { createdAt: 'desc' },
  });
}

export async function listTokens(strapi: Core.Strapi, platformUser: any) {
  const admin = await getOrCreateLinkedAdmin(strapi, platformUser);
  const tokens = await ownedTokens(strapi, admin.id);
  return tokens.map(toTokenDto);
}

export async function createToken(
  strapi: Core.Strapi,
  platformUser: any,
  input: { name?: unknown; description?: unknown; lifespanDays?: unknown }
) {
  const name = typeof input.name === 'string' ? input.name.trim() : '';
  if (!name || name.length > 80) throw new AiAssistError(400, 'El nombre es obligatorio (máximo 80 caracteres).');

  const description = typeof input.description === 'string' ? input.description.trim().slice(0, 200) : '';

  let lifespan: number | null = null;
  if (input.lifespanDays !== null && input.lifespanDays !== undefined) {
    const days = Number(input.lifespanDays);
    if (!(TOKEN_LIFESPAN_DAYS as readonly number[]).includes(days)) {
      throw new AiAssistError(400, 'Duración no válida: usa 7, 30 o 90 días, o sin vencimiento.');
    }
    lifespan = days * DAY_IN_MS;
  }

  const admin = await getOrCreateLinkedAdmin(strapi, platformUser);
  const fullName = `${tokenNamePrefix(admin.id)}${name}`;
  if (await tokenService(strapi).exists({ name: fullName })) {
    throw new AiAssistError(409, 'Ya tienes un token con ese nombre.');
  }

  // The token gets every permission of the role; Strapi caps them to the owner's permissions.
  const role = await getRole(strapi);
  const rolePermissions = await strapi.db.query('admin::permission').findMany({ where: { role: { id: role.id } } });
  const adminPermissions = rolePermissions.map((p: any) => ({
    action: p.action,
    subject: p.subject ?? null,
    properties: p.properties ?? {},
    conditions: p.conditions ?? [],
  }));

  const token = await tokenService(strapi).create(
    {
      kind: 'admin',
      name: fullName,
      description,
      lifespan,
      adminPermissions,
      adminUserOwner: admin.id,
    },
    admin
  );

  // The access key is only returned here: Strapi stores it hashed.
  return { ...toTokenDto(token), accessKey: token.accessKey as string };
}

export async function revokeToken(strapi: Core.Strapi, platformUser: any, tokenId: number) {
  const admin = await getOrCreateLinkedAdmin(strapi, platformUser);
  const token = await strapi.db.query('admin::api-token').findOne({
    where: { id: tokenId, kind: 'admin', adminUserOwner: { id: admin.id } },
  });
  if (!token) throw new AiAssistError(404, 'Token no encontrado.');
  await tokenService(strapi).revoke(token.id);
}

/**
 * Deactivate the linked admin accounts whose campus user is no longer an active
 * course admin (role changed, blocked or deleted), so their tokens stop working.
 * Accounts are re-activated when the user opens AI assist again as a course admin.
 */
export async function syncLinkedAdmins(strapi: Core.Strapi) {
  const role = await strapi.db.query('admin::role').findOne({ where: { code: AI_ASSIST_ROLE.code } });
  if (!role) return;

  const admins = await strapi.db.query('admin::user').findMany({
    where: { roles: { id: role.id }, isActive: true },
    populate: ['roles'],
  });

  for (const admin of admins) {
    if (!isAiAssistOnly(admin)) continue;
    const platformUser = await strapi.db.query('plugin::users-permissions.user').findOne({
      where: { email: { $eqi: admin.email } },
      populate: ['role'],
    });
    const stillAllowed = !!platformUser && !platformUser.blocked && platformUser.role?.type === ROLE_TYPES.courseAdmin;
    if (stillAllowed) continue;

    await strapi.db.query('admin::user').update({ where: { id: admin.id }, data: { isActive: false } });
    strapi.log.warn(`[ai-assist] Deactivated linked admin ${admin.id}: its campus user is no longer an active course admin.`);
  }
}

/** Re-check linked admin accounts whenever campus users change. */
export function watchCampusUsers(strapi: Core.Strapi) {
  const resync = () => {
    syncLinkedAdmins(strapi).catch((error) => strapi.log.error(`[ai-assist] Sync failed: ${error.message}`));
  };
  strapi.db.lifecycles.subscribe({
    models: ['plugin::users-permissions.user'],
    afterUpdate: resync,
    afterUpdateMany: resync,
    afterDelete: resync,
    afterDeleteMany: resync,
  });
}
