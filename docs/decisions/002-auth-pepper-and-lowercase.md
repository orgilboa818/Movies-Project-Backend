# ADR-002: Password Pepper Generation and Lowercase Username Enforcement

## Context
The existing auth implementation had two issues:
1. `passwordPepper` was sourced from `PASSWORD_PEPPER` env var, with only a random fallback in test mode. In production an unset or weak env var would leave authentication without a pepper.
2. Usernames were silently lowercased inside `AuthService.register`/`login`, but the API did not reject non‑lowercase input, hiding client mistakes and violating the "enforce lower case in registration, return error on invalidity" requirement.

## Decision
- **Pepper**: The pepper is now generated unconditionally at server startup via `crypto.randomBytes(32).toString('hex')` in `src/config/env.ts`. It is no longer read from `PASSWORD_PEPPER`. The `.env.example` placeholder for `PASSWORD_PEPPER` is retained for documentation only but not consumed by code.
- **Password hashing**: The pepper is applied using the recommended pre‑hash HMAC pattern (`HMAC-SHA256(pepper, raw_password)`) before feeding the result into bcrypt, per the salt-pepper-auth standard. Per‑user salt remains handled by bcrypt automatically.
- **Username case**: `validateRegister` and `validateLogin` now reject any username that is not fully lowercase with `400` `{ error: 'Username must be lowercase' }`. Services still store the trimmed/lowercased username for internal consistency.

## Consequences
- **Pros**: Pepper is always strong and not dependent on deployment configuration; HMAC pattern follows the documented standard; clients receive immediate `400` feedback for invalid case instead of silent normalization.
- **Cons**: The pepper changes on every server restart, invalidating all existing password hashes. This is acceptable for the assignment scope; production would persist the pepper in a secrets manager.
- **Note**: `PASSWORD_PEPPER` in `.env.example` is now informational only; do not rely on it at runtime.

---
*Recorded in accordance with AGENTS.md: "Record non-obvious decisions in `docs/decisions/` using a short ADR (context, decision, consequences)."*