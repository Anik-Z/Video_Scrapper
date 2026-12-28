# 15: Engineering Standards

**Version:** 0.1 | **Applies to:** all repositories in the monorepo

## 1. Languages and versions

- TypeScript 5.x in `strict` mode for all apps and packages. No `any` without a comment justifying it.
- Node.js 20 LTS minimum (move to active LTS as it becomes available).
- SQL migrations in plain SQL.
- Infrastructure in Terraform.

## 2. Code style

- Formatter: Prettier (configured in `packages/config`). Run on save and in CI.
- Linter: ESLint with the shared config. Zero warnings policy for new code.
- Naming:
  - Files: `kebab-case.ts`
  - Types and classes: `PascalCase`
  - Functions and variables: `camelCase`
  - Constants: `UPPER_SNAKE_CASE` for true constants
  - Database: `snake_case`
- Functions should do one thing. Keep functions under about 50 lines; split when they grow.
- Prefer explicit return types on exported functions.

## 3. Project structure rules

- `apps/*` may depend on `packages/*`. Packages must not depend on apps.
- `apps/web` must not import server-only code from `apps/api` or `apps/worker`.
- Shared types and error codes live only in `packages/shared`. Never duplicate them.
- Each module exports a public `index.ts`. Other code imports from there, not from internal files.

## 4. Input validation and errors

- Every external input (HTTP body, query, headers, queue payload, environment variables) is validated with a schema before use.
- Use typed error classes with an error code from the shared taxonomy (document 02, section 7). Never throw raw strings.
- Never expose stack traces, internal IDs beyond what the client needs, or raw extractor output to clients.
- Log errors with context and a request or job ID. Do not log secrets or full URLs with query strings.

## 5. Security rules (mandatory)

These apply in addition to document 05:

- No `child_process.exec` or shell-interpolated commands. Use `spawn` or `execFile` with argument arrays.
- No `eval`, `new Function`, or dynamic `require` with user input.
- No `dangerouslySetInnerHTML` without a security review.
- No secrets in code, tests, fixtures, or docs. Use `.env.example` with placeholders.
- No logging of IP addresses or email addresses in plain text.
- Any change to URL handling, the worker, storage, auth, admin, or reports requires review by a security-aware reviewer.

## 6. Testing rules

- New behavior requires tests. Bug fixes require a regression test that fails before the fix.
- Tests are deterministic. No sleeps for timing; use fake timers or explicit waits on conditions.
- Do not call real platforms from unit or integration tests. Use the extractor regression suite for that.
- Test data must be synthetic. No real personal data or copyrighted media in fixtures.

## 7. Git and branching

- Trunk-based development. `main` is always deployable.
- Short-lived feature branches (ideally under 2 days). Name: `feature/<ticket>-short-description`, `fix/<ticket>-…`, `chore/…`.
- Commit messages follow Conventional Commits: `feat:`, `fix:`, `docs:`, `refactor:`, `test:`, `chore:`, `security:`.
- Squash merge to `main`. The PR title becomes the commit message.
- `main` is protected: require PR, passing checks, one approval (two for security-sensitive paths), and no force push.
- Signed commits required for release branches.

## 8. Pull request rules

- PR description includes: what changed, why, how to test, screenshots for UI changes, and any security or legal impact.
- Keep PRs under about 400 changed lines where practical. Split larger work.
- Reviewers respond within one business day.
- Author resolves all review comments or explains why not.
- Security-sensitive PRs add a checklist item referencing the relevant SEC-* control.
- Legal-impact PRs (new data collected, new third party, changed retention) require the relevant document (07–10) to be updated in the same PR.

## 9. Definition of done

A story is done when:

- [ ] Acceptance criteria met (document 01)
- [ ] Unit and integration tests added and passing
- [ ] Error cases handled with specific error codes
- [ ] Logging and metrics added for new paths
- [ ] Accessibility checked for UI changes (document 06)
- [ ] Security checklist items addressed for sensitive paths (document 05)
- [ ] Documentation updated (API spec, schema, runbook as relevant)
- [ ] Deployed to staging and verified
- [ ] No new lint or type errors

## 10. Dependencies

- Add a dependency only when it saves meaningful effort and is actively maintained.
- Check license compatibility (MIT, Apache-2.0, BSD preferred; no GPL in distributed code without legal review).
- Pin versions with lockfiles. Review dependency update PRs weekly.
- Record new dependencies with a one-line reason in the PR.

## 11. Documentation

- Code comments explain why, not what.
- Public functions in `packages/*` have a short doc comment.
- Architecture decisions go in ADRs (document 02, section 11 is the current register; new ADRs added as `docs/adr/NNNN-title.md`).
- Keep this documentation set current. Stale docs are a defect.

## 12. Performance

- Measure before optimizing. Profile with real data.
- No N+1 queries. Review query plans for new queries touching `jobs` or `reports`.
- Long-running work belongs in the queue, never in a request handler.
- Avoid holding database transactions across network calls.

## 13. Accessibility and internationalization

- All UI text comes from the message catalog, not hard-coded strings.
- New interactive components include keyboard and screen reader support checked before merge.
- Do not use color alone to convey meaning.

## 14. Observability

- Every new background job or queue emits: start, success, failure, duration metrics.
- Every new API endpoint has request logging with `request_id`.
- New alerts must name an owner and a runbook entry.

## 15. Exceptions

Standards may be waived with written approval from the engineering lead, recorded in the PR or in `docs/adr/`. Waivers include an expiry date.
