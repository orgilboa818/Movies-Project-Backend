# Agent roles & skills wiring

This repo ships the optional AI development setup from `README-AI-SETUP.md`.
It is **prompt configuration only** — it does not create autonomous subagents.

## How it is wired for this project
- `AGENTS.md` (root): single source of engineering truth — stack, architecture (`src/{routes,controllers,services,models,middlewares,validators,config,types,docs}`), quality gates, definition of done.
- `.agents/roles/`: personas to adopt when starting a task (read the role file, then follow it):
  - `backend-developer.md` — implementation tasks
  - `testing-engineer.md` — test-first work
  - `architect.md` — design proposals & ADRs (no feature code until approved)
  - `code-reviewer.md` — diff review ordered by severity
- `.agents/skills/<name>/SKILL.md`: reusable workflows the client can auto-discover/invoke by name:
  - `express-api` — REST endpoints, controllers, middleware composition, pagination
  - `mongoose-models` — schemas, indexes, refs, rating aggregates
  - `jwt-auth` — bcrypt passwords, JWT verification, ownership checks
  - `swagger-openapi` — OpenAPI docs kept in sync from `src/docs/`
  - `tdd-testing` — failing-test-first cycle across unit/integration/API levels
  - `code-review` — severity-ordered review of diffs against AGENTS.md

## Standard kickoff for any task
1. Read `AGENTS.md`.
2. Read the relevant role file in `.agents/roles/`.
3. Read the relevant `.agents/skills/*/SKILL.md` (invoke by name when supported).
4. Inspect the existing code before editing; state plan + acceptance criteria first.
5. Implement with TDD; run `npm run typecheck`, `npm run lint`, `npm test` and report exact results.

## Environment
- `node_modules` installed via committed `package-lock.json`; Node ≥ 20 LTS.
- Copy `.env.example` → `.env` (git-ignored). Values: `PORT`, `MONGODB_URI` (Atlas in prod), `JWT_SECRET`, `JWT_EXPIRES_IN`, `BCRYPT_SALT_ROUNDS`.
- Test DB is hermetic: `tests/setup.ts` boots `mongodb-memory-server`, no local/Atlas dependency.
- Key commands: `npm run dev` · `npm run build` · `npm start` · `npm test` · `npm run typecheck` · `npm run lint`.
