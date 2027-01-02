# ADR-001: Authentication and Authorization Policy

## Context

The assignment leaves several access-control decisions intentionally open. This ADR documents the chosen policy to ensure consistent enforcement across the API.

## Decision

### Public endpoints (no JWT required)
- `GET /movies` — list all movies (optional title text search; returns all matches, legacy `page`/`limit` params are ignored)
- `GET /movies/:id` — retrieve a single movie
- `GET /movies/:id/reviews` — list all reviews for a movie (anonymous; legacy `page`/`limit` params are ignored)
- `POST /auth/register` — create a new user
- `POST /auth/login` — authenticate and receive JWT
- `POST /auth/refresh` — refresh an access token

### Refresh-token authenticated endpoint
- `POST /auth/logout` — requires `Authorization: Bearer <refreshToken>` and revokes that refresh token; reuse of a revoked token revokes all active refresh tokens for that user.

### Protected endpoints (JWT `Authorization: Bearer <token>` required)
- `POST /movies` — **create** a movie — requires authentication
- `PATCH /movies/:id` — **edit** a movie — requires authentication
- `DELETE /movies/:id` — **delete** a movie — requires authentication
- `POST /movies/:movieId/reviews` — **create** a review — requires authentication; the review is attributed to the authenticated user
- `PATCH /movies/:movieId/reviews/:reviewId` — **update** a review — author may update their own review
- `DELETE /movies/:movieId/reviews/:reviewId` — **delete** a review — author may delete their own review

### Review ownership rules
1. A review always carries `authorId` referencing the `User._id` that created it.
2. The authenticated user from the JWT (`req.user.userId`) is compared against `review.authorId`:
   - **Owner** → allowed to update/delete their own review.
   - **Non-owner** → returns `403 Forbidden`.
3. Review update validates that `rating` (if supplied) is `1-5` integer and `content` is non-empty.
4. Public review responses expose `username`, resolved from `Review.authorId -> User._id` at response time.
   - Existing authors show their current username.
   - Removed authors show exactly `[deleted]`.
   - `authorId` remains internal and is not exposed by the API.

### JWT verification
- Token is read from `Authorization: Bearer <token>` header.
- `jwt.verify(token, JWT_SECRET)` with `{ ignoreExpiration: false }`.
- If verification fails → `401 Unauthorized`.
- Decoded claims are typed as `AuthPayload: { userId: string; username: string }`.
- **Never** trust `userId` or any other identity claim supplied in request body for authorization.
- Refresh tokens are persisted per user and checked during refresh. Logout revokes refresh-token access; already-issued access tokens remain valid until expiry.

### Database indexes
- `User.username` — unique (enforced by MongoDB index)
- `Movie.title` — text index for search, plus indexed field for lookups
- `Review.movieId` — indexed for listing reviews per movie
- `Review.movieId + authorId` — unique compound index for ownership and duplicate prevention

## Consequences
- **Pros**: Clear separation of public/protected; ownership enforced at service layer; indexes support query patterns; public attribution follows current user state.
- **Cons**: Requires auth on all write paths; any authenticated user may create/edit/delete movies (no role-based restriction).
- **Open question**: If the assignment scope evolves to restrict movie creation to specific users, revisit this ADR.

---
*Recorded in accordance with AGENTS.md: "Record non-obvious decisions in `docs/decisions/` using a short ADR (context, decision, consequences)."*