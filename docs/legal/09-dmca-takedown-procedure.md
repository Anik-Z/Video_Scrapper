# 09: Copyright Complaint (DMCA) Procedure

> **Internal procedure plus a public-facing policy outline. Counsel must review the designated agent registration and the notice requirements for each jurisdiction.**

**Version:** 0.1 | **Owner:** Legal + Operations | **Response SLA:** see section 5

## 1. Purpose

Set out how we receive, review, and act on copyright complaints, in line with the U.S. Digital Millennium Copyright Act (17 U.S.C. § 512) and comparable laws in other countries (for example, the EU Digital Services Act notice-and-action mechanism).

## 2. Designated agent

- Register a Designated Agent with the U.S. Copyright Office and keep the registration renewed every three years.
- Publish the agent's name, postal address, phone, and email on the `/dmca` page.
- Mailbox: `dmca@[domain]`, monitored during business hours, with an auto-reply containing the ticket reference.

## 3. What a valid notice must include

The public form at `/report` (and `POST /v1/reports`) requires:

1. Name and contact details of the complaining party (name, email, postal address, phone optional).
2. Identification of the copyrighted work claimed to be infringed, or a representative list if many works are involved.
3. Identification of the material that is claimed to be infringing, with enough detail for us to locate it (the URL on our service and/or the source URL).
4. A statement that the complainant has a good-faith belief that the use is not authorized by the copyright owner, its agent, or the law.
5. A statement, under penalty of perjury, that the information is accurate and that the complainant is the owner or authorized to act for the owner.
6. An electronic or physical signature.

Incomplete notices are not rejected silently. We send the reporter a list of missing items and a 7-day window to resubmit.

## 4. Intake workflow

```
Submitted ─▶ Acknowledged (auto email within 1 hour, ticket ref)
          ─▶ Triage (within 1 business day): complete? duplicate? obvious abuse?
          ─▶ Under review (moderator assigned)
          ─▶ Decision:
               ├─ Valid ─▶ Remove media, block source, notify uploader (user), mark actioned
               ├─ Invalid/incomplete ─▶ Reject with reasons, notify reporter
               └─ Disputed ─▶ Counter-notice process (section 7)
```

## 5. Service levels

| Step | Target |
|---|---|
| Automatic acknowledgement | Within 1 hour |
| Triage | Within 1 business day |
| Removal of accessible media after valid notice | Within 1 hour of decision (automated where possible) |
| Blocklist update | Same action as removal |
| Decision on counter-notice | Per statute (typically 10–14 business days after receiving counter-notice) |
| Reporter status email | At each state change |

## 6. Removal and blocking actions

When a notice is valid, the moderator:

1. Finds all objects in storage linked to the source URL hash, the job IDs, and any matching content hash, and deletes them.
2. Sets `jobs.status = expired` for affected jobs and clears `storage_key`.
3. Adds the normalized source URL hash to `blocklist` (scope `source_url`) with reason `DMCA-<ticket>`.
4. Records every step in `report_actions` and `audit_log`.
5. Notifies the user who requested the content (where we have a contact; many requests are anonymous) with a summary of the claim and steps to counter-notify. Reporter identity is not disclosed beyond what the law requires.

**Repeat infringer policy:** three valid notices against the same session or account in 12 months may lead to a block of that session or hashed IP for 90 days. Phase 2 accounts may be terminated permanently.

## 7. Counter-notice

A user may submit a counter-notice containing:

- Their name, address, and phone number;
- Identification of the removed material and its previous location;
- A statement under penalty of perjury that they have a good-faith belief the material was removed by mistake or misidentification;
- Consent to the jurisdiction of their local federal court (or equivalent under local law);
- Signature.

On a valid counter-notice we forward it to the original complainant. If the complainant does not file a court action within the statutory period, we may restore the content. Restoration is recorded in the audit log.

## 8. Abuse of the process

We may reject notices that are:
- Clearly fraudulent or from a non-owner impersonating an owner;
- Targeting content that is clearly public domain or licensed;
- Used to remove criticism, news, commentary, or other lawful content without substance.

Rejections include reasons and are recorded. Repeat abusive filers are reviewed by counsel.

## 9. Records and retention

- Keep notice, decision, and communication records for at least 3 years after the decision.
- Keep counter-notices with the original report.
- Access limited to moderators and legal staff.

## 10. Transparency

Publish an aggregate transparency report every six months with counts of notices received, actioned, rejected, and counter-notices, without personal data. The first report is due six months after launch.

## 11. Training and review

- Moderators complete training on this procedure before handling notices.
- Procedure reviewed annually or when law changes.
- Quarterly sample audit of 20 decisions for consistency.

## 12. Public-facing summary (for `/dmca`)

> We respect the rights of copyright owners. If you believe content accessible through [product name] infringes your copyright, submit a notice using the form below or email our designated agent. We respond to valid notices promptly, removing or disabling access to the reported content and blocking the source. If you believe content was removed by mistake, you can submit a counter-notice. We may terminate access for users who repeatedly infringe. We do not host content publicly; downloads are temporary.
