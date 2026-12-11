---
name: tdd-testing
description: Apply test-driven development and build unit, integration, and HTTP API tests for this Node.js TypeScript backend.
---

# TDD and testing skill

1. Inspect the existing test framework, scripts, fixtures, and database setup. Do not replace them without a reason.
2. Clarify the behavior and acceptance criteria.
3. Write the smallest test that expresses the expected behavior; run it and confirm it fails for the expected reason.
4. Implement the minimum production change.
5. Run the test again, then the relevant suite.
6. Refactor only while tests remain green.

Test levels:
- Unit: isolated service rules and calculations.
- Integration: Mongoose models, database constraints, and service/database interactions.
- API: real HTTP route behavior, status codes, response shape, validation, authentication, and authorization.

Quality:
- Use isolated test data and clean up after tests.
- Avoid depending on a developer's local database or external network.
- Test both success and failure paths.
- Do not assert implementation details when behavior can be tested instead.
- Do not use arbitrary sleeps to wait for asynchronous work.
- Report exact commands and results; never claim unrun tests passed.
