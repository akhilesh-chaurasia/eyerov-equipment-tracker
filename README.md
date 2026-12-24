# EyeROV Equipment Tracker

Track underwater robotics equipment (`name`, `type`, `status`) with instant multi-tab synchronization over WebSockets.

**Stack:** React 19, Vite, Tailwind CSS 4, Express, MongoDB/Mongoose, Socket.IO, JWT, bcryptjs, Zod, Pino, Swagger/OpenAPI, Jest + Supertest, Docker & Nginx.

**Features:** Dashboard statistics, equipment CRUD with search/filter/sort/pagination, details view, JWT login (bonus), live WebSocket updates across open tabs, Docker Compose setup (bonus).

## Screenshots

![Dashboard](docs/screenshots/dashboard.png)
![Equipment](docs/screenshots/equipment.png)

## Demo video

_Add your 2–3 minute video link here._ Recommended flow: login → dashboard stats → add/edit/delete → side-by-side status change syncing across two browser tabs → quick glimpse of `npm test` passing.

## Folder structure

```text
backend/src       config, constants, middlewares, modules (auth, equipment), utils
backend/scripts   seed.js (demo user + sample EyeROV equipment when DB is empty)
backend/tests     API, auth, validation, pagination, stats, and Socket.IO tests
frontend/src      api, components, context, pages, utils
docs/screenshots  Dashboard and Equipment UI captures
```

## Engineering decisions

- **Post-commit real-time broadcasts:** Socket.IO events (`equipment:created`, `equipment:updated` with `previousStatus` and `statusChanged`, `equipment:deleted`) emit strictly *after* MongoDB persistence succeeds.
- **Conflict-safe partial edits:** Editing an item sends only changed fields via `PATCH`, so renaming an item in Tab 1 will not overwrite a concurrent status change from Tab 2.
- **Filter-safe live sync:** Connected clients coalesce local and socket refresh triggers and refetch from the API on events/reconnects, preserving pagination, sorting, and server-side filters.
- **Input & security hardening:** `.strict()` Zod schemas on requests and env vars, regex-escaped search (`search=.*` safe), `HS256`-pinned JWTs, `bcryptjs` hashing, `helmet`, CORS allowlist, login rate limiting (`20/15m`), and Pino redaction for secrets.
- **Dashboard accuracy:** `GET /api/v1/equipment/stats` aggregates counts in MongoDB independently of table pagination or filters.

## Environment variables (`.env` in the repo root)

| Variable | Purpose |
|---|---|
| `NODE_ENV`, `PORT` | Mode and API port (`4000`) |
| `MONGODB_URI`, `MONGODB_URI_TEST` | App and test databases |
| `JWT_SECRET`, `JWT_EXPIRES_IN` | Token signing (`32+` chars, non-placeholder) and lifetime |
| `CORS_ORIGINS` | Comma-separated allowed origins |
| `DEMO_EMAIL`, `DEMO_PASSWORD` | Used by `scripts/seed.js` |

## Demo credentials

`demo@eyerov.example` / `EyeROV-demo-2026` *(defaults from `.env.example`, created by the seed script)*.

## Run locally (Node 22.9+, MongoDB)

```bash
cp .env.example .env                    # set a real 32+ char JWT_SECRET
cd backend && npm ci && npm run seed && npm run dev
cd frontend && npm ci && npm run dev    # second terminal
```

- App: `http://localhost:5173`
- API docs (Swagger): `http://localhost:4000/api-docs`
- Health check: `http://localhost:4000/health`

## Run with Docker Compose

> Docker files and Nginx WebSocket proxy config are included, **not yet runtime-tested on a Docker-enabled host** in this environment.

```bash
cp .env.example .env                    # set JWT_SECRET
docker compose up --build -d
docker compose exec backend node scripts/seed.js
```

App: `http://localhost:8080`. Put TLS/HTTPS in front before any public deployment.

## Tests

```bash
cd backend && npm test
```

Requires MongoDB and **wipes** `MONGODB_URI_TEST` (database name must end in `_test`).

## Limitations and future work

- Single demo user, no roles. Logout clears the client token (`POST /api/v1/auth/logout` is stateless until JWT expiry).
- JWT is stored in `sessionStorage` (per-tab, survives refresh, readable by XSS).
- Socket broadcasts reach all signed-in tabs; horizontal scaling across multiple backend instances would need a Socket.IO Redis adapter.
- No automated frontend E2E tests yet.
