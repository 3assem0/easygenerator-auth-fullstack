# AGENTS.md

Working rules for anyone changing this repo, human or AI coding agent. Read this before the first edit.

## Commands

| | Backend (`backend/`) | Frontend (`frontend/`) |
|---|---|---|
| Dev | `npm run start:dev` | `npm run dev` |
| Lint | `npm run lint` | `npm run lint` |
| Types | `npm run typecheck` | `npm run typecheck` |
| Tests | `npm test` · `npm run test:e2e` | `npm test` |
| Build | `npm run build` | `npm run build` |

Whole stack: `docker compose up --build`, then open <http://localhost:8080>.

## Definition of done

A change is done only when **lint, type-check, tests and build pass** for every package it touches. Quote the command and its exit code. Never hide an exit code by piping a test run into `tail`/`head`.

## Rules

1. **Search before you write.** Reuse or extend what exists. Field rules live in `backend/src/common/validation/auth-rules.ts` and `frontend/src/lib/auth-rules.ts`. Change both together, and keep the messages identical.
2. **Smallest change that solves the task.** Add a new dependency or abstraction only when it is needed, and say why in the PR.
3. **No silent error handling.** No empty `catch`, and no fallback that hides a failure. Turn errors into a typed error (`ApiError`, an `HttpException`) or rethrow them.
4. **Never edit, skip or weaken a test to make it pass.** If a test looks wrong, explain why before touching it.
5. **Bugs: reproduce first, then fix.** Add a test that fails before the fix. Also test what must *not* happen.
6. **A green suite is not proof.** Check what a test actually ran against (database, env, mocks). The e2e suite refuses to run unless `MONGODB_URI` points at the in-memory server.
7. **No test-only workarounds in production code.** Fix the test tooling instead (see `test/global-setup.ts`, `--experimental-vm-modules`).
8. **Pin what you install.** Check the major version of every new package. NestJS 12 is ESM-only and is intentionally not used here.

## Security invariants (do not break)

- The session token lives only in the `access_token` cookie: `HttpOnly`, `SameSite=Strict`, `Secure` in production. Never return it in a response body or store it in `localStorage`.
- Never return or log the password hash. It is `select: false`, and `UserResponseDto` is the only user shape that leaves the API.
- Sign-in failures always return the same `401` message and still verify a hash, so emails cannot be enumerated.
- Email uniqueness is enforced by the database index, not by a "find then insert" check.
- `ValidationPipe` keeps `whitelist` and `forbidNonWhitelisted`, so unknown fields are rejected.
- The app must refuse to start on invalid config (`src/config/env.validation.ts`).

## Where things go

- New protected endpoint: add `@UseGuards(JwtAuthGuard)` and read the user with `@CurrentUser()`.
- New error case: throw an `HttpException`. `AllExceptionsFilter` shapes the response, so don't build error JSON by hand.
- Middleware or pipes: put them in `src/app.setup.ts`, so production and the e2e tests run the same pipeline.
- Front-end server state goes through TanStack Query hooks in `src/auth/use-auth.ts`, and every request goes through `src/api/client.ts`.
