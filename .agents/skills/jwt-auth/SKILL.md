---
name: jwt-auth
description: Implement secure JWT authentication, password handling, authorization middleware, and ownership checks in the Movie Reviews API.
---

# JWT authentication and authorization skill

1. Read `AGENTS.md` and the documented access policy before implementation.
2. Hash passwords using a suitable password-hashing library; never store plaintext passwords.
3. Keep JWT secrets in environment variables and fail safely if required configuration is missing.
4. Validate token signature, expiry, and expected claims. Do not trust decoded claims until verification succeeds.
5. Attach a typed authenticated-user context to the request using the project's established TypeScript pattern.
6. Separate authentication (who is the caller?) from authorization (may they perform this action?).
7. Enforce review ownership using the authenticated identity, not a user ID supplied by the client.
8. Return consistent 401 responses for missing/invalid authentication and 403 responses for authenticated callers lacking permission, according to the API policy.
9. Never log tokens, passwords, or sensitive authentication headers.
10. Test missing, malformed, expired, and valid tokens; role permissions; and attempts to modify another user's review.
11. Document which endpoints are public and which require authentication.
