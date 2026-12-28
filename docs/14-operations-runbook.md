# 14: Operations Runbook

**Version:** 0.1 | **Owner:** On-call rotation | **Review:** after every SEV1/SEV2 and quarterly

## 1. On-call

- Rotation: weekly, minimum two engineers in the rotation before launch.
- Handoff: 30-minute overlap on Monday; handoff note lists open incidents, known issues, and planned changes.
- Response times: SEV1 acknowledge in 15 minutes; SEV2 in 1 hour; SEV3 next business day.
- Escalation: if not acknowledged within the window, page the secondary, then the engineering lead.

## 2. Severity definitions

| Level | Definition | Examples | Communication |
|---|---|---|---|
| SEV1 | Service down, data exposure, active security incident | API unreachable; file served to wrong user; admin account compromised | Status page immediately; internal war room; legal informed |
| SEV2 | Major degradation or legal-risk backlog | Job failure > 15%; DMCA SLA breached; one platform fully down for > 1 hour | Status page; internal channel |
| SEV3 | Minor degradation with workaround | One platform partially degraded; slow resolve | Internal channel |
| SEV4 | Cosmetic or non-urgent | Typo; minor UI glitch | Ticket |

## 3. Incident response steps

1. **Acknowledge** the alert and post in the incident channel: "Investigating [symptom], I am incident lead."
2. **Assess severity** using section 2. Upgrade at any time; downgrade only with incident lead agreement.
3. **Mitigate first.** Restore service before finding root cause. Use the quick actions in section 4.
4. **Communicate** on the status page within 15 minutes for SEV1 and 30 minutes for SEV2, then every 30 minutes until resolved.
5. **Resolve** and confirm with metrics, not just by observation.
6. **Document** the timeline in the incident channel as it happens.
7. **Postmortem** within 5 business days for SEV1 and SEV2 (section 8).

## 4. Quick actions (know these before you need them)

| Situation | Action | Who can do it |
|---|---|---|
| Downloads causing problems | Set `downloads_enabled = false` (feature flag) | Any on-call |
| One platform broken | Set `platform_status` for that platform to `unavailable` | Any on-call |
| Bad deploy | Redeploy previous image SHA | Any on-call with deploy rights |
| Suspected abuse surge | Enable stricter rate limit profile; enable CAPTCHA on job creation | Any on-call |
| Worker compromise suspected | Scale worker service to 0; rotate `STORAGE_WRITE_KEY`; snapshot logs; preserve evidence | Security lead, then on-call |
| Admin account compromise | Revoke sessions in SSO; rotate admin secrets; review audit log | Security lead |
| Data exposure suspected | Stop affected service; preserve logs; notify legal within 1 hour | Incident lead |

## 5. Playbooks

### 5.1 Extractor broken for one platform

**Symptom:** `EXTRACTOR_ERROR` or `PLATFORM_RATE_LIMITED` spike for one platform; regression suite failing.

1. Check `extractor_versions` and recent deploys. Did something change in our worker?
2. Check the platform's status. Is it a platform-wide outage?
3. Run the regression suite for that platform locally against the current yt-dlp version.
4. Check upstream yt-dlp issues for the same breakage (it often has a fix within days).
5. If the fix exists: update yt-dlp, run the regression suite, deploy via normal pipeline (expedited approval for SEV2).
6. If no fix yet: set `platform_status` to `degraded` with a note, and reduce concurrency for that platform to 1.
7. If the failure persists more than 24 hours: set `unavailable` and show the banner. Update the status page.

### 5.2 Egress IP blocked by a platform

**Symptom:** rising `PLATFORM_RATE_LIMITED` across all jobs for one platform; resolve calls failing.

1. Reduce that platform's concurrency to 1.
2. Rotate egress IP (provider-specific; document in private runbook).
3. Enable proxy pool if configured (phase 2 option).
4. If blocks persist, set platform to `degraded` and communicate.

### 5.3 Storage filling up or cleanup lagging

**Symptom:** expired objects older than 20 minutes; storage growth.

1. Check cleanup job logs and last successful run.
2. Run cleanup manually with `--dry-run` first, then without.
3. Check lifecycle rule is active as a safety net.
4. If cleanup fails repeatedly, check storage permissions and API rate limits.

### 5.4 Abuse surge

**Symptom:** job creation spike from few IPs or sessions; cost alert; queue backlog.

