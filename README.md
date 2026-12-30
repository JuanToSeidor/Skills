# Skills

Monorepo of the Skills training platform (SEIDOR Analytics).

| Folder | What | Stack |
|---|---|---|
| [App/](App/) | Campus and course admin (frontend) | Next.js 16, React 19, caralstable |
| [backend-app/](backend-app/) | API, admin panel and MCP server | Strapi 5, SQLite |

## Local development

```bash
# First time only: install both projects, then fill in the secrets of backend-app/.env
npm run setup
cp backend-app/.env.example backend-app/.env

# Backend (http://localhost:1337, admin panel at /admin) and frontend (http://localhost:3000)
npm run dev
```

`Ctrl+C` stops both. To run only one of them: `npm run dev:back` or `npm run dev:front`.

The frontend finds the backend through `NEXT_PUBLIC_API_URL` in `App/.env.local` (default `http://localhost:1337`).

## Deployment: GitHub Actions → Docker Hub → Portainer

Every push to `main` that changes `App/` or `backend-app/` runs [.github/workflows/docker-images.yml](.github/workflows/docker-images.yml):

1. Builds only the images whose folder changed and pushes them to Docker Hub:
   `<DOCKERHUB_USERNAME>/skills-frontend` and `<DOCKERHUB_USERNAME>/skills-backend`, tagged `latest` and `sha-<commit>`.
2. Calls the Portainer stack webhook, so Portainer pulls the new images and redeploys.

It can also be run by hand from the **Actions** tab (*Run workflow*), which builds both images.

### 1. GitHub (Settings → Environments → `PRD`)

The build and deploy jobs run in the `PRD` environment, so these go in that environment.

| Type | Name | Value |
|---|---|---|
| Secret or variable | `DOCKERHUB_USERNAME` | Docker Hub user or organization that owns the images |
| Secret | `DOCKERHUB_TOKEN` | Docker Hub access token with *Read & Write* |
| Secret | `PORTAINER_WEBHOOK_URL` | Stack webhook from step 3 (optional: without it, redeploy by hand) |

### 2. Docker Hub

Create the token in *Account settings → Personal access tokens*. The repositories are created on the first push
(make them private if the images must not be public, and give Portainer a registry login to pull them).

### 3. Portainer

1. **Stacks → Add stack → Repository**: this repository, branch `main`, compose path `docker-compose.yml`.
2. **Environment variables** of the stack (see the header of [docker-compose.yml](docker-compose.yml)):
   `DOCKERHUB_USERNAME`, `BACKEND_PUBLIC_URL` (backend URL as the browser sees it, e.g. `https://api.skills.example.com`)
   `PROXY_NETWORK` (Docker network of Nginx Proxy Manager, e.g. `portal-mgmt`)
   and the Strapi secrets `APP_KEYS`, `API_TOKEN_SALT`, `ADMIN_JWT_SECRET`, `TRANSFER_TOKEN_SALT`, `JWT_SECRET`, `ENCRYPTION_KEY`.
   Keep the secrets stable: changing them logs everyone out and breaks stored tokens.
3. **Nginx Proxy Manager**: one Proxy Host per domain, with Let's Encrypt and *Force SSL*:
   `skills.<domain>` → `http://skills-frontend:3000`, `api.skills.<domain>` → `http://skills-backend:1337`
   (for the backend, *Advanced*: `client_max_body_size 100M; proxy_read_timeout 300s;`).
4. **GitOps updates**: enable it, mechanism **Webhook**, and turn on **Re-pull image**. Copy the webhook URL into the
   `PORTAINER_WEBHOOK_URL` secret on GitHub.
5. If the images are private: **Registries → Add registry → Docker Hub** with a read token.

The SQLite database and the uploaded media live in the `skills-db` and `skills-uploads` volumes, so they survive redeploys.

### Backups

Backups are automatic and live in the `skills-backups` volume, on the same server. They cover mistakes, bad deploys and a
damaged database, but **not losing the server or its disk**: that needs a copy on a second server (pending).

| Backup | When | What | Kept |
|---|---|---|---|
| `daily/<date>` | Every day at `BACKUP_HOUR_UTC` (6:00 UTC), and on the first start | Database and uploaded files | Last 14 |
| `boot/<date>` | Every time the backend starts, so before each deploy applies its changes | Database | Last 10 |

The `backup` container shows as *unhealthy* in Portainer if there was no successful backup in the last 26 hours; its logs say why.
From its console in Portainer (**Containers → backup → Console**, command `/bin/sh`):

```sh
node scripts/backup.js list   # available backups
node scripts/backup.js now    # full backup right now
```

To restore, everything saved after the backup is lost, except uploaded files:

1. If the cause was a deploy, first set `IMAGE_TAG` to the previous `sha-<commit>` and update the stack: the same code would
   apply the same change again. The image must be one that already includes `scripts/backup.js`.
2. Stop the **backend** container in Portainer (leave **backup** running).
3. In the console of **backup**: `node scripts/backup.js restore daily/<date>` (the current database is kept in
   `/backups/before-restore-<date>`; delete it by hand when it is no longer needed).
4. Start the **backend** container.

### Backend URL at runtime

The frontend image does not contain the backend URL: the container reads `SKILLS_BACKEND_URL` when it starts
(set from `BACKEND_PUBLIC_URL` in the stack) and passes it to the browser
([App/src/lib/backendUrl.ts](App/src/lib/backendUrl.ts), [App/src/components/RuntimeEnv.tsx](App/src/components/RuntimeEnv.tsx)).
The same image works for any environment; changing the URL only needs a redeploy, not a rebuild.
