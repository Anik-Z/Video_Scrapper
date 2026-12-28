# 11: Roadmap and Milestones

**Version:** 0.1 | **Assumes:** 2 full-time engineers, 1 designer (part-time), legal counsel on retainer. Adjust durations to your actual team.

## 1. Phases at a glance

| Phase | Name | Duration | Outcome |
|---|---|---|---|
| 0 | Decisions and legal groundwork | 2 weeks | Scope signed off, counsel engaged |
| 1 | Foundation | 2 weeks | Repo, CI/CD, staging, database, skeleton services |
| 2 | Core download engine | 3 weeks | YouTube end-to-end, stable job pipeline |
| 3 | All four platforms | 2 weeks | Instagram, Facebook, TikTok added; regression suite in place |
| 4 | Frontend and UX | 3 weeks | Full web flow, responsive, accessible |
| 5 | Trust, safety, and legal | 2 weeks | Rate limits, DMCA flow, legal pages live, security review |
| 6 | Closed beta | 3 weeks | 50–200 beta users, metrics and fixes |
| 7 | Public launch | 1 week | Launch checklist complete |
| 8 | Growth and phase 2 | Ongoing | Pro tier, bulk download, history |

Total to public launch: approximately **17 weeks** (about 4 months), excluding time for legal review that runs in parallel and may extend Phase 5.

## 2. Phase details

### Phase 0: Decisions and legal groundwork (2 weeks)
**Work**
- Confirm open questions in document 01, section 12
- Choose domain, brand name, company entity
- Engage counsel; start reviews of documents 07–10
- Decide monetization model and ad network shortlist (confirm acceptance policies first)
- Set up legal entity, bank account, and payment provider for phase 2

**Exit criteria**
- PRD signed off by product owner
- Counsel engaged with agreed scope and timeline
- Ad network policy reviewed and feasibility confirmed

### Phase 1: Foundation (2 weeks)
**Work**
- Monorepo, linting, formatting, type checking
- CI pipeline: lint, test, build, container build, scan
- Terraform for staging: network, database, Redis, object storage, containers
- Database migrations framework and initial schema (document 04, sections 3.1–3.3)
- Skeleton API with `/v1/health`, error format, request ID, logging
- Skeleton web app with home page and legal placeholder pages
- Error tracking (Sentry) and uptime checks

**Exit criteria**
- Push to main deploys to staging automatically
- Health endpoints green for 48 hours
- Secret scanning enforced in CI

### Phase 2: Core download engine (3 weeks)
**Work**
- Worker service with BullMQ queues (`resolve`, `download`, `cleanup`)
- yt-dlp integration with fixed argument templates (SEC-030, SEC-031)
- SSRF guard and URL allowlist (SEC-010 to SEC-013)
- Object storage upload with random keys and 15-minute lifecycle
- Job state machine with conditional updates and job events
- Cleanup job
- `resolve`, `jobs`, `jobs/{id}`, `jobs/{id}/download` endpoints for YouTube only
- Worker network policy and container hardening (SEC-020 to SEC-023)

**Exit criteria**
- 20 consecutive YouTube test jobs succeed in staging
- SSRF test suite passes (document 13)
- Files verified deleted after 15 minutes

### Phase 3: All four platforms (2 weeks)
**Work**
- Add Instagram, Facebook, and TikTok extractor configurations and URL handling
- Map each platform's errors to the taxonomy in document 02, section 7
- Build the regression suite (document 13, section 4) with fixed public test links
- Per-platform concurrency caps and status (`platform_status`)
- Metrics dashboard: success rate per platform, p95 time to ready

**Exit criteria**
- Regression suite: at least 8 of 10 passing per platform
- Error mapping coverage: all codes reachable in tests

### Phase 4: Frontend and UX (3 weeks)
**Work**
- Design sign-off on high-fidelity screens (document 06)
- Home, result, error, supported, FAQ, and report pages
- Progress polling per document 03, section 2.3
- Format picker with server-defined format IDs
- Countdown and expiry handling
- Responsive layout tested at 320 px to 1440 px
- Accessibility audit fixes (document 06, section 9)
- Performance budget verified (document 06, section 10)

**Exit criteria**
- Full flow completed on iOS Safari, Android Chrome, desktop Chrome, Firefox, and Safari
- Zero open critical or serious accessibility issues
- Core Web Vitals within budget on staging

