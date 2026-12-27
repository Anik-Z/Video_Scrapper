# Multi-Platform Video Downloader: Documentation Set

**Product:** Public video downloader for Instagram, YouTube, Facebook, and TikTok
**Status:** Draft v0.1 (planning phase, no code written)
**Owner:** [Your name / company]

## Scope note

The "lock profile scene" feature from the original request is **excluded** from this product and from all documents. It would require viewing private or restricted profiles, which is unauthorized access. See `01-PRD.md`, section 3.

## Working assumptions (confirm or change)

| Decision | Assumed value | Where it matters |
|---|---|---|
| Frontend | Next.js (TypeScript) + Tailwind CSS | 02, 06, 12 |
| API | Node.js 20+ with Fastify (TypeScript) | 02, 03 |
| Extraction | yt-dlp run as a sandboxed worker process | 02, 05 |
| Monetization | Ads on free tier, optional Pro subscription later | 01, 07 |
| Hosting | Frontend on Vercel; API and workers on containers (e.g., Fly.io, Render, or AWS ECS) | 12 |
| Storage | Cloudflare R2 (S3-compatible) with lifecycle expiry | 02, 04 |

## Document index

| # | File | Purpose | Audience |
|---|---|---|---|
| 01 | `01-PRD.md` | Product requirements, goals, scope, acceptance criteria | Everyone |
| 02 | `02-architecture.md` | System design, services, data flow, scaling, failure modes | Engineering |
| 03 | `03-api-spec.md` | HTTP API contract, errors, rate limits | Engineering, frontend |
| 04 | `04-database-schema.md` | Tables, indexes, retention rules | Engineering |
| 05 | `05-security-plan.md` | Threat model, controls, secure coding rules | Engineering, security |
| 06 | `06-ux-design-system.md` | Information architecture, screens, components, tokens, accessibility | Design, frontend |
| 07 | `07-terms-of-service.md` | Draft Terms of Service (legal review required) | Legal, product |
| 08 | `08-privacy-policy.md` | Draft Privacy Policy (legal review required) | Legal, product |
| 09 | `legal/09-dmca-takedown-procedure.md` | Copyright complaint handling procedure | Operations, legal |
| 10 | `legal/10-acceptable-use-policy.md` | Rules for users | Legal, product |
| 11 | `11-roadmap-milestones.md` | Phases, timeline, exit criteria | Everyone |
| 12 | `12-devops-deployment.md` | Environments, CI/CD, infrastructure, config | Engineering, DevOps |
| 13 | `13-testing-qa-plan.md` | Test strategy, extractor regression suite, release gates | Engineering, QA |
| 14 | `14-operations-runbook.md` | On-call, incident playbooks, extractor updates, postmortems | Operations |
| 15 | `15-engineering-standards.md` | Code style, review rules, branching, definition of done | Engineering |
| 16 | `16-launch-checklist.md` | Go/no-go checklist for public launch | Everyone |

## Read order

New team members: 01 → 02 → 05 → 07 → 08 → 15.
Engineers starting work: 02 → 03 → 04 → 13 → 15.
Launch planning: 11 → 16, with 07, 08, 09, and 10 signed off by a lawyer.

## Document rules

- Each document has a version and a "last reviewed" date at the top.
- Requirement IDs (FR-, NFR-, SEC-, LEG-) are stable. Never renumber; deprecate instead.
- Any change that affects legal exposure, data collected, or third-party terms must update 07–10 in the same change.
