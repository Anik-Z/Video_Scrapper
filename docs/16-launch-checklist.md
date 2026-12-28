# 16: Launch Checklist

**Version:** 0.1 | **Used at:** Phase 7 go/no-go meeting (document 11, gate G2)

Each item needs an owner and a status (Done, Waived with reason, Blocked). Any Blocked item means **no-go**.

## 1. Product

- [ ] All Must-priority requirements in document 01 are complete
- [ ] Acceptance criteria AC-1 to AC-6 verified and recorded
- [ ] Beta feedback top 10 issues closed or accepted with a documented reason
- [ ] Analytics events verified for: resolve, job created, job ready, download clicked, error shown, report submitted
- [ ] Success metric dashboards live (document 01, section 9)

## 2. Legal and compliance

- [ ] Documents 07–10 approved by counsel for every launch jurisdiction
- [ ] Designated DMCA agent registered with the U.S. Copyright Office (if serving U.S. users)
- [ ] Cookie consent implemented if required by target regions
- [ ] Privacy policy vendor list complete; data processing agreements signed with each vendor
- [ ] Records of processing (GDPR) or equivalent completed
- [ ] Breach notification procedure documented and contacts confirmed
- [ ] Terms acceptance flow in place (checkbox or implied consent wording approved by counsel)
- [ ] Ad network policies reviewed and compliance confirmed (if ads are enabled)
- [ ] Trademark disclaimer present on all pages

## 3. Security

- [ ] Security sign-off checklist (document 05, section 10) complete
- [ ] External penetration test completed; high and critical findings fixed; report retained
- [ ] SSRF test suite passing in production-like staging
- [ ] Worker network egress policy verified from inside a worker container
- [ ] Secrets rotated after beta; no secrets in repository history (scan run)
- [ ] Admin SSO and MFA enforced; admin list reviewed
- [ ] Security headers and CSP verified on all public pages
- [ ] Backup restore tested within the last 30 days

## 4. Reliability and performance

- [ ] Load test passed at 2× expected launch concurrency (document 13, section 7)
- [ ] Regression suite pass rate ≥ 80% per platform on the release candidate
- [ ] Performance budgets met on staging (document 06, section 10)
- [ ] Autoscaling tested: scale-up and scale-down observed
- [ ] Rollback tested: previous image redeployed in staging
- [ ] Feature flags tested: downloads and per-platform disable work within 1 minute

## 5. Operations

- [ ] On-call rotation staffed for launch week, with escalation paths confirmed
- [ ] Alerts configured and tested (fire a test alert per severity)
- [ ] Runbook reviewed by the on-call team (document 14)
- [ ] Status page live with all components mapped
- [ ] Support mailbox and response template ready
- [ ] Cost alerts set at 50%, 80%, 100% of launch budget
- [ ] Log retention and access controls verified

## 6. Product experience

- [ ] Accessibility audit: zero critical or serious issues open (document 06, section 9)
- [ ] Mobile and desktop flows tested on the device matrix (document 13, section 9)
- [ ] All error messages reviewed for tone and clarity
- [ ] 404 and 500 pages live
- [ ] SEO basics: titles, meta descriptions, sitemap.xml, robots.txt (admin pages disallowed)
- [ ] Favicon, social preview image, and app name set

## 7. Communications

- [ ] Launch announcement drafted and reviewed (no copy that implies affiliation with any platform)
- [ ] Support FAQ published (`/faq`)
- [ ] Internal team briefed on known limitations and what to say about them
- [ ] Escalation contact for legal and press inquiries designated

## 8. Launch execution

- [ ] Go/no-go meeting held; decision recorded with names
- [ ] Gradual rollout plan confirmed: 25% for 48 hours, then 100%
- [ ] Rollback trigger agreed: job failure rate > 15% for 10 minutes, or any SEV1
- [ ] Release owner and on-call named for the first 72 hours
- [ ] Post-launch review scheduled for day 7

## 9. Post-launch (first 14 days)

- [ ] Daily metrics review (success rate, platform health, complaints)
- [ ] DMCA queue reviewed daily, within SLA
- [ ] Cost per 1,000 jobs compared to forecast
- [ ] Postmortem held for any SEV1 or SEV2
- [ ] First weekly extractor update completed
- [ ] Decision on phase 2 priorities drafted

## Go/no-go record

| Item | Decision |
|---|---|
| Date | |
| Attendees | |
| Blocked items (if any) | |
| Waivers (item, reason, approver, expiry) | |
| Decision | Go / No-go |
| Release owner | |
