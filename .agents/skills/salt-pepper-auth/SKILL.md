---
name: salt-pepper-auth
description: Enforces cryptographic salting and peppering with Argon2id or bcrypt whenever implementing or reviewing password authentication, user registration, or credential storage.
---

# Salt & Pepper Password Authentication Standard

When writing, refactoring, or auditing code that handles user passwords or API secrets, strictly follow this architecture:

## 1. Hashing Algorithm
- **Primary:** Use **bcrypt** (minimum work factor/cost of 12).
- **Forbidden:** Never use MD5, SHA-1, SHA-256, or SHA-512 alone for password hashing.

## 2. Salt & Pepper Implementation
- **Per-User Salt:** Generate a cryptographically random, unique salt (at least 16 bytes) for every password. Store this salt alongside the hash in the database (Argon2 and bcrypt libraries handle this automatically in their output string).
- **Application-Wide Pepper:** Apply a high-entropy secret pepper (at least 32 bytes) before or after hashing:
  - *Pre-hash HMAC pattern:* Compute `HMAC-SHA256(pepper, raw_password)` and pass the digest into Argon2id/bcrypt.
  - *Post-hash encryption pattern (preferred for key rotation):* Hash `raw_password` with Argon2id/bcrypt, then encrypt the resulting hash string using AES-256-GCM with the `pepper` as the key.
- **Secret Isolation:** Load the pepper strictly from environment variables or a dedicated secrets manager (e.g., AWS Secrets Manager, HashiCorp Vault). Never hardcode the pepper or store it in the database.

## 3. Verification & Security Hygiene
- Use constant-time comparison functions when verifying digests.
- Never log raw passwords, salts, peppers, or password hashes.
- Ensure password reset and login endpoints enforce rate limiting and generic error messages to prevent user enumeration.