### Phase 5: Trust, safety, and legal (2 weeks)
**Work**
- Rate limiting (SEC-050 to SEC-054) including bot detection and CAPTCHA
- Report intake, moderation console, and blocklist (documents 03, 04, 09)
- Legal pages published after counsel sign-off (documents 07–10)
- CSP, security headers, cookie consent banner (if needed for chosen regions)
- Admin console with SSO and MFA (SEC-070 to SEC-073)
- Logging and security alerts (SEC-120 to SEC-122)
- External penetration test scheduled and started

**Exit criteria**
- Security sign-off checklist (document 05, section 10) complete except pentest findings
- DMCA test complaint removes content and blocks source within 1 hour
- Counsel approval recorded

### Phase 6: Closed beta (3 weeks)
**Work**
- Invite 50–200 users (waitlist, community, or friends in target personas)
- Usability round 2 (document 06, section 12)
- Daily triage of errors and feedback
- Fix top 10 issues from beta
- Penetration test findings fixed (high and critical)
- Load test at 2× expected launch concurrency (document 13)

**Exit criteria**
- Job success rate ≥ 90% (excluding user-caused errors) for 7 consecutive days
- No open SEV1 or SEV2 issues
- Pentest high and critical findings closed

### Phase 7: Public launch (1 week)
**Work**
- Complete launch checklist (document 16)
- Go/no-go meeting
- Gradual rollout: 25% of traffic for 48 hours (via feature flag or DNS weighting), then 100%
- On-call rota active for launch week

**Exit criteria**
- Go decision recorded
- Error rate stable for 72 hours post-launch

### Phase 8: Growth and phase 2 (ongoing)
**Candidate work, prioritized after launch data**
1. Pro subscription, ad-free experience, higher limits (requires payment provider and updated ToS)
2. Bulk download (up to 10 links)
3. Local-only download history
4. Dark mode
5. Server-sent events for progress (replacing polling)
6. Browser extension (phase 3 candidate)
7. Public API with API keys (phase 3 candidate)

Phase 8 items are prioritized each month using the success metrics from document 01, section 9.

## 3. Timeline (Gantt-style, weeks)

```
Week:       1  2  3  4  5  6  7  8  9 10 11 12 13 14 15 16 17
Phase 0     ██ ██
Phase 1        ██ ██
Phase 2           ██ ██ ██
Phase 3                 ██ ██
Phase 4  (design starts wk 3)  ██ ██ ██
Phase 5                       ██ ██  (legal in parallel, wks 1–8)
Phase 6                             ██ ██ ██
Phase 7                                      ██
```

Legal review runs in parallel from Phase 0. Phase 5 cannot close until counsel signs documents 07–10.

## 4. Dependencies and critical path

Critical path: Phase 0 (legal engagement) → Phase 2 (download engine) → Phase 3 (platforms) → Phase 6 (beta with real data) → Phase 7.

Biggest schedule risk: extractor reliability on Instagram and TikTok. Start their spike in Phase 2 instead of waiting until Phase 3.

## 5. Decision gates

| Gate | When | Decision |
|---|---|---|
| G0 | End of Phase 0 | Proceed to build, or pivot scope (e.g., YouTube + audio only) |
| G1 | End of Phase 3 | Platform coverage acceptable for beta |
| G2 | End of Phase 6 | Public launch go/no-go (document 16) |
| G3 | 90 days post-launch | Phase 8 priorities, pricing decision |

## 6. Cost estimates (order of magnitude, monthly, at launch scale)

| Item | Estimate (USD) |
|---|---|
| Hosting: API and workers (4–6 containers) | 150–400 |
| PostgreSQL managed | 50–150 |
| Redis managed | 30–80 |
| Object storage and egress | 50–300 (egress depends heavily on usage) |
| CDN and WAF | 20–100 |
| Monitoring and error tracking | 30–100 |
| Legal review (one-time to launch) | Set by counsel |
| Pentest (one-time, then yearly) | Varies by firm |

Track actual cost per 1,000 completed jobs (NFR-011).

## 7. Team roles

| Role | Phases |
|---|---|
| Product owner | All, decision gates |
| Backend engineer | 1–3, 5, 6 |
| Frontend engineer | 1, 4, 5, 6 |
| Designer | 0, 4, 6 |
| DevOps (part-time or the backend engineer) | 1, 5, 7 |
| Legal counsel | 0, 5, 7 |
| Security reviewer (external) | 5, 6 |
