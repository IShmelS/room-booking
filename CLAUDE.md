# Rules

- Follow `docs/SPEC.md`. If it is unclear, ask.
- Agree on the plan before you write code. One task is one PR to `main`. The lead reviews it, the user approves the merge.
- Do tasks in order. Run tasks in parallel only if they share no files.
- Two fix rounds per task at most. If major bugs remain after that, the reviewer fixes them.
- Small and medium decisions go to the `architect`. Major decisions go to the user. Record each one in `docs/DECISIONS.md`.
- Tests: unit tests for business logic only, written first. One smoke test for the API connection. E2E only for the most critical flow. No other tests.
- After each task, run typecheck and lint. Run tests only when the task touches what they cover. Report the real results.
- Ask before you add a dependency.
- Delegate to the subagents in `.claude/agents/`. Report their findings in the main chat.
- Write docs, comments and commits in English, ASD-STE100 style. Chat in the user's language.
- Keep task reports to 5 lines: task, review result, what the user must do.
