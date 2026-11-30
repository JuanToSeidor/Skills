import { factories } from '@strapi/strapi';

const UID = 'api::workspace.workspace';

/**
 * Workspaces are readable without login (the frontend loads the tenant's
 * branding by subdomain before the user signs in), so only branding fields
 * are returned: never the member list or the assigned courses.
 */
function brandingOnly(ws: any) {
  if (!ws || typeof ws !== 'object') return ws;
  const { users, cursos, ...rest } = ws;
  return rest;
}

export default factories.createCoreController(UID, () => ({
  async find(ctx) {
    const response: any = await super.find(ctx);
    if (response && Array.isArray(response.data)) {
      response.data = response.data.map(brandingOnly);
    }
    return response;
  },

  async findOne(ctx) {
    const response: any = await super.findOne(ctx);
    if (response && response.data) {
      response.data = brandingOnly(response.data);
    }
    return response;
  },
}));
