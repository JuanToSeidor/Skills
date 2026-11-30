/**
 * Only these custom routes are exposed: there is intentionally no core CRUD
 * router for lives, so users cannot create or edit their own rows.
 */
export default {
  routes: [
    { method: 'GET', path: '/lives/:section', handler: 'vida.get', config: { policies: [], middlewares: [] } },
    { method: 'POST', path: '/lives/:section/lose', handler: 'vida.lose', config: { policies: [], middlewares: [] } },
    { method: 'POST', path: '/lives/:section/recharge', handler: 'vida.recharge', config: { policies: [], middlewares: [] } },
    { method: 'POST', path: '/lives/:section/buy', handler: 'vida.buy', config: { policies: [], middlewares: [] } },
  ],
};
