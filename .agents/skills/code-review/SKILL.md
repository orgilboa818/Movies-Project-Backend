---
name: code-review
description: Review backend changes for security, correctness, API consistency, tests, and compliance with the Movie Reviews assignment.
---

# Code review skill

Review the diff, not just the final files. Read `AGENTS.md` and trace the affected request flow.

Check:
- Requirements: movies, reviews, review count, average rating, user management, JWT.
- Architecture: route/controller/service/model separation.
- Security: password hashing, JWT verification, authorization, review ownership, secret handling.
- Validation: body, params, query, rating bounds, string constraints.
- Data integrity: references, duplicate constraints, rating/count correctness on review create/update/delete.
- API: HTTP methods/statuses, consistent errors, pagination where appropriate.
- Documentation: Swagger matches implementation.
- Tests: unit, integration, API coverage; meaningful negative cases.
- TypeScript: strict types, no unjustified `any`.
- Operations: environment configuration, no committed secrets.

Report only actionable findings, ordered by severity, with file/line and a reproducible scenario. Clearly state checks that were not run.
