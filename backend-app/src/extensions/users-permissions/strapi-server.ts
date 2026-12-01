export default (plugin: any) => {
  plugin.controllers.user.me = async (ctx: any) => {
    const user = ctx.state.user;

    if (!user) {
      return ctx.unauthorized();
    }

    // Fetch user with workspace relation, logo/banner, and started courses populated
    const userWithWorkspace = await strapi.db.query('plugin::users-permissions.user').findOne({
      where: { id: user.id },
      populate: [
        'role',
        'workspace',
        'workspace.logo',
        'workspace.logoCompacto',
        'workspace.banner',
        'cursos',
        'cursos.Miniatura',
        'cursos.Mapa',
      ],
    });

    if (!userWithWorkspace) {
      return ctx.notFound('User not found');
    }

    // Sanitize output (remove password and tokens)
    const sanitizedUser = { ...userWithWorkspace };
    delete sanitizedUser.password;
    delete sanitizedUser.resetPasswordToken;
    delete sanitizedUser.confirmationToken;
    delete sanitizedUser.expAwardedLessons;
    // Only expose what the app needs to decide which pages a user can open.
    sanitizedUser.role = userWithWorkspace.role
      ? { name: userWithWorkspace.role.name, type: userWithWorkspace.role.type }
      : null;

    ctx.body = sanitizedUser;
  };

  // Defense in depth: these endpoints are also revoked in src/security/permissions.ts.
  // Users-permissions' `update` has no ownership check (any user could change any
  // other user's password/email/Exp), and find/findOne leak every user's email.
  // Profile changes go through POST /ranking/update-profile; the admin panel
  // uses its own content-manager routes, so it is unaffected.
  const forbidden = async (ctx: any) => ctx.forbidden('This endpoint is disabled.');
  plugin.controllers.user.update = forbidden;
  plugin.controllers.user.find = forbidden;
  plugin.controllers.user.findOne = forbidden;
  plugin.controllers.user.count = forbidden;
  plugin.controllers.user.create = forbidden;
  plugin.controllers.user.destroy = forbidden;

  return plugin;
};
