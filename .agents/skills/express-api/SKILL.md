---
name: express-api
description: Design and implement REST endpoints in this Express and TypeScript project, including routing, controllers, middleware, validation, and error handling.
---

# Express REST API skill

1. Read the root `AGENTS.md` and inspect existing route conventions.
2. Keep route files declarative: bind paths, middleware, and controller methods.
3. Keep controllers focused on translating HTTP input into service calls and service results into HTTP responses.
4. Put business rules in services; do not couple services to Express request/response objects.
5. Validate params, query strings, and bodies at the boundary. Reject invalid input with a consistent 4xx response.
6. Use centralized error middleware. Forward async errors consistently using the project's chosen Express version/pattern.
7. Use resource-oriented paths and correct HTTP methods/status codes.
8. Add pagination to list endpoints where results can grow.
9. Add API tests for success, invalid input, unauthenticated access, forbidden access, and missing resources.
10. Update Swagger/OpenAPI for every API contract change.
11. Do not introduce a new validation or routing library without checking the existing dependencies and explaining the trade-off.