1. Confirm pattern in dashboards (IP hash, session, user agent, ASN).
2. Apply temporary block through `rate_limit_overrides` (scope: `ip_hash`, expires in 24 h).
3. If distributed: enable CAPTCHA on job creation and tighten global per-platform concurrency.
4. Record in audit log. Review after 48 hours; remove temporary blocks that are no longer needed.

### 5.5 Database issues

| Symptom | Action |
|---|---|
| Connection exhaustion | Check connection pool settings; restart API pods gradually; check for leaked connections in worker |
| Slow queries | Use `pg_stat_statements`; check missing index; check table bloat |
| Disk near full | Run retention job early; increase disk; investigate growth source |
| Failover | Confirm new primary; verify app reconnects; check replication lag |

### 5.6 Queue backlog

1. Check worker health and autoscaling events.
2. If workers are healthy but slow, check per-platform concurrency; a stuck platform can block shared slots.
3. Pause the stuck platform queue if needed, to free capacity.
4. Scale workers within budget cap.
5. Consider temporarily disabling free-tier downloads if backlog is due to abuse.

### 5.7 Redis down

- API: job creation returns 503; read endpoints work from database.
- Rate limits fail closed for job creation (safer than failing open) and open for resolve reads with stricter caching.
- Restore Redis, then re-enqueue jobs in `queued` state from the database with a reconciliation script.

## 6. Copyright complaint operations

| Task | Frequency | Owner |
|---|---|---|
| Triage new reports | Each business day | Moderator on duty |
| Decide valid notices | Within SLA (document 09) | Moderator; second reviewer for removals of channel-level content |
| Counter-notice forwarding | Within 1 business day of receipt | Legal |
| Transparency report | Every six months | Legal |
| Blocklist review | Monthly | Moderator lead |

**Bulk complaint procedure:** if more than 20 notices arrive in one day, escalate to legal and the incident lead. Consider whether the pattern indicates a coordinated campaign (to check for fraud) or a real rights holder concern.

## 7. Extractor update procedure (routine)

Weekly, on a fixed day:
1. Check yt-dlp release notes and the open issues for our four platforms.
2. Update the pinned version in a branch.
3. Run regression suite locally and in staging.
4. Review results against the gate (document 13, section 4.3).
5. Merge and deploy through the normal pipeline.
6. Record the version in `extractor_versions`.

Emergency update (platform breakage): same steps, expedited review, deployed within 4 hours for SEV2.

## 8. Postmortem template

```
# Postmortem: [title]
Date: [date] | Severity: [SEV] | Duration: [start]–[end] | Incident lead: [name]

## Summary
One paragraph: what happened, who was affected, how long.

## Impact
- Users affected: [number or percent]
- Jobs failed: [number]
- Data exposure: [yes/no; if yes, details and legal status]
- Legal or DMCA deadlines missed: [yes/no]

## Timeline (UTC)
- HH:MM — event
- HH:MM — detection
- HH:MM — mitigation
- HH:MM — resolution

## Root cause
Technical cause, and the conditions that allowed it.

## What went well
## What went poorly
## Where we got lucky

## Action items
| Action | Owner | Due | Ticket |
|---|---|---|---|

Blameless: focus on systems and process, not individuals.
```

## 9. Access and permissions

| Action | Who | Requirement |
|---|---|---|
| Production deploy | Two engineers (author + approver) | MFA |
| Database read-only access | Engineers on rota | Audited, time-bound |
| Database write (manual) | Engineering lead, with ticket | Logged, reviewed |
| Storage access | Automated only | No human console access by default |
| Admin console | Moderators, admins | SSO + MFA, role-based |
| Secret rotation | Security lead | Logged |

## 10. Routine maintenance

| Task | Frequency |
|---|---|
| Extractor update | Weekly |
| Dependency updates | Weekly (automated PRs), review in batch |
| Certificate and domain checks | Monthly |
| Access review | Quarterly |
| DR restore test | Quarterly |
| Tabletop incident exercise | Twice yearly |
| Penetration test | Yearly |
| Legal document review | Quarterly |
| Cost review | Monthly |
| Runbook review | Quarterly |

## 11. Contacts

| Role | Contact |
|---|---|
| Incident lead rota | [pager link] |
| Security lead | [contact] |
| Legal counsel | [contact] |
| Hosting provider support | [account ID, support plan] |
| Status page admin | [contact] |
