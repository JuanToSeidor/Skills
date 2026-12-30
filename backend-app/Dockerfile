# ---------- Backend (Strapi 5) ----------
FROM node:22-bookworm-slim AS build
# Herramientas para compilar better-sqlite3 si no hay binario precompilado.
RUN apt-get update \
 && apt-get install -y --no-install-recommends python3 make g++ \
 && rm -rf /var/lib/apt/lists/*
WORKDIR /opt/app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
ENV NODE_ENV=production \
    STRAPI_TELEMETRY_DISABLED=true
RUN npm run build && npm prune --omit=dev

FROM node:22-bookworm-slim
WORKDIR /opt/app
ENV NODE_ENV=production \
    STRAPI_TELEMETRY_DISABLED=true \
    HOST=0.0.0.0 \
    PORT=1337
COPY --from=build --chown=node:node /opt/app ./
# Carpetas de datos persistentes (montadas como volúmenes en docker-compose).
RUN mkdir -p .tmp public/uploads /backups && chown -R node:node .tmp public/uploads /backups
USER node
EXPOSE 1337
CMD ["npm", "run", "start"]
