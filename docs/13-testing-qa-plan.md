# 13: Testing and QA Plan

**Version:** 0.1 | **Owner:** Engineering lead + QA

## 1. Testing principles

- Test behavior, not implementation.
- The extractor layer is tested against **real platforms** on a schedule, because mocks cannot detect upstream changes.
- Security tests are first-class tests, not a separate phase.
- Every production bug gets a regression test before the fix merges.

## 2. Test pyramid

| Level | Scope | Tools | Share of tests | Runs |
|---|---|---|---|---|
| Unit | Pure functions: URL validation, error mapping, state machine, format mapping | Vitest / Jest | ~60% | Every PR |
| Integration | API + Postgres + Redis; worker logic with a fake extractor | Vitest + Testcontainers | ~25% | Every PR |
| Contract | API responses match `03-api-spec.md` (OpenAPI schema) | Schemathesis or Dredd | ~5% | Every PR |
| End-to-end | Browser flows on staging | Playwright | ~5% | Every merge to main |
| Extractor regression | Real platform links through the real worker | Custom runner | Scheduled | Nightly + on worker change |
| Security | SSRF, injection, auth, headers | Custom suite + ZAP + manual | Specialized | Per release + scheduled |
| Performance | Load and soak | k6 | Specialized | Before beta and launch |
| Accessibility | Automated + manual | axe-core, Lighthouse, screen readers | Per release | Per release |

## 3. Unit and integration test priorities

### 3.1 URL validation (must have 100% branch coverage)
- Accept: canonical and short forms for each platform (`youtu.be/`, `m.youtube.com`, `instagram.com/reel/`, `fb.watch/`, `vm.tiktok.com/`).
- Reject: `http://`, IP literals (`127.0.0.1`, `[::1]`, `2130706433`, `0x7f000001`), userinfo, non-443 ports, unlisted hosts, lookalike domains (`youtube.com.evil.com`, `xn--` punycode tricks), URLs over 2,048 characters, control characters, and whitespace.
- Redirect handling: a redirect from an allowed host to a disallowed host is rejected.

### 3.2 SSRF guard
- Resolve-then-connect checks against private ranges (IPv4 and IPv6).
- DNS rebinding simulation: first answer public, second answer private, must fail.
- Metadata endpoint `169.254.169.254` in all encodings.

### 3.3 Job state machine
- Every valid transition succeeds once.
- Invalid transitions are rejected.
- Concurrent workers attempting the same transition: only one succeeds.
- Re-delivered job (stalled worker) does not double-upload.

### 3.4 Error mapping
- Each yt-dlp stderr pattern in the mapping table maps to exactly one error code.
- Unknown patterns map to `EXTRACTOR_ERROR` and are logged with a sample for triage.

### 3.5 API behavior
- Idempotency-Key returns the same response for 24 hours.
- Rate limit headers present and correct on every response.
- Download endpoint returns 404 for another session's job (SEC-041), 409 when not ready, 410 when expired.
- Report endpoint rejects missing required DMCA fields with the field list.

### 3.6 Cleanup job
- Expired objects deleted within one cycle.
- Failed deletion retried; alert after three failures.

## 4. Extractor regression suite

### 4.1 Test corpus
Maintain a fixed list of **public** test links, 10 per platform, covering:
- Short (under 30 s) and medium (3–10 min) videos
- Different aspect ratios (portrait, landscape, square)
- Multiple available resolutions
- Audio-only extraction
- Channel and profile pages (must return a clear `UNSUPPORTED_URL` or single-item behavior, not a playlist dump)

**Rules for the corpus:**
- Use videos published by the team, by permissively licensed creators, or by platforms that explicitly allow testing. Do not use copyrighted content from third parties for testing storage.
- Store the list in the repo with the expected category and a last-verified date. Links that disappear are replaced.
- Never commit downloaded media files to the repo or CI cache.

### 4.2 Expected outcomes
| Outcome | Definition |
|---|---|
| Pass | Job reaches `ready`, file type and duration match expected range |
| Expected failure | Returns the expected error code (for example, a known private link) |
| Fail | Unexpected error, timeout, or wrong content type |

### 4.3 Gates
- Per-platform pass rate ≥ 80% for a release to be deployed.
- Any new failure in a platform with previous 100% pass rate blocks deploy until investigated.

