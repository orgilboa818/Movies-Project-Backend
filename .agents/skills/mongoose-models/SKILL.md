---
name: mongoose-models
description: Create and maintain Mongoose schemas, indexes, references, validation, and database operations for movies, reviews, and users.
---

# Mongoose data skill

1. Read `AGENTS.md` and inspect current models before changing schemas.
2. Define explicit field types, required constraints, trimming, enum/range validation, and sensible defaults.
3. Model relationships deliberately: reviews reference their movie and author; avoid embedding unbounded review arrays in movie documents.
4. Add indexes for common lookups (for example movie title/search fields, review movie/user references, and unique user email), based on actual query patterns.
5. Enforce uniqueness with database indexes where required; handle duplicate-key errors as expected conflicts.
6. Do not rely only on Mongoose validation for security or authorization.
7. Decide and document how average rating and review count are calculated. Prefer a correct, testable aggregation or service-level calculation over stale duplicated values unless a deliberate cache strategy is documented.
8. Consider consistency when reviews are created, edited, or deleted.
9. Avoid returning raw internal documents if they expose fields such as password hashes.
10. Add integration tests for constraints, references, deletion behavior, and rating calculations.
