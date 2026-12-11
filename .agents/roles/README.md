# Agent role prompts

These are reusable role definitions. They are portable prompts, not automatically running background agents.

In your coding agent, ask it to read `AGENTS.md` and the relevant role file before starting work. If your chosen client supports custom subagents, these files can be used as their role instructions.

Suggested use:
- Architecture/design task → `architect.md`
- API implementation task → `backend-developer.md`
- Test-first task → `testing-engineer.md`
- Review before merge → `code-reviewer.md`

All roles must obey the repository's root `AGENTS.md`.
