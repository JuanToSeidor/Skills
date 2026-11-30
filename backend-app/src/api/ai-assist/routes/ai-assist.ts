/**
 * AI assist routes, used by the campus "AI assist" page.
 * Only the course_admin role is granted these actions (see src/security/permissions.ts).
 */
export default {
  routes: [
    {
      method: 'GET',
      path: '/ai-assist/tokens',
      handler: 'ai-assist.listTokens',
      config: { policies: [], middlewares: [] },
    },
    {
      method: 'POST',
      path: '/ai-assist/tokens',
      handler: 'ai-assist.createToken',
      config: { policies: [], middlewares: [] },
    },
    {
      method: 'DELETE',
      path: '/ai-assist/tokens/:id',
      handler: 'ai-assist.revokeToken',
      config: { policies: [], middlewares: [] },
    },
  ],
};
