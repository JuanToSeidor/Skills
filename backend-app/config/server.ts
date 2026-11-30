import type { Core } from '@strapi/strapi';

const config = ({ env }: Core.Config.Shared.ConfigParams): Core.Config.Server => ({
  host: env('HOST', '0.0.0.0'),
  port: env.int('PORT', 1337),
  // Public URL (e.g. https://api.skills.example.com) and trust in the reverse proxy's
  // X-Forwarded-* headers: needed behind Nginx with HTTPS for secure admin cookies.
  url: env('PUBLIC_URL', ''),
  proxy: { koa: env.bool('IS_PROXIED', false) },
  app: {
    keys: env.array('APP_KEYS'),
  },
  mcp: {
    enabled: env.bool('MCP_ENABLED', true),
  },
});

export default config;
