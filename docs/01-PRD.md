# 01: Product Requirements Document (PRD)

**Version:** 0.1 | **Last reviewed:** [date]

## 1. Summary

A web application where a user pastes a link to a **public** video from Instagram, YouTube, Facebook, or TikTok, chooses a format, and downloads the file. No account is needed for the free tier.

## 2. Problem

People want to save public videos for offline viewing or reference, but the native apps do not offer a simple, cross-platform way to do this. Existing tools are often cluttered with ads, slow, unreliable, or unclear about errors.

## 3. Goals and non-goals

### Goals
- G1: Download a public video from any of the four platforms in under 30 seconds for a typical 1–3 minute clip.
- G2: Clear, specific error messages for every failure type.
- G3: Operate lawfully: enforce user-facing rules, respond to copyright complaints, and log the data needed to act on them.
- G4: Be reliable enough for production use: 99.5% monthly availability for the web app and API.

### Non-goals (explicitly out of scope)
- **Private, locked, or login-only content.** No feature will access private profiles, private groups, friends-only posts, or content behind a login wall. This rules out any "lock profile" or "view private profile" feature.
- **DRM bypass.** Content protected by DRM (e.g., paid streaming) is not supported.
- **Using user credentials or session cookies** to access platform content on a user's behalf. Requests are anonymous and public-only.
- **Live stream recording** in v1.
- **Editing, trimming, or re-uploading** downloaded content.
- **Hosting content publicly.** Downloads are private, short-lived links.
- **Mobile native apps** in v1 (the web app is mobile-responsive).

## 4. Target users

| Persona | Need | Success looks like |
|---|---|---|
| Casual viewer | Save a public clip to watch offline | Paste link, tap download, file on phone within a minute |
| Content creator | Download their own published video for backup or re-editing | Accurate MP4 at the source resolution |
| Researcher or educator | Save a public lecture or clip for citation or teaching, within fair-use limits | Metadata shown, clear download, quality choice |
| Power user | Audio extraction or batch of links | MP3 output, and later, bulk submission |

## 5. Core user flow

1. User pastes a URL on the home page.
2. System detects the platform and validates the URL.
3. System fetches metadata (title, duration, thumbnail, available formats).
4. User selects a format (MP4 quality or MP3).
5. System creates a job and shows progress.
6. When ready, the user downloads the file via a signed link valid for 15 minutes.
7. The file is deleted automatically after 15 minutes.

## 6. Functional requirements

| ID | Requirement | Priority |
|---|---|---|
| FR-001 | Accept a URL and detect platform (YouTube, Instagram, Facebook, TikTok) | Must |
| FR-002 | Reject URLs from unsupported domains with a clear message | Must |
| FR-003 | Fetch and display title, duration, thumbnail, and format list before download | Must |
| FR-004 | Offer MP4 at available resolutions up to 1080p, and MP3 audio | Must |
| FR-005 | Create an asynchronous job and show live status (queued, processing, ready, failed) | Must |
| FR-006 | Deliver the result through a signed, expiring download URL | Must |
| FR-007 | Auto-delete files 15 minutes after readiness | Must |
| FR-008 | Map extractor failures to user-facing reasons (private, not found, age-restricted, unsupported, rate-limited, too long, too large, temporary error) | Must |
| FR-009 | Enforce maximum duration (default 60 min) and file size (default 1 GB) | Must |
| FR-010 | Provide a "Report content" link on every result page | Must |
| FR-011 | Accept copyright complaints via a public form and API, per document 09 | Must |
| FR-012 | Remove reported content from storage and block the source URL on valid complaint | Must |
| FR-013 | Show a clear notice that users must own the content or have permission | Must |
| FR-014 | Free tier: rate limit per IP and per session (default 10 jobs/day) | Must |
| FR-015 | Pro tier: higher limits, no ads (phase 2) | Should |
| FR-016 | Bulk submission of up to 10 links per request (phase 2) | Should |
| FR-017 | Download history stored only in the browser (localStorage), never on the server | Should |
| FR-018 | Dark mode | Could |
| FR-019 | Browser extension (phase 3) | Could |
| FR-020 | Public API with API keys for developers (phase 3) | Could |

## 7. Non-functional requirements

| ID | Category | Requirement |
|---|---|---|
| NFR-001 | Performance | Metadata lookup p95 < 3 s; job start p95 < 2 s after submit |
| NFR-002 | Performance | Typical 2-min 1080p MP4 ready p95 < 60 s |
| NFR-003 | Availability | 99.5% monthly for web and API (excluding announced maintenance) |
| NFR-004 | Scalability | Support 50 concurrent jobs at launch; horizontally scalable workers |
| NFR-005 | Reliability | Job state survives worker restart; no job lost silently |
| NFR-006 | Privacy | Store no IP addresses in plain form beyond 30 days; store no downloaded content beyond 15 min |
| NFR-007 | Accessibility | WCAG 2.1 AA (see document 06) |
| NFR-008 | Compatibility | Latest 2 versions of Chrome, Edge, Firefox, Safari; iOS 16+ and Android 10+ browsers |
| NFR-009 | Localization | English at launch; string externalization from day one |
| NFR-010 | Observability | All errors tracked; extractor success rate per platform visible on a dashboard |
| NFR-011 | Cost | Infrastructure cost per 1,000 jobs tracked and reviewed monthly |

## 8. Acceptance criteria (launch gate)

- AC-1: For each platform, a set of 10 fixed public test links downloads successfully at least 8 of 10 times in the regression run (document 13).
- AC-2: Every error category in FR-008 has a tested, specific message.
- AC-3: A test complaint submitted via the DMCA form removes the target file and blocks its source within 1 hour.
- AC-4: Files are absent from storage after 15 minutes in automated tests.
- AC-5: All SEC-* controls in document 05 are verified as done.
- AC-6: Legal documents 07–10 are approved by counsel.

## 9. Success metrics

| Metric | Target (first 90 days) |
|---|---|
| Job success rate (excluding user-caused errors) | ≥ 90% |
| Median time from submit to ready | ≤ 25 s |
| Complaint response time (valid complaint to removal) | ≤ 1 hour |
| Per-platform extractor success rate | ≥ 85% each |
| Monthly active users | Set after beta |
| Free-to-Pro conversion (phase 2) | Set after beta |

## 10. Assumptions and dependencies

- yt-dlp remains maintained and open-source. Platform changes will break extractors regularly, so a maintenance budget is required.
- Hosting providers and ad networks accept the product. This is a real risk (see section 11).
- Users are responsible for their own use of downloaded content.

## 11. Risks

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| Platform terms enforcement (account, IP, or domain blocks) | High | High | Anonymous access only; no credentials; legal review; domain-independent architecture |
| Ad networks or app stores reject the product | High | Medium | Subscription-first option; plan revenue without ads |
| Copyright claims and legal action | Medium | High | DMCA process, allowlist of user responsibility, fast takedown, counsel review |
| Extractor breakage after platform changes | High | High | Weekly yt-dlp update checks, regression suite, alerting |
| Abuse (scraping at scale, DDoS via API) | Medium | Medium | Rate limits, bot detection, IP reputation |
| Infrastructure cost overruns from heavy video processing | Medium | Medium | Duration/size caps, cost dashboard, queue concurrency limits |

## 12. Open questions

1. Final business model: ads only, subscription only, or both?
2. Target jurisdictions for launch (affects privacy law compliance, e.g., GDPR, CCPA)?
3. Do we want a named brand and domain before design work?
4. Is there budget for ongoing legal review (recommended quarterly)?
