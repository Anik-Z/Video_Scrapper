# 05: Security Plan and Threat Model

**Version:** 0.1 | **Owner:** Engineering lead | **Last reviewed:** [date]

## 1. Security objectives

1. Prevent the platform from being used to reach internal systems (SSRF) or execute code on our infrastructure.
2. Protect user privacy by collecting and retaining as little personal data as possible.
3. Keep downloaded media private and short-lived.
4. Prevent abuse (scraping, denial of service, fraud) without blocking legitimate users.
5. Keep credentials and secrets out of code, logs, and client code.
6. Be able to respond to incidents and copyright claims quickly and provably.

## 2. Scope

In scope: web app, API, workers, storage, database, queue, admin console, CI/CD, third-party services (Sentry, Cloudflare, hosting).

Out of scope for v1: native mobile apps, browser extension (phase 3), public API keys (phase 3; the controls are specified here as they will apply).

## 3. Trust boundaries

```
[Internet users]  ──(TB1: edge/WAF)──▶  [Web + API]  ──(TB2)──▶  [Queue, DB]
                                                       │
                                                  (TB3: job payload)
                                                       ▼
                                          [Worker sandbox] ──(TB4)──▶ [Platform sites]
                                                       │
                                                  (TB5: scoped write)
                                                       ▼
                                                 [Object storage]
```

The **worker sandbox (TB3/TB4)** is the most sensitive boundary. It processes attacker-controlled URLs and talks to attacker-influenced remote servers.

## 4. Threat model (STRIDE)

| # | Threat | Category | Target | Likelihood | Impact | Controls |
|---|---|---|---|---|---|---|
| T1 | Attacker submits internal URL (e.g., `http://169.254.169.254`) to reach cloud metadata | Information disclosure | Worker | Medium | Critical | SEC-010–013, SEC-020, SEC-021 |
| T2 | Crafted URL or metadata injects shell arguments into yt-dlp | Elevation / RCE | Worker | Medium | Critical | SEC-030, SEC-031 |
| T3 | Malicious media file exploits a parser (ffmpeg, container) | RCE | Worker | Low–Medium | Critical | SEC-032, SEC-033 |
| T4 | Attacker downloads another user's file by guessing job ID | Information disclosure | API | Medium | High | SEC-040, SEC-041 |
| T5 | Signed download link is shared or leaked | Information disclosure | Storage | Medium | Low | SEC-042 (5-minute expiry) |
| T6 | Scraping at scale exhausts egress and worker capacity | DoS | Workers | High | High | SEC-050–053 |
| T7 | API abuse for free downloads (bot farms, rotated IPs) | DoS / fraud | API | High | Medium | SEC-051, SEC-054 |
| T8 | Stored copyrighted content is served after valid complaint | Legal | Storage | Medium | High | SEC-060, DMCA procedure (doc 09) |
| T9 | Fake DMCA notices used to remove legitimate content (censorship) | Abuse | Reports | Medium | Medium | SEC-061, counter-notice process |
| T10 | Admin console compromised | Elevation | Admin | Low | Critical | SEC-070–073 |
| T11 | Secrets leaked via repo, logs, or client bundle | Information disclosure | All | Medium | Critical | SEC-080–083 |
| T12 | PII leaked from database (IPs, emails) | Information disclosure | DB | Low | High | SEC-090–093 |
| T13 | Cross-site scripting via video titles or descriptions | Tampering | Web | Medium | High | SEC-100, SEC-101 |
| T14 | Cookie or session fixation / tampering | Spoofing | Web | Low | Medium | SEC-102 |
| T15 | Compromised dependency (npm, PyPI, container base image) | Tampering | Build | Medium | Critical | SEC-110–113 |
| T16 | Worker escapes container, reaches DB or Redis | Elevation | Infra | Low | Critical | SEC-034, SEC-022 |
| T17 | Abuse of report endpoint to harass a person | Abuse | Reports | Medium | Medium | SEC-061, rate limit |

## 5. Security controls

### 5.1 URL handling and SSRF (SEC-010 to SEC-013)

