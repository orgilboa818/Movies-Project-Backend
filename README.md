# Movies-Project-Backend

Movies project for the College of Management AI Agentic Full Stack Development
course — a REST API for managing movies, with JWT-based user authentication
and Swagger/OpenAPI documentation.

> Auth, movie management, reviews and computed ratings are implemented. See [ADR-003](docs/decisions/003-review-ratings.md) for the design.

## Table of contents

- [Features](#features)
- [Tech stack](#tech-stack)
- [Project structure](#project-structure)
- [Prerequisites](#prerequisites)
- [Getting started](#getting-started)
- [Environment variables](#environment-variables)
- [Available scripts](#available-scripts)
- [API documentation](#api-documentation)
- [API reference](#api-reference)
- [Errors](#errors)
- [Testing](#testing)
- [Roadmap](#roadmap)

## Features

- **Authentication** — register, login and refresh access tokens with JWT
  (`Authorization: Bearer <accessToken>`). Passwords are hashed with bcrypt
  (after a SHA-256 pre-hash + pepper, to avoid bcrypt's 72-byte truncation).
- **Movies** — create, list (paginated, newest first), search by title, fetch by id,
  partially update and delete movies. A movie has `title`, `releaseYear`, `genre`,
  `director`, `cast`, and `description`. `createdBy` is taken from the
  verified access token and is immutable; client-supplied values are ignored.
- **Movie edit history** — every `PATCH` records a `MovieEdit` document
  (editor `username`, the `change` patch, `timestamp`), exposed via
  `GET /api/movies/:id/edits`. The stored `userId` is not exposed in responses.
- **Reviews and ratings** — one anonymous review per authenticated user and movie;
  authors can edit/delete their reviews. Movie responses include computed average
  rating and review count, kept consistent with MongoDB transactions.
- **Swagger / OpenAPI** — interactive docs at `/api-docs` (schemas generated
  from Mongoose models with `mongoose-to-swagger`).
- **Validation & errors** — input validated at the API boundary; consistent
  `{ error: string }` shape, never leaking stack traces or raw DB errors.

### Access policy (summary)

| Area | Public (no token) | Protected (`Bearer` required) |
| --- | --- | --- |
| Auth | `register`, `login`, `refresh` | — |
| Movies | `GET` list / one / edits | `POST`, `PATCH`, `DELETE` movies |
| Reviews | `GET` reviews | `POST` review; `PATCH` / `DELETE` own review |

Any authenticated user may create/edit movies (no role restriction). See
[`docs/decisions/001-access-policy.md`](docs/decisions/001-access-policy.md).

## Tech stack

| Layer | Technology |
| --- | --- |
| Runtime | Node.js (active LTS) |
| Language | TypeScript (strict mode) |
| Framework | Express 5 |
| Database | MongoDB Atlas / local replica set via Mongoose 9 |
| Auth | JWT (`jsonwebtoken`), `bcryptjs` password hashing |
| Docs | OpenAPI 3.0 via `swagger-ui-express` + `mongoose-to-swagger` |
| Logging | Winston |
| Tests | Jest + Supertest + `mongodb-memory-server` |
| Quality | ESLint, `tsc` type-checking |

## Project structure

```text
src/
  app.ts                 Express app: JSON parsing, routes, /health, error handler
  index.ts               Bootstrap: DB connect + listen (skipped when NODE_ENV=test)
  config/
    env.ts               Typed environment config (secrets required outside tests)
    logger.ts            Winston logger
  controllers/           HTTP translation only (auth, movie)
  routes/                Route definitions + middleware composition
  services/              Business rules (no Express req/res objects)
  models/                Mongoose schemas: User, Movie, MovieEdit, Review
  middlewares/           authenticateToken, centralized error handler
  validators/            Request validation + shared validateBody helpers
  errors/                AppError hierarchy (client-safe messages)
  types/                 Shared types (API responses, inputs, pagination)
  docs/
    swagger.ts           OpenAPI document + Swagger UI router (/api-docs)

tests/
  unit/                  Service / middleware unit tests
  integration/           Mongoose model tests (in-memory MongoDB)
  api/                   HTTP contract tests (Supertest)
  setup.ts               Jest setup: in-memory MongoDB replica set lifecycle + cleanup
```

Per `AGENTS.md`: controllers must not contain database workflows, and
services must not depend on Express request/response objects.

## Prerequisites

- Node.js (active LTS) and npm
- MongoDB — [Atlas](https://www.mongodb.com/atlas) or a local replica set (required for transactions).
  `MONGODB_URI` defaults to `mongodb://localhost:27017/movies-project`.

## Getting started

```powershell
npm install                                # install dependencies
Copy-Item .env.example .env                # then edit .env with real secrets
npm run dev                                # dev server (auto-reload)
```

- API base path: `http://localhost:3000/api`
- Swagger UI: `http://localhost:3000/api-docs`
- OpenAPI JSON: `http://localhost:3000/api-docs/openapi.json`
- Health check: `GET http://localhost:3000/health` → `{ "status": "OK" }`

```powershell
npm run build   # compile TypeScript to dist/
npm start       # node dist/index.js
```

## Environment variables

Copy [`.env.example`](.env.example) to `.env`. **Never commit `.env`.**

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `PORT` | No | `3000` | HTTP server port |
| `NODE_ENV` | No | `development` | `development` \| `production` \| `test` |
| `LOG_LEVEL` | No | `info` | Winston level (`error`…`silly`) |
| `MONGODB_URI` | No* | `mongodb://localhost:27017/movies-project` | MongoDB connection string |
| `PASSWORD_PEPPER` | Yes† | — | Pepper mixed into password hashing |
| `JWT_ACCESS_SECRET` | Yes† | — | Access-token signing secret |
| `JWT_REFRESH_SECRET` | Yes† | — | Refresh-token signing secret |
| `JWT_ACCESS_EXPIRY` | No | `15m` | Access-token lifetime |
| `JWT_REFRESH_EXPIRY` | No | `7d` | Refresh-token lifetime |

\* Falls back to a local MongoDB URI; the server must be a replica set.
† Required outside tests (`src/config/env.ts` throws if missing); in tests
they fall back to random values. Generate strong values with:
`node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"`

## Available scripts

| Script | Command | Description |
| --- | --- | --- |
| `npm run dev` | `ts-node-dev --respawn --transpile-only src/index.ts` | Dev server with auto-reload |
| `npm run build` | `tsc` | Compile TypeScript to `dist/` |
| `npm start` | `node dist/index.js` | Run the compiled server |
| `npm test` | `jest --passWithNoTests` | Run all Jest suites |
| `npm run test:watch` | `jest --watch` | Tests in watch mode |
| `npm run test:coverage` | `jest --coverage` | Tests with coverage |
| `npm run typecheck` | `tsc --noEmit && tsc -p tsconfig.test.json --noEmit` | Type-check app + tests |
| `npm run lint` | `eslint . --ext .ts` | Lint TypeScript files |
| `npm run lint:fix` | `eslint . --ext .ts --fix` | Lint and auto-fix |

## API documentation

Swagger UI: **`/api-docs`** (`http://localhost:3000/api-docs`), raw OpenAPI
3.0 at `/api-docs/openapi.json`. Defined in
[`src/docs/swagger.ts`](src/docs/swagger.ts); schemas are generated from the
Mongoose models via `mongoose-to-swagger` (server-managed fields omitted
from create inputs).

## API reference

Base path `/api`. JSON in/out. Movie responses expose `id` (not `_id`) and
never expose password hashes.

### Reviews and ratings

- `GET /api/movies/:id/reviews?page=1&limit=20`: public, anonymous paginated reviews.
- `POST /api/movies/:id/reviews`: authenticated, rating (integer 1–5) and content (1–5000 characters). One review per user/movie; duplicates return 409.
- `PATCH /api/movies/:id/reviews/:reviewId`: author only; update rating and/or content.
- `DELETE /api/movies/:id/reviews/:reviewId`: author only; returns 204.
- `DELETE /api/movies/:id`: authenticated; deletes movie, reviews and edit history; returns 204.
- Movie responses include reviewCount and averageRating (null without reviews).

### Auth — `/api/auth`

| Method & path | Auth | Description |
| --- | --- | --- |
| `POST /api/auth/register` | Public | `username` (3–50 chars), `password` (6–128 chars) → `201` |
| `POST /api/auth/login` | Public | `username`, `password` → `200` |
| `POST /api/auth/refresh` | Refresh token in body | Body: `refreshToken` → `200` |

Register/login return `{ message, user: { id, username }, tokens: { accessToken, refreshToken } }`;
refresh returns `{ message, accessToken }`. Usernames are trimmed/lower-cased;
duplicates → `409`.

```powershell
$body = @{ username = "john_doe"; password = "password123" } | ConvertTo-Json
$res = Invoke-RestMethod -Method Post -Uri http://localhost:3000/api/auth/register -ContentType "application/json" -Body $body
$token = $res.tokens.accessToken
```

### Movies — `/api/movies`

| Method & path | Auth | Description |
| --- | --- | --- |
| `GET /api/movies?page=1&limit=20` | Public | Paginated, newest first (`page` ≥1 default 1; `limit` 1–100 default 20). Optional search by title with `search`. |
| `GET /api/movies/:id` | Public | One movie; malformed/unknown id → `404` |
| `POST /api/movies` | 🔒 Bearer | Create; `createdBy` set from token → `201` |
| `PATCH /api/movies/:id` | 🔒 Bearer | Partial update (≥1 field); records edit history; `createdBy` immutable → `200` |
| `GET /api/movies/:id/edits?page=1&limit=20` | Public | Paginated edit history, newest first |

Movie fields: `title` (≤200), `releaseYear` (integer 1888→next year),
`genre` (≤50), `director` (≤200), `cast` (non-empty, non-blank strings
≤200), `description` (≤5000). Single: `{ movie }` / `{ message, movie }`;
lists: `{ movies, pagination }` / `{ edits, pagination }` where
`pagination = { page, limit, total, totalPages }`.

```powershell
$movie = @{ title = "Dune"; releaseYear = 2021; genre = @("Sci-Fi"); director = "Denis Villeneuve"; cast = @("Timothee Chalamet", "Zendaya"); description = "Paul Atreides travels to Arrakis." } | ConvertTo-Json
Invoke-RestMethod -Method Post -Uri http://localhost:3000/api/movies -ContentType "application/json" -Headers @{ Authorization = "Bearer $token" } -Body $movie
```

## Errors

Consistent client-safe shape — no stack traces or raw DB errors:

```json
{ "error": "Movie not found" }
```

Centralized in `src/middlewares/error.middleware.ts`:

| Status | When |
| --- | --- |
| `400` | Validation, malformed JSON, invalid pagination, Mongoose validation/cast errors |
| `401` | Missing/invalid/expired access token, bad credentials, invalid refresh token |
| `404` | Movie not found (including malformed ids) |
| `409` | Duplicate username / unique-key conflicts |
| `500` | Unexpected errors → `{ "error": "Internal Server Error" }` (logged only) |

## Testing

TDD per `AGENTS.md` (failing test first), three layers:

| Layer | Location | Covers |
| --- | --- | --- |
| Unit | `tests/unit/` | Services & middleware (auth service, error middleware) |
| Integration | `tests/integration/` | Mongoose constraints on in-memory MongoDB |
| API | `tests/api/` | HTTP contracts via Supertest, incl. `swagger.test.ts` |

Database tests use a single-node replica set from `mongodb-memory-server` (`tests/setup.ts`, mongod `7.0.14`) — no
external DB needed, but the first run downloads ~487 MB. Run:
`npm test`, `npm run test:watch`, `npm run test:coverage`,
`npm run typecheck`, `npm run lint`.

## Roadmap

Rating-based sorting is deferred.

## License

ISC — see [`package.json`](package.json).

