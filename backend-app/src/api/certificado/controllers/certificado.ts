import { factories } from '@strapi/strapi';
import { andFilters } from '../../../security/scope';
import { ROLE_TYPES } from '../../../security/roles';

const UID = 'api::certificado.certificado' as any;

/**
 * Minimal public profile of the certificate owner. Added manually because the
 * `user` relation is stripped by Strapi's sanitizer (users.find is not granted).
 */
async function getOwnerProfile(strapi: any, userId: number) {
  const owner = await strapi.db.query('plugin::users-permissions.user').findOne({
    where: { id: userId },
    select: ['id', 'documentId', 'username', 'nombre', 'apellido'],
    populate: { workspace: { select: ['nombre', 'slug'], populate: ['logo', 'banner'] } },
  });
  if (!owner) return null;
  const { workspace } = owner;
  return {
    ...owner,
    workspace: workspace
      ? { nombre: workspace.nombre, slug: workspace.slug, logo: workspace.logo ?? null, banner: workspace.banner ?? null }
      : null,
  };
}

/** Filter value for certificates whose user has no workspace. */
const NO_WORKSPACE = '__none__';

/** Sortable columns of the course admin's certificate list. */
const ADMIN_SORTS: Record<string, (dir: 'asc' | 'desc') => Record<string, unknown>> = {
  fecha: (dir) => ({ fecha: dir }),
  codigo: (dir) => ({ codigo: dir }),
  alumno: (dir) => ({ user: { nombre: dir } }),
  curso: (dir) => ({ curso: { Titulo: dir } }),
  workspace: (dir) => ({ user: { workspace: { nombre: dir } } }),
};

/**
 * Which certificates the admin can list: a course_admin sees every workspace (`workspace: null`),
 * a workspace_admin only the students of their own workspace. Answers 401/403 and returns null
 * for anyone else. The route permission already limits these endpoints; this is a second check.
 */
async function adminScope(strapi: any, ctx: any): Promise<{ workspace: string | null } | null> {
  const user = ctx.state.user;
  if (!user) {
    ctx.unauthorized();
    return null;
  }
  const full = await strapi.db.query('plugin::users-permissions.user').findOne({
    where: { id: user.id },
    select: ['id', 'blocked'],
    populate: { role: { select: ['type'] }, workspace: { select: ['documentId'] } },
  });
  if (!full || full.blocked) {
    ctx.forbidden();
    return null;
  }
  if (full.role?.type === ROLE_TYPES.courseAdmin) return { workspace: null };
  if (full.role?.type === ROLE_TYPES.workspaceAdmin && full.workspace?.documentId) {
    return { workspace: full.workspace.documentId };
  }
  ctx.forbidden();
  return null;
}

/** Restricts a where clause (DB query syntax) to the admin's scope. */
function scoped(where: Record<string, unknown>, scope: { workspace: string | null }) {
  if (!scope.workspace) return where;
  const own = { user: { workspace: { documentId: scope.workspace } } };
  return Object.keys(where).length > 0 ? { $and: [where, own] } : own;
}

const csv = (value: unknown) =>
  String(value ?? '')
    .split(',')
    .map((v) => v.trim())
    .filter(Boolean)
    .slice(0, 100);

/** Where clause (DB query syntax) for the course admin's certificate list filters. */
function adminWhere(query: Record<string, unknown>) {
  const and: Record<string, unknown>[] = [];

  const cursos = csv(query.cursos);
  if (cursos.length > 0) and.push({ curso: { documentId: { $in: cursos } } });

  const workspaces = csv(query.workspaces);
  if (workspaces.length > 0) {
    const ids = workspaces.filter((w) => w !== NO_WORKSPACE);
    const or: Record<string, unknown>[] = [];
    if (ids.length > 0) or.push({ user: { workspace: { documentId: { $in: ids } } } });
    if (workspaces.includes(NO_WORKSPACE)) or.push({ user: { workspace: { id: { $null: true } } } });
    and.push({ $or: or });
  }

  const q = String(query.q ?? '').trim().slice(0, 100);
  if (q) {
    and.push({
      $or: [
        { codigo: { $containsi: q } },
        { user: { nombre: { $containsi: q } } },
        { user: { apellido: { $containsi: q } } },
        { user: { email: { $containsi: q } } },
        { user: { username: { $containsi: q } } },
      ],
    });
  }

  return and.length > 0 ? { $and: and } : {};
}

function toAdminCertificado(c: any) {
  const nombre = [c.user?.nombre, c.user?.apellido].filter(Boolean).join(' ');
  return {
    id: c.id,
    documentId: c.documentId,
    codigo: c.codigo,
    fecha: c.fecha,
    curso: c.curso ? { documentId: c.curso.documentId, titulo: c.curso.Titulo ?? '' } : null,
    alumno: c.user
      ? {
          nombre: nombre || c.user.username || '',
          email: c.user.email ?? '',
          workspace: c.user.workspace?.nombre ?? null,
        }
      : null,
  };
}

