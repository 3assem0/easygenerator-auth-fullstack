# Easygenerator Auth — Full Stack Test Task

A production-minded **sign up / sign in** module: a React + TypeScript front end and a NestJS + MongoDB API, with a protected endpoint, tests, API docs, Docker and CI.

| | |
|---|---|
| **Front end** | React 19 · TypeScript · Vite · Tailwind CSS v4 · React Router · TanStack Query · React Hook Form + Zod |
| **Back end** | NestJS 11 · MongoDB (Mongoose) · JWT in an httpOnly cookie · Argon2id · class-validator |
| **Quality** | Jest unit + e2e (real in-memory MongoDB) · Vitest + Testing Library · ESLint · Prettier |
| **Ops** | Swagger/OpenAPI · structured logging (pino) · rate limiting · Helmet · Docker Compose · GitHub Actions |

---

## Quick start

### Option A — Docker (whole stack, one command)

```bash
docker compose up --build
```

- App: <http://localhost:8080>
- API docs (Swagger): <http://localhost:8080/api/docs>

### Option B — Local development

Requirements: Node.js 22+, a MongoDB instance (local, Atlas, or `docker run -d -p 27017:27017 mongo:7`).

```bash
# 1. API
cd backend
cp .env.example .env        # then set JWT_SECRET (see the comment in the file)
npm install
npm run start:dev           # http://localhost:3000/api  ·  docs: /api/docs

# 2. Web app (second terminal)
cd frontend
npm install
npm run dev                 # http://localhost:5173  (proxies /api to :3000)
```

## Scripts

| Where | Command | What it does |
|---|---|---|
| backend | `npm run start:dev` | API with watch mode |
| backend | `npm test` | Unit tests |
| backend | `npm run test:e2e` | End-to-end tests against an in-memory MongoDB (no setup needed) |
| backend | `npm run lint` / `npm run typecheck` | ESLint (type-aware) / TypeScript |
| frontend | `npm run dev` | Vite dev server |
| frontend | `npm test` | Component + validation tests |
| frontend | `npm run lint` / `npm run build` | ESLint / type-check + production build |

## API

All routes are under `/api`. Full, interactive reference at `/api/docs`.

| Method | Route | Auth | Description |
|---|---|---|---|
| `POST` | `/auth/signup` | — | Create an account, start a session. `201` · `400` validation · `409` email taken |
| `POST` | `/auth/signin` | — | Start a session. `200` · `401` invalid email or password |
| `POST` | `/auth/logout` | — | Clear the session cookie. `204` |
| `GET` | `/users/me` | **cookie** | **Protected:** the signed-in user's profile. `401` without a valid session |
| `GET` | `/health` | — | API + database status, used by Docker health checks |

Errors always have one shape:

```json
{
  "statusCode": 400,
  "error": "BAD_REQUEST",
  "message": "Validation failed",
  "errors": { "password": ["Password must contain at least one number"] },
  "path": "/api/auth/signup",
  "timestamp": "2026-12-02T16:00:00.000Z"
}
```

### Field rules (enforced on both sides)

| Field | Rule |
|---|---|
| Email | Valid format, trimmed and lower-cased, unique (case-insensitive) |
| Name | 3–50 characters (trimmed) |
| Password | 8–128 characters, at least one letter, one number and one special character |

## Project structure

```
backend/
  src/
    auth/            sign up/in/out, JWT cookie, guard, DTOs
    users/           User schema, service, protected /users/me
    health/          readiness endpoint
    common/          exception filter, validation pipe, shared field rules
    config/          environment validation (fails fast on bad config)
    app.setup.ts     middleware shared by main.ts and the e2e tests
  test/              e2e tests (supertest + mongodb-memory-server)
frontend/
  src/
    api/             fetch client with typed ApiError
    auth/            TanStack Query hooks + route guards
    components/      layout, form fields, password checklist
    lib/             field rules + Zod schemas
    pages/           Sign up, Sign in, App, 404
.github/workflows/   CI: lint, type-check, tests, builds, Docker build
```

## Security and design decisions

- **Session in an httpOnly, `SameSite=Strict` cookie, not localStorage.** JavaScript (including an injected script) cannot read the token, and the browser does not send it on cross-site requests, which covers CSRF for this setup. `Secure` is on by default in production.
- **Same origin everywhere.** Vite (dev) and nginx (Docker) proxy `/api` to Nest, so the cookie stays `Strict` and the browser never makes cross-origin calls. CORS is still configured for an allow-listed origin.
- **Argon2id** password hashing; the hash is `select: false` in the schema and never leaves the API.
- **No account enumeration:** sign-in returns the same `401` message for an unknown email and a wrong password, and runs a hash check in both cases so timing does not give it away.
- **Duplicate emails** are blocked by a unique index (race-free), mapped to `409`.
- **Strict input:** global `ValidationPipe` with `whitelist` + `forbidNonWhitelisted`, so unknown fields (e.g. `role`) are rejected.
- **Rate limiting:** 100 req/min per IP globally, 10/min on sign-up and sign-in; `trust proxy` is set for private proxies so limits apply per real client IP.
- **Helmet** security headers; logs redact cookies and auth headers.
- **Fail fast:** the API refuses to start with a missing/weak `JWT_SECRET` or invalid config.
- **Containers** run as a non-root user with health checks.

## What I would add next

- Refresh-token rotation (short-lived access token + revocable refresh token stored hashed).
- Email verification and password reset.
- Account lockout / progressive delay after repeated failed sign-ins, with a Redis-backed throttler store for multiple instances.
- A shared `packages/validation` workspace so front and back import the same rule constants.
- Playwright end-to-end tests in CI against the Docker stack.

## AI usage

See [AI.md](./AI.md) for how AI was used, what had to be corrected and why. [AGENTS.md](./AGENTS.md) holds the working rules for anyone, human or AI agent, who changes this repo.
