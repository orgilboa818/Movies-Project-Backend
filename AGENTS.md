# AGENTS.md — Movie Reviews API

## Project goal
Build the course Movie Reviews REST API. The assignment requires Node.js, Express, TypeScript, MongoDB through Mongoose, REST endpoints documented with Swagger, JWT-based user management/permissions, and unit, integration, and API tests using TDD.

## Functional requirements
- Movies: create, edit, delete, search, and retrieve details. Include title, release year, genre, director, cast, and description.
- Reviews: create, edit, delete, and list reviews for movies. Each review has a numeric rating and free-text content.
- Movie details: include the number of reviews.
- Ratings: expose average rating and review count.
- Users: implement user management and an authorization policy.

The assignment leaves some behavior intentionally open. Do not silently invent requirements. Propose and document decisions such as which endpoints are public, who can edit/delete reviews, and whether movie creation is restricted to a role.

## Required stack
- Node.js (use an active LTS release)
- Express
- TypeScript with strict mode
- MongoDB Atlas through Mongoose
- JWT authentication
- Swagger / OpenAPI
- Unit, integration, and API tests
- Git and GitHub

Do not replace required technologies without explicit approval.

## Architecture
Keep responsibilities separated:
- `src/routes/`: route definitions and middleware composition
- `src/controllers/`: HTTP request/response translation only
- `src/services/`: business rules and orchestration
- `src/models/`: Mongoose schemas and models
- `src/middlewares/`: authentication, authorization, validation, error handling
- `src/validators/`: request validation
- `src/config/`: environment and infrastructure configuration
- `src/types/`: shared types
- `src/docs/`: Swagger/OpenAPI setup
- `tests/`: unit, integration, and API tests

Controllers must not contain database workflows. Services must not depend on Express request/response objects.

## Engineering rules
1. Use strict TypeScript. Avoid `any`; use `unknown` and narrow it.
2. Validate all untrusted input at the API boundary.
3. Use centralized error handling and a consistent error response shape. Never expose stack traces, secrets, password hashes, or raw database errors to clients.
4. Keep secrets in environment variables. Commit `.env.example`, never `.env`.
5. Hash passwords with a suitable password-hashing library. Never store or log plaintext passwords.
6. Verify JWT signature and expiry. Never trust user IDs or roles from request bodies for authorization.
7. Enforce review ownership using the authenticated user identity.
8. Handle missing resources and duplicate/conflicting data with appropriate HTTP status codes.
9. Add indexes based on actual query patterns. Do not store unbounded review arrays inside movie documents.
10. Calculate average rating and review count correctly after review create/update/delete. Avoid stale duplicated aggregates unless a deliberate strategy is documented and tested.
11. Add pagination only when required by the API contract; document any intentionally unbounded collection endpoints.
12. Keep Swagger synchronized with actual API behavior.
13. Prefer simple, focused modules and avoid unnecessary dependencies.
14. Do not add a dependency without explaining why.

## TDD and quality gates
For each behavior:
1. Write a failing test first.
2. Implement the smallest change that makes it pass.
3. Refactor while keeping tests green.

Use:
- Unit tests for service/business rules.
- Integration tests for Mongoose/database behavior.
- API tests for HTTP contracts, validation, authentication, and authorization.

Before finishing a task, run relevant tests, type-checking, and linting when configured. Report exact commands and results. Never claim tests passed if they were not run.

## API conventions
- Use resource-oriented routes and correct HTTP methods/status codes.
- Define stable success and error response shapes.
- Do not expose raw Mongoose documents as an accidental public contract.
- Document authentication requirements, validation, and error responses in Swagger.

## Collaboration and safety
- Inspect the repository before editing.
- Do not overwrite or delete user work without approval.
- Keep changes scoped to the requested task.
- If a requirement is ambiguous, state the options and recommend one before making a consequential decision.
- Do not commit secrets, local databases, build output, or coverage artifacts.

## Definition of done
A change is complete when acceptance criteria are met, tests cover the behavior, validation/error cases are handled, Swagger is updated if the API changed, and checks have been run or their omission is explicitly reported.
