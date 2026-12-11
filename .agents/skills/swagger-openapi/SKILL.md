---
name: swagger-openapi
description: Maintain accurate Swagger/OpenAPI documentation for the Movie Reviews REST API.
---

# Swagger / OpenAPI skill

1. Inspect the existing OpenAPI setup and follow its established source-of-truth approach.
2. Document each endpoint's purpose, path/query parameters, request body, success response, and relevant error responses.
3. Define reusable schemas for Movie, Review, User-safe response, authentication, and error responses where appropriate.
4. Document JWT bearer authentication and mark protected operations accurately.
5. Document validation constraints, enums, rating bounds, pagination, and nullable/optional fields.
6. Never document password hashes, secrets, or internal-only fields in public response schemas.
7. Keep examples consistent with actual API behavior and tests.
8. When a route or DTO changes, update the corresponding OpenAPI documentation in the same change.
9. Verify the Swagger UI/spec can load and that the OpenAPI document is valid using the project's available tooling.