export default factories.createCoreController(UID, ({ strapi }) => ({
  /**
   * Issued certificates for the campus admins, a page at a time
   * for infinite scroll. Filters, search and sort run here so every page is consistent.
   *
   * Query: start (default 0), limit (1-100, default 20), sort (`<field>:<asc|desc>`, fields in
   * ADMIN_SORTS, default fecha:desc), cursos and workspaces (comma-separated documentIds;
   * NO_WORKSPACE for users without one), q (student name, email or certificate code).
   */
  async adminList(ctx) {
    const scope = await adminScope(strapi, ctx);
    if (!scope) return;

    const query = ctx.query as Record<string, unknown>;
    const start = Math.max(0, Number.parseInt(String(query.start ?? '0'), 10) || 0);
    const limit = Math.min(100, Math.max(1, Number.parseInt(String(query.limit ?? '20'), 10) || 20));
    const [sortField, sortDir] = String(query.sort ?? 'fecha:desc').split(':');
    const sortBy = ADMIN_SORTS[sortField] ?? ADMIN_SORTS.fecha;
    const direction: 'asc' | 'desc' = sortDir === 'asc' ? 'asc' : 'desc';

    const where = scoped(adminWhere(query), scope);
    const [total, certificados] = await Promise.all([
      strapi.db.query(UID).count({ where }),
      strapi.db.query(UID).findMany({
        where,
        select: ['id', 'documentId', 'codigo', 'fecha'],
        populate: {
          user: {
            select: ['id', 'username', 'email', 'nombre', 'apellido'],
            populate: { workspace: { select: ['documentId', 'nombre'] } },
          },
          curso: { select: ['documentId', 'Titulo'] },
        },
        // Ties (same student, course...) newest first, then by id so pages never overlap.
        orderBy: [sortBy(direction), { fecha: 'desc' }, { id: 'desc' }],
        offset: start,
        limit,
      }),
    ]);

    ctx.body = {
      data: certificados.map(toAdminCertificado),
      meta: { start, limit, total, hasMore: start + certificados.length < total },
    };
  },

  /** Filter options for the admin certificate list: courses and workspaces with their counts, within the admin scope. */
  async adminFilters(ctx) {
    const scope = await adminScope(strapi, ctx);
    if (!scope) return;

    const all = await strapi.db.query(UID).findMany({
      where: scoped({}, scope),
      select: ['id'],
      populate: {
        user: { select: ['id'], populate: { workspace: { select: ['documentId', 'nombre'] } } },
        curso: { select: ['documentId', 'Titulo'] },
      },
    });

    const cursos = new Map<string, { value: string; label: string; count: number }>();
    const workspaces = new Map<string, { value: string; label: string; count: number }>();
    for (const c of all as any[]) {
      if (c.curso) {
        const entry = cursos.get(c.curso.documentId) ?? { value: c.curso.documentId, label: c.curso.Titulo || 'Sin título', count: 0 };
        entry.count += 1;
        cursos.set(entry.value, entry);
      }
      const ws = c.user?.workspace;
      const key = ws?.documentId ?? NO_WORKSPACE;
      const entry = workspaces.get(key) ?? { value: key, label: ws ? ws.nombre || 'Sin nombre' : 'Sin workspace', count: 0 };
      entry.count += 1;
      workspaces.set(key, entry);
    }

    const byLabel = (a: { label: string }, b: { label: string }) => a.label.localeCompare(b.label, 'es', { sensitivity: 'base' });
    ctx.body = {
      data: {
        total: all.length,
        cursos: [...cursos.values()].sort(byLabel),
        workspaces: [...workspaces.values()].sort((a, b) =>
          a.value === NO_WORKSPACE ? 1 : b.value === NO_WORKSPACE ? -1 : byLabel(a, b)
        ),
      },
    };
  },

  /** Only the authenticated user's own certificates. */
  async find(ctx) {
    const user = ctx.state.user;
    if (!user) return ctx.unauthorized();

    await this.validateQuery(ctx);
    const sanitizedQuery: any = await this.sanitizeQuery(ctx);

    const { results, pagination } = await strapi.service(UID).find({
      ...sanitizedQuery,
      filters: andFilters(sanitizedQuery.filters, { user: { id: user.id } }),
    });

    const sanitizedResults: any = await this.sanitizeOutput(results, ctx);
    const owner = await getOwnerProfile(strapi, user.id);
    const withOwner = (sanitizedResults || []).map((cert: any) => ({ ...cert, user: owner }));

    return this.transformResponse(withOwner, { pagination });
  },

  /** Only if the certificate belongs to the authenticated user. Public lookup goes through /verify. */
  async findOne(ctx) {
    const user = ctx.state.user;
    if (!user) return ctx.unauthorized();

    await this.validateQuery(ctx);
    const sanitizedQuery: any = await this.sanitizeQuery(ctx);

    const entity = await (strapi.documents(UID) as any).findFirst({
      ...sanitizedQuery,
      filters: { documentId: ctx.params.id, user: { id: user.id } },
    });
    if (!entity) return ctx.notFound();

    const sanitizedEntity: any = await this.sanitizeOutput(entity, ctx);
    const owner = await getOwnerProfile(strapi, user.id);
    return this.transformResponse({ ...sanitizedEntity, user: owner });
  },

  async verify(ctx) {
    const { codigo } = ctx.params;
    if (!codigo) {
      return ctx.badRequest('Código es requerido');
    }

    try {
      // Public verification: only expose what a certificate shows on paper.
      const certificado = await (strapi.documents(UID) as any).findFirst({
        filters: { codigo },
        fields: ['codigo', 'fecha', 'marca'],
        populate: {
          user: {
            fields: ['username', 'nombre', 'apellido'],
            populate: {
              workspace: {
                fields: ['nombre', 'slug'],
                populate: ['logo', 'banner']
              }
            }
          },
          curso: {
            fields: ['Titulo', 'DescripcionCorta', 'CertificadoConfig'],
            populate: {
              Miniatura: true,
              Mapa: true,
              Certificado: true,
              marca: {
                populate: ['LogoLight', 'LogoDark']
              }
            }
          },
          imagen: true
        }
      });

      if (!certificado) {
        return ctx.notFound('Certificado no encontrado');
      }

      ctx.body = {
        success: true,
        data: certificado
      };
    } catch (err) {
      strapi.log.error('[certificado.verify]', err);
      ctx.status = 500;
      ctx.body = { error: 'Error verifying certificate' };
    }
  }
}));