- **SEC-010** Host allowlist: only `youtube.com`, `youtu.be`, `instagram.com`, `facebook.com`, `fb.watch`, `tiktok.com`, and their documented subdomains. Checked after parsing, before any network call, and re-checked after every redirect.
- **SEC-011** Reject IP-literal hosts, userinfo (`user:pass@`), non-HTTPS schemes, non-default ports other than 443, and URLs over 2,048 chars.
- **SEC-012** DNS resolution is done by the worker's resolver. Before connecting, the worker resolves the host and rejects any private, loopback, link-local, or metadata address range (RFC 1918, 127.0.0.0/8, 169.254.0.0/16, ::1, fc00::/7, fe80::/10). This check is repeated on every redirect hop, to guard against DNS rebinding.
- **SEC-013** Worker egress uses a proxy or NAT that cannot reach internal VPCs. Network policy denies all internal ranges.

### 5.2 Extractor execution (SEC-020 to SEC-022)

- **SEC-020** Workers run in containers with no service account credentials beyond the scoped storage write role.
- **SEC-021** Cloud metadata endpoints are blocked at the network level (IMDSv2 required and hop limit set to 1 where applicable).
- **SEC-022** Containers run as a non-root user, with read-only root filesystem except a tmpfs work directory, dropped Linux capabilities, and seccomp default profile.
- **SEC-023** Each job runs in a fresh working directory. Directories are deleted after each job.

### 5.3 Command execution (SEC-030 to SEC-034)

- **SEC-030** yt-dlp is invoked with an argument array (`spawn` with no shell). No string concatenation of user input into commands.
- **SEC-031** Only fixed argument templates are used. User-supplied values are limited to the URL (validated) and a server-chosen `format_id` mapped to a fixed yt-dlp format selector. Users never supply yt-dlp options.
- **SEC-032** Post-processing (ffmpeg) runs with a timeout, memory limit, and restricted input types. Only the formats we request are accepted.
- **SEC-033** yt-dlp and ffmpeg are pinned to known versions, verified by checksum at image build time, and updated through the process in document 14.
- **SEC-034** Workers have no inbound network access. Only outbound to allowlisted platform hosts and to the storage endpoint.

### 5.4 Data access and object security (SEC-040 to SEC-042)

- **SEC-040** Job IDs are UUID v4 (unguessable). Access to a job also requires the `session_id` cookie matching the creator, so knowing an ID is not enough.
- **SEC-041** Download endpoint returns 404 (not 403) for jobs that belong to another session, to avoid confirming existence.
- **SEC-042** Object storage keys are random (≥ 128 bits). Signed URLs expire in 5 minutes and are generated per request.

### 5.5 Rate limiting and abuse prevention (SEC-050 to SEC-054)

- **SEC-050** Per-IP and per-session limits enforced in Redis (sliding window). Defaults: 10 jobs/day free, 60 resolve calls/hour.
- **SEC-051** Global concurrency cap per platform to protect upstream reputation and our egress.
- **SEC-052** Maximum duration and file size enforced before download starts (metadata check) and during download (byte counter).
- **SEC-053** Queue backpressure: when depth exceeds threshold, new jobs receive 503 with `Retry-After`.
- **SEC-054** Bot detection at the edge (WAF challenge on suspicious traffic). CAPTCHA on job creation when the risk score is high.

### 5.6 Copyright and content controls (SEC-060 to SEC-061)

- **SEC-060** Valid complaints trigger removal of all stored objects linked to the source within 1 hour, and blocklisting of the source (document 09).
- **SEC-061** Reports are rate limited. Repeated abusive reporting is flagged for review. Reporter identity is not published, and the reported user is notified with the claim summary, per document 09.

### 5.7 Admin and access control (SEC-070 to SEC-073)

- **SEC-070** Admin console requires SSO with MFA (hardware key or TOTP).
- **SEC-071** Role-based access: `viewer`, `moderator`, `admin`. Destructive actions (remove, block, delete logs) require `admin` and produce an audit entry.
- **SEC-072** Admin endpoints are on a separate host, IP allowlisted for the office/VPN where practical.
- **SEC-073** Quarterly access review. Offboarding removes access within 24 hours.

### 5.8 Secrets management (SEC-080 to SEC-083)

- **SEC-080** Secrets live in the hosting provider's secret store or a vault. Never in the repository, container images, or client bundles.
- **SEC-081** Secret scanning on every commit (pre-commit hook and CI).
- **SEC-082** Secrets rotated every 90 days and immediately on suspected exposure.
- **SEC-083** Environment variables prefixed `NEXT_PUBLIC_` are reviewed to confirm they contain no secrets.

### 5.9 Data protection (SEC-090 to SEC-093)

