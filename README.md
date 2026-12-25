# EyeROV Equipment Tracker

Track underwater robotics equipment (`name`, `type`, `status`) with instant multi-tab synchronization over WebSockets.

**Stack:** React 19, Vite, Tailwind CSS 4, Express, MongoDB/Mongoose, Socket.IO, JWT, bcryptjs, Zod, Pino, Swagger/OpenAPI, Jest + Supertest, Docker & Nginx.

**Features:** Dashboard statistics, equipment CRUD with search/filter/sort/pagination, details view, JWT login (bonus), live WebSocket updates across open tabs, Docker Compose setup (bonus).

## Screenshots

![Dashboard](docs/screenshots/dashboard.png)
![Equipment](docs/screenshots/equipment.png)

## Demo video

[Watch the 3-minute demo video on YouTube](https://youtu.be/fb4UBbFJYLo) — covers JWT login, dashboard statistics, equipment CRUD with search/filtering, side-by-side real-time multi-tab synchronization via Socket.IO, Swagger API docs, and `npm test`.

## Folder structure

```text
backend/src       config, constants, middlewares, modules (auth, equipment), utils
backend/scripts   seed.js (demo user + sample EyeROV equipment when DB is empty)
backend/tests     API, auth, validation, pagination, stats, and Socket.IO tests
frontend/src      api, components, context, pages, utils
docs/screenshots  Dashboard and Equipment UI captures
```

## Architecture & pages

- **Backend flow:** `Routes → Middlewares (auth, rate limit, Zod validation, logger) → Controller → Service → Mongoose Model`
- **Frontend pages:**
  - `/login` — JWT login page with validation and password visibility toggle
  - `/` — Dashboard with KPI cards, Operational % donut gauge, breakdown bars, and recently updated items
  - `/equipment` — Management table (responsive cards on mobile), live status filter tabs, search, exact-type filter, sorting, pagination, inline status dropdown, and Add/Edit/Delete modals
  - `/equipment/:id` — Single equipment details view with live status control, timestamps, edit, and delete

## Equipment data model

| Field | Type | Validation |
|---|---|---|
| `name` | `String` | Required, trimmed, 2–100 chars |
| `type` | `String` | Required, trimmed, 2–60 chars (free text) |
| `status` | `String` | Enum: `available`, `in_use`, `maintenance`, `offline` (default: `available`) |
| `createdAt`, `updatedAt` | `Date` | Managed automatically via Mongoose `timestamps` |

> The problem statement does not mandate fixed asset names or categories, so `name` and `type` are flexible free-text fields. `backend/scripts/seed.js` inserts 8 realistic underwater robotics sample items when the collection is empty so the dashboard and list are immediately populated for demoing.

## REST API endpoints

All endpoints except `/health` and `/api/v1/auth/login` require `Authorization: Bearer <token>`. Full interactive OpenAPI 3.0.3 spec is served at `/api-docs`.

| Method | Endpoint | Auth | Purpose |
|---|---|---|---|
| `GET` | `/health` | Public | Server & MongoDB readiness (`200` up / `503` down) |
| `POST` | `/api/v1/auth/login` | Public | Authenticate user (rate-limited `20/15m`), returns JWT + user profile |
| `GET` | `/api/v1/auth/me` | Bearer | Return current authenticated user profile |
| `POST` | `/api/v1/auth/logout` | Bearer | Stateless logout acknowledgement (client clears token) |
| `GET` | `/api/v1/equipment` | Bearer | Paginated list (`page`, `limit`, `search`, `type`, `status`, `sortBy`, `sortOrder`) |
| `GET` | `/api/v1/equipment/stats` | Bearer | Total and per-status counts (independent of filters/pagination) |
| `GET` | `/api/v1/equipment/:id` | Bearer | Fetch single equipment item by ObjectId |
| `POST` | `/api/v1/equipment` | Bearer | Create equipment item (`.strict()` Zod schema) |
| `PATCH` | `/api/v1/equipment/:id` | Bearer | Update equipment fields and/or status |
| `DELETE` | `/api/v1/equipment/:id` | Bearer | Delete equipment item permanently |

## Socket.IO real-time events

Clients authenticate during the WebSocket handshake using `auth: { token }`; unauthenticated connections are rejected with `UNAUTHORIZED`, and active sockets are disconnected when the JWT expires. Every event is emitted strictly **after** the MongoDB write succeeds.

| Event | Payload | Trigger |
|---|---|---|
| `equipment:created` | `{ equipment }` | After `POST /api/v1/equipment` |
| `equipment:updated` | `{ equipment, previousStatus, statusChanged }` | After `PATCH /api/v1/equipment/:id` |
| `equipment:deleted` | `{ id }` | After `DELETE /api/v1/equipment/:id` |

Clients display live connection state (`Live` / `Reconnecting` / `Offline`), coalesce rapid refreshes, refetch to preserve pagination/filters, briefly highlight changed items, and show a toast notification when `statusChanged` is `true`.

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
