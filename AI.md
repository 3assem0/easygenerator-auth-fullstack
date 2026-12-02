# How I used AI on this task

> **TL;DR:** AI (Claude Code) wrote most of the code. I owned the plan, the security bar and the verification. The build went through **11 corrections**, and the result has **41 automated tests** (6 unit + 16 e2e on the API, 19 on the UI), all of which run in CI. The catch I value most: an e2e suite that was **green while testing the wrong database** (§3, #11).

**Tool:** Claude Code (Claude Opus) as a coding agent in my terminal: it read files, ran commands and wrote code.
**Workflow:** I had the agent explain the task and propose a plan first, and reviewed that plan before any code was written. Then it built layer by layer under my standing engineering rules (now captured for this repo in [AGENTS.md](./AGENTS.md)). No step counted as done until lint, type-check, tests and build had passed and the exit codes had been shown.

---

## 1. What was AI-assisted

| Area | AI share | My part |
|---|---|---|
| Scaffolding (package.json, tsconfig, ESLint, Vite, Docker, CI) | High | Stack review; decided how to resolve the toolchain breakages in §3 |
| NestJS modules, DTOs, guard, exception filter | High | Reviewed against the security bar in §4 |
| Validation rules (front + back) | High | One rules file per side, identical messages (my "shared logic in one place" rule) |
| React pages, form components, route guards | High | Reviewed the UX: live checklist, field-level server errors, redirect back after sign-in |
| Tests | Medium | My standing rule: test what must *not* happen, not just the happy path |
| README, AI.md, AGENTS.md | Medium | Edited for accuracy |

## 2. Prompts and approaches that worked

1. **Plan first, code second.** I started with "explain this task and make a plan" instead of "build this". The plan fixed the stack, the endpoints and the security checklist before a single file existed, so the code had a target.
2. **Standing rules beat one-off prompts.** My agent instructions apply to every task: no silent error handling, never weaken a test to make it pass, reproduce before fixing, done = a command passed. They shaped the output more than any single prompt did. Several of the corrections in §3 were caught *because* of them (#5, #10, #11).
3. **Make it show its work.** Asking for each command and its exit code after every layer meant problems surfaced within minutes, not at the end.
4. **Negative tests by default.** Because "test what must not happen" is a standing rule, the suite checks that no hash ever leaves the API, forged tokens get 401, unknown fields like `role` are rejected, and both sign-in failures look identical.

## 3. What had to be corrected or reworked

| # | What happened | Fix |
|---|---|---|
| 1 | `npm install` pulled **NestJS 12, which is ESM-only**. Jest (CommonJS) could not load `@nestjs/common` at all. | Pinned the stable **NestJS 11** line. Migrating the test setup to ESM wasn't worth it for a few-hour task. |
| 2 | **TypeScript 6** rejects the classic Nest tsconfig (`moduleResolution: node` and `baseUrl` are deprecated). After moving to `nodenext`, ts-jest needed `isolatedModules` and an explicit `rootDir`. | Updated tsconfig. The build has its own `rootDir: ./src`, so the output stays `dist/main.js`. |
| 3 | The first unit test used `jest.spyOn(argon2, 'verify')`, which fails ("Cannot redefine property"). | `jest.mock` that wraps the **real** argon2, so the test still hashes for real and can count calls. |
| 4 | The env schema's boolean transform turned a missing `COOKIE_SECURE` into `false`. That would have **silently turned off `Secure` cookies in production**. | Missing stays `undefined`, so the production default (`true`) applies. |
| 5 | The first fetch wrapper did `response.json().catch(() => null)`. A 200 with an HTML body (e.g. from a misconfigured proxy) would have reached the UI as `null` "data". | Non-JSON success responses now throw an `ApiError`. Nothing is swallowed. |
| 6 | Type-aware ESLint flagged comparing the `NODE_ENV` enum with a raw `'production'` string. | Compared against the enum value. |
| 7 | Prettier config lived only in `backend/`, so the frontend was formatted with different quotes. | One root `.prettierrc`. |
| 8 | Behind nginx, every user would share the **proxy's IP** for rate limiting. | Express `trust proxy` for loopback and private ranges only. |
| 9 | `npm install` looked hung. It was `mongodb-memory-server` downloading a ~300 MB MongoDB binary. | Not a code bug. Noted so reviewers know the first e2e run is slow. |
| 10 | Every e2e test timed out with `Missing required sub-document 'driver'`, although a plain Node script connected fine. Traced into the MongoDB driver: v7 loads `os` with a dynamic `import()`, which Jest's CommonJS sandbox can't run. The failure is swallowed, so the driver sends an empty handshake. | The quick fix on the table was `runtimeAdapters.os` in the app's Mongoose config. I rejected it as a test-only hack in production code and fixed the test tooling instead (`--experimental-vm-modules`). |
| 11 | **The most important catch.** The generated e2e test set `MONGODB_URI` in `beforeAll`, but `ConfigModule.forRoot()` reads the environment when `AppModule` is *imported*, which is earlier. The tests had read `.env` and run against a **real local MongoDB**. The first run passed; the second failed with `409` because the test user already existed. | The in-memory MongoDB starts in Jest `globalSetup`, before any app code loads. The app ignores `.env` when `NODE_ENV=test`. The suite refuses to run if `MONGODB_URI` isn't the in-memory server. Verified with two runs in a row. |

## 4. Failure modes I watched for

The corrections above fall into four patterns. Knowing them is more useful than any single fix:

| Pattern | Examples | Guard I use |
|---|---|---|
| **Version drift.** AI defaults to "latest" or to how things worked a year ago. | #1 NestJS 12 ESM, #2 TypeScript 6 | Check the major version of every install; read the first error before patching around it |
| **Looks right, subtly unsafe.** It compiles, reads well, and fails open. | #4 `Secure` cookie off, #5 swallowed parse error, #8 shared IP | No silent fallbacks; ask "what happens when this input is missing or wrong?" |
| **Tests that pass for the wrong reason.** | #11 wrong database | A green suite is not proof; check what the test ran against, and re-run it |
| **Quick fixes that leak into production code.** | #10 `runtimeAdapters` | Fix the tooling, not the product |

## 5. What I did not delegate to AI

- **The security bar:** where the session lives, what an attacker can learn from error messages and timing, and what must never leave the API (§6).
- **Scope:** what to leave out to stay within "a few hours" (refresh tokens, email verification, lockout). These are listed in the README under *What I would add next*.
- **Accepting a fix:** each correction in §3 was a choice between options, e.g. downgrade vs. migrate to ESM, or patch the app vs. patch the test tooling.
- **Final review:** reading the code and being able to explain every line.

## 6. Decisions that differ from the usual AI default

- **Token storage:** the common default is a Bearer token in `localStorage`. This uses an **httpOnly, `SameSite=Strict` cookie** so an XSS bug cannot read the session, and keeps front end and API on **one origin** (Vite proxy in dev, nginx in Docker) so the cookie works without loosening `SameSite`.
- **No Passport:** for a single JWT-from-cookie strategy, a 20-line guard is easier to read and test.
- **Argon2id over bcrypt:** it is memory-hard and OWASP's first recommendation. bcrypt also silently truncates passwords at 72 bytes.
- **Duplicate emails** are caught by the **unique index** (error 11000 → 409), not by "find, then insert", which is racy.
- **Sign-in doesn't re-check password strength.** It only checks presence. Running the strength rules there leaks policy and would lock out older accounts if the rules changed.
- **Timing-safe "user not found":** sign-in still verifies a dummy hash, so response time doesn't reveal which emails exist.

## 7. How it was verified

- Backend: `npm run lint`, `npm run typecheck`, `npm test` (6 unit), `npm run test:e2e` (16 e2e, real in-memory MongoDB, full HTTP pipeline), `npm run build`.
- Frontend: `npm run lint`, `npm test` (19: schemas + page flows with the API mocked at `fetch`), `npm run build`.
- Manual run in a browser: sign-up with the live checklist, sign-out, a wrong password, then sign-in. `/users/me` returns 401 without the cookie, and the cookie is `HttpOnly; SameSite=Strict` (`document.cookie` is empty).
- CI runs the same commands on every push.

## 8. What I'd do differently next time

- **Start e2e tests with `globalSetup` from the first line.** Env and database wiring belong outside the test body.
- **Pin major versions before the first `npm install`,** instead of taking "latest" and discovering ESM-only releases from a failing test run.
- **Write AGENTS.md at the start of the repo,** not at the end, so project-specific rules guide the agent from the first file.