### 4.4 Schedule
- Nightly against staging.
- On any change to `apps/worker` or `yt-dlp` version.
- Before every production release.

## 5. End-to-end tests (Playwright)

| Scenario | Browsers |
|---|---|
| Home → paste valid YouTube URL → choose MP4 → ready → download link works | Chromium, WebKit, Firefox, mobile emulation (iPhone, Pixel) |
| Invalid URL shows inline error without network call | Chromium |
| Unsupported domain shows platform message | Chromium |
| Private video shows specific error and retry hint | Chromium |
| Expired file shows expired state and start-again works | Chromium |
| Report form submits and shows ticket reference | Chromium |
| Keyboard-only completion of the core flow | Chromium |
| Cookie consent flow (if applicable) | Chromium |

## 6. Security testing

| Test | Method | Frequency |
|---|---|---|
| SSRF suite | Automated list of internal targets, redirects, DNS rebinding | Every PR touching URL code |
| Command injection | Fuzz URL and format inputs with shell metacharacters, newlines, quotes | Weekly and before release |
| Auth and IDOR | Attempt to access other sessions' jobs by ID | Every API release |
| Rate limit bypass | Rotate headers, vary user agent, distributed requests | Before launch |
| Header and CSP check | Automated scan of all public routes | Every release |
| DAST | OWASP ZAP baseline on staging | Weekly |
| Dependency and image scan | Automated in CI | Every PR |
| Penetration test | External firm | Before beta and yearly |

Findings are triaged by severity. Critical and high block release; medium must have a dated plan.

## 7. Performance and load testing

### Scenarios (k6)
| Scenario | Target |
|---|---|
| Resolve endpoint, 100 RPS for 10 min | p95 < 3 s, error rate < 0.5% |
| Job creation, 20 RPS burst for 5 min | Queue depth recovers within 10 min |
| 50 concurrent full downloads (staging, cached corpus) | All complete within NFR-002 targets |
| Soak: 30% of expected peak for 4 hours | No memory growth, no leaked containers |
| Spike: 5× traffic for 5 min | Graceful 503 with `Retry-After`, no crashes |

Load tests against staging only, never production, unless approved in a planned window.

## 8. Accessibility testing

- axe-core automated checks on every page in CI.
- Lighthouse accessibility score ≥ 95 on key pages.
- Manual keyboard walkthrough per release.
- Screen reader smoke test (VoiceOver on iOS, TalkBack on Android, NVDA on Windows) per major release.
- Color contrast verified against design tokens (document 06).

## 9. Compatibility matrix

| Platform | Versions |
|---|---|
| Chrome | Latest 2 (desktop, Android) |
| Safari | Latest 2 (macOS, iOS 16+) |
| Firefox | Latest 2 |
| Edge | Latest 2 |
| Samsung Internet | Latest (smoke only) |

## 10. Test data management

- Synthetic accounts and sessions only in staging.
- No production data copied to non-production environments.
- If a production issue requires data reproduction, anonymize first (hash URLs, drop IPs and emails) and delete within 7 days.

## 11. Defect management

| Severity | Definition | Fix SLA |
|---|---|---|
| S1 | Security exposure, data leak, service down | Immediate, hotfix |
| S2 | Core flow broken for a platform or a common device | 1 business day |
| S3 | Degraded experience, workaround exists | Next sprint |
| S4 | Cosmetic | Backlog |

## 12. Release gates

A release to production requires:

- [ ] All unit, integration, and contract tests green
- [ ] E2E suite green on staging
- [ ] Extractor regression pass rate meets gate (section 4.3)
- [ ] No open S1 or S2 defects
- [ ] Security checks (section 6) passed for changed areas
- [ ] Accessibility checks passed for changed pages
- [ ] Load test rerun if the change touches the queue, worker, or storage
- [ ] Release notes written and rollback trigger documented

## 13. Test environments and tools summary

| Need | Tool |
|---|---|
| Unit and integration | Vitest, Testcontainers |
| API contract | OpenAPI + Schemathesis |
| E2E | Playwright |
| Load | k6 |
| Security | OWASP ZAP, custom SSRF suite, semgrep |
| Accessibility | axe-core, Lighthouse |
| Test reporting | CI dashboard with flaky-test tracking |
