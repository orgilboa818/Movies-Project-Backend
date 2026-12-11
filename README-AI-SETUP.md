# AI development setup

## Contents
- `AGENTS.md`: project-wide engineering instructions.
- `.agents/roles/`: reusable role prompts for architect, backend developer, testing engineer, and reviewer.
- `.agents/skills/`: portable Agent Skills (`SKILL.md`) for recurring workflows.

## Recommended free coding agent
Use Gemini CLI with Google-account authentication. Its free tier is quota-limited; check current official quota documentation before relying on a particular limit.

## Using this setup
At the beginning of a task, ask the agent to:
- read `AGENTS.md`;
- inspect the existing code before editing;
- read the relevant role prompt in `.agents/roles/`;
- read relevant skills in `.agents/skills/`;
- state a short plan and acceptance criteria before a substantial change.

Example prompt:

"Read AGENTS.md, .agents/roles/backend-developer.md, and the relevant skills. Inspect the existing repository. Implement [feature] using TDD. Do not change unrelated files. Run the relevant tests and report exact results."

## Important
Role files are prompt templates. They do not create autonomous subagents by themselves. If your coding client supports custom subagents, configure each role there using the corresponding Markdown file. Otherwise, invoke the role by asking the main agent to adopt and follow that role file.

The skills use the open Agent Skills folder format. Some clients discover `.agents/skills/` automatically; others require a client-specific skills directory or installation step. Check the documentation for your chosen client.
