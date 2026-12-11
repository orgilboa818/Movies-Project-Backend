# ADR-001: Authentication and Authorization Policy

## Context
The assignment leaves several access-control decisions intentionally open. This ADR documents the chosen policy to ensure consistent enforcement across the API.

## Decision

### Public endpoints (no JWT required)
- `GET /movies` — list movies (supports `q`, `genre`, `director`, `page`, `limit` query params)
- `GET /movies/:id` — retrieve a single movie
- `GET /movies/:id/reviews` — list reviews for a movie (paginated)

### Protected endpoints (JWT `Authorization: Bearer <token>` required)
- `POST /auth/register` — create a new user
- `POST /auth/login` — authenticate and receive JWT
- `POST /movies` — **create** a movie — restricted to role `'admin'` (see below)
- `PATCH /movies/:id` — **edit** a movie — restricted to role `'admin'`
- `DELETE /movies/:id` — **delete** a movie — restricted to role `'admin'`
- `POST /movies/:movieId/reviews` — **create** a review — requires authentication; the review is attributed to the authenticated user
- `PATCH /movies/:movieId/reviews/:reviewId` — **update** a review — author may update their own review; admins may update any review
- `DELETE /movies/:movieId/reviews/:reviewId` — **delete** a review — author may delete their own review; admins may delete any review

### Review ownership rules
1. A review always carries `authorId` referencing the `User._id` that created it.
2. The authenticated user from the JWT (`req.user.userId`) is compared against `review.authorId`:
   - **Owner** → allowed to update/delete their own review.
   - **Non-owner, non-admin** → returns `403 Forbidden`.
3. Admins (role `'admin'` in the JWT) may update or delete any review regardless of author.
4. Review update validates that `rating` (if supplied) is `1-5` integer and `content` is non-empty.

### JWT verification
- Token is read from `Authorization: Bearer <token>` header.
- `jwt.verify(token, JWT_SECRET)` with `{ ignoreExpiration: false }`.
- If verification fails → `401 Unauthorized`.
- Decoded claims are typed as `AuthPayload: { userId: string; role: 'user' | 'admin' }`.
- **Never** trust `userId` or `role` supplied in request body for authorization.

### Database indexes (per AGENTS.md rule 13)
- `User.email` — unique (enforced by MongoDB index)
- `Movie.title` — text index for search, plus indexed field for lookups
- `Review.movieId` — indexed for listing reviews per movie
- `Review.authorId` — indexed for ownership checks

## Consequences
- **Pros**: Clear separation of public/protected; ownership enforced at service layer; admins have full control; indexes support query patterns; policy documented in ADR.
- **Cons**: Admin-required movie creation may limit some use cases; requires auth on all write paths; admin check duplicated in middleware + service (defense-in-depth).
- **Open question**: If the assignment scope evolves to allow regular users to create movies, revisit this ADR.

---
*Recorded in accordance with AGENTS.md: "Record non-obvious decisions in `docs/decisions/` using a short ADR (context, decision, consequences)."