- **SEC-090** IP addresses stored only as keyed HMAC hashes with a key rotated every 30 days.
- **SEC-091** Encryption at rest for database and object storage (provider managed keys acceptable at launch).
- **SEC-092** TLS 1.2+ everywhere. HSTS enabled with preload after launch stabilizes.
- **SEC-093** Logs scrubbed of URLs containing query tokens, emails, and IPs before leaving the process.

### 5.10 Web application security (SEC-100 to SEC-102)

- **SEC-100** All user-facing text (titles, descriptions from platforms) is rendered as text, never as HTML. Output is escaped by the framework; any `dangerouslySetInnerHTML` use is prohibited without security review.
- **SEC-101** Content Security Policy: `default-src 'self'`; images allowed from our CDN and platform thumbnail hosts; no inline scripts except via nonce; `frame-ancestors 'none'`.
- **SEC-102** Session cookie: `HttpOnly`, `Secure`, `SameSite=Lax`, short lifetime (24 h), signed.
- Additional headers: `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` restricting unused features.
- **CSRF:** all state-changing endpoints require a CSRF token or `SameSite` plus a custom header check.

### 5.11 Supply chain (SEC-110 to SEC-113)

- **SEC-110** Lockfiles committed. Dependency install in CI uses frozen lockfiles.
- **SEC-111** Automated dependency scanning (Dependabot or equivalent) and weekly review.
- **SEC-112** Container images built from minimal, pinned base images, scanned in CI, and signed.
- **SEC-113** Build provenance recorded. Production deploys only from protected branches after review.

### 5.12 Logging and monitoring (SEC-120 to SEC-122)

- **SEC-120** Security events logged: auth failures, admin actions, blocklist changes, report decisions, unusual rate-limit hits, SSRF rejections.
- **SEC-121** Alerts on: spike in SSRF rejections, spike in worker errors, admin login from new location, blocklist bulk change.
- **SEC-122** Logs retained 30 days (hot) and 1 year (cold, access restricted).

## 6. Secure development rules

- No `eval`, `new Function`, or `child_process.exec` with interpolated strings.
- All input validated with a schema (Zod or equivalent) at the API boundary.
- All database access through parameterized queries or the query builder. No string-built SQL.
- Errors returned to clients never include stack traces, internal hostnames, or yt-dlp raw output.
- Code review requires one security-aware reviewer for changes in: `apps/worker`, auth, admin, storage, and report handling.

## 7. Security testing

| Activity | Frequency | Owner |
|---|---|---|
| Automated SAST (static analysis) | Every PR | CI |
| Dependency and container scanning | Every PR and daily | CI |
| DAST (dynamic scan of staging) | Weekly and before launch | Engineering |
| SSRF test suite (internal IPs, redirects, DNS rebinding, IPv6 forms) | Every release touching URL handling | Engineering |
| Command injection fuzzing on URL and format inputs | Before launch and quarterly | Engineering |
| External penetration test | Before launch and yearly | External firm |
| Tabletop incident exercise | Twice yearly | Team |

## 8. Incident response summary

Full procedures are in document 14. Severity levels:

| Severity | Example | Response time | Who |
|---|---|---|---|
| SEV1 | Active data exposure, RCE, admin compromise | 15 min | On-call + security lead |
| SEV2 | Large-scale abuse, SSRF bypass found, DMCA backlog breach | 1 hour | On-call |
| SEV3 | Single-platform extractor failure, minor abuse | Next business day | Engineering |

Data breach notification follows applicable law (for example, 72 hours to a supervisory authority under GDPR). Legal review is required before any external statement.

## 9. Known residual risks (accepted at launch unless noted)

| Risk | Status | Plan |
|---|---|---|
| Platform blocking our egress IPs | Accepted | Monitor; rotate egress; reduce concurrency |
| Zero-day in ffmpeg or yt-dlp | Accepted | Patch within 72 hours of advisory; sandbox limits blast radius |
| Users misusing downloaded content | Accepted, mitigated by ToS | Clear terms, DMCA process |
| Insider misuse of admin tools | Mitigated | Audit logs, least privilege, access reviews |

## 10. Security sign-off checklist (before launch)

- [ ] SEC-010 to SEC-013 verified by automated SSRF test suite
- [ ] Worker network policy tested from inside a worker container
- [ ] Command injection fuzzing run with no findings open above Medium
- [ ] Admin SSO and MFA verified
- [ ] Secret scanning and dependency scanning enforced in CI
- [ ] CSP and security headers verified on all public pages
- [ ] External penetration test completed and high/critical findings fixed
- [ ] Incident response runbook reviewed (document 14)
- [ ] Breach notification contacts configured
