# Contributing

Follow `docs/15-engineering-standards.md`. Short version:

- Branch from `main`: `feature/<ticket>-short-name` or `fix/<ticket>-short-name`.
- Conventional commit titles: `feat:`, `fix:`, `docs:`, `security:`, `test:`, `chore:`.
- Any change to URL handling, the worker, storage, auth, admin, or reports needs review by a security-aware reviewer.
- Any change that alters collected data, third parties, or retention must update `docs/07` to `docs/10` in the same PR.
- Never log URLs with query strings, IP addresses, or emails. Never pass user input to a shell.
