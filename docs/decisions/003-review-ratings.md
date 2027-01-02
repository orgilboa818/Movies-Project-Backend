# ADR-003: Reviews and computed movie ratings

## Context
Movie details and lists must include the number of reviews and average rating. Reads should not scan an unbounded collection of reviews.

## Decision
- Store reviews separately, with an internal author reference, rating (integer 1–5), non-empty content (up to 5,000 characters), and timestamps.
- A unique compound index on movieId and authorId prevents duplicate reviews. Read endpoints are public and omit author identity; authenticated authors alone can update or delete their reviews.
- Store ratingSum, reviewCount and averageRating on Movie. Initially the counters are zero and the average is null.
- Incrementally update the totals in the same MongoDB transaction as each review write. The sum preserves exact integer totals. Review text edits do not change the totals. Concurrent writes conflict and are retried by Mongoose.
- Delete the movie, its reviews and its edit history in one transaction. Movie edits and edit history also use a transaction to avoid orphaned edit records.
- Search by title using a MongoDB text index. Movie, review, and edit-history collection endpoints return all matching records; legacy `page` and `limit` query parameters are ignored. Rating-based sorting is deferred.
- Use MongoDB Atlas or a replica set; standalone MongoDB cannot support these transactions.

## Consequences
Reads need no additional review queries. Transactions provide consistency at the cost of extra write overhead and potential contention on very popular movies. No queues, cache, or additional dependencies are introduced. Review documents are the source of truth if totals ever need to be rebuilt.
