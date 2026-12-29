# 03: API Specification

**Version:** 0.1 (v1 API) | **Base URL:** `https://api.[domain]/v1` | **Format:** JSON over HTTPS

## 1. General rules

- All endpoints require HTTPS. Plain HTTP redirects to HTTPS.
- Content type: `application/json; charset=utf-8`.
- Times are ISO 8601 UTC.
- IDs are UUID v4.
- Anonymous access for free tier; API keys (`Authorization: Bearer <key>`) are phase 3.
- Every response includes `X-Request-Id`.

### Rate limit headers
Every response includes:
```
RateLimit-Limit: 10
RateLimit-Remaining: 7
RateLimit-Reset: 36000
```

### Error format
```json
{
  "error": {
    "code": "PRIVATE_CONTENT",
    "message": "This video is private, so we can't download it.",
    "request_id": "7f3c2e1a-...",
    "retryable": false
  }
}
```

Error codes are defined in `02-architecture.md`, section 7. HTTP statuses:

| Status | Used for |
|---|---|
| 400 | Invalid input (`INVALID_URL`, `UNSUPPORTED_URL`) |
| 404 | Job or resource not found |
| 409 | Invalid state transition (e.g., download before ready) |
| 410 | Job expired |
| 422 | Content-level failure (`PRIVATE_CONTENT`, `NOT_FOUND`, `AGE_RESTRICTED`, `GEO_BLOCKED`, `TOO_LONG`, `TOO_LARGE`) |
| 429 | Rate limited (`RATE_LIMITED`, `PLATFORM_RATE_LIMITED`) |
| 500 | Internal error |
| 503 | Dependency unavailable |

## 2. Endpoints

### 2.1 `POST /v1/resolve`
Fetch metadata and available formats for a URL. No file is created.

**Request**
```json
{ "url": "https://www.youtube.com/watch?v=XXXXXXXXXXX" }
```

**Response 200** (or 202 with `pending_token` if the lookup exceeds 8 s)
```json
{
  "platform": "youtube",
  "normalized_url": "https://www.youtube.com/watch?v=XXXXXXXXXXX",
  "title": "Example title",
  "duration_seconds": 184,
  "thumbnail_url": "https://...",
  "formats": [
    { "id": "mp4-1080", "type": "video", "container": "mp4", "height": 1080, "estimated_bytes": 48000000 },
    { "id": "mp4-720",  "type": "video", "container": "mp4", "height": 720,  "estimated_bytes": 21000000 },
    { "id": "mp3-192",  "type": "audio", "container": "mp3", "bitrate_kbps": 192, "estimated_bytes": 4400000 }
  ],
  "resolve_id": "a1b2c3..."
}
```

Format IDs are server-defined. The client sends back only these IDs, never raw yt-dlp format strings.
When the optional Instagram fallback is used, `formats` contains only `mp4-source` (the provider's available source quality); that ID is rejected unless it was returned for the matching resolved URL.

**Pending response 202**
```json
{ "status": "pending", "pending_token": "p_9f8e...", "retry_after_seconds": 2 }
```
Poll with `GET /v1/resolve/{pending_token}`.

### 2.2 `POST /v1/jobs`
Create a download job.

**Request**
```json
{
  "url": "https://www.youtube.com/watch?v=XXXXXXXXXXX",
  "format_id": "mp4-720",
  "resolve_id": "a1b2c3..."
}
```

`resolve_id` is optional but recommended; it ensures the format was valid for the resolved item.

**Response 202**
```json
{
  "job_id": "5b0c3f8e-...",
  "status": "queued",
  "created_at": "2026-01-10T10:00:00Z",
  "status_url": "/v1/jobs/5b0c3f8e-..."
}
```

**Errors:** 400 (invalid URL or format), 422 (content error), 429 (limit), 503 (queue unavailable).

### 2.3 `GET /v1/jobs/{job_id}`
Poll job state.

**Response 200**
```json
{
  "job_id": "5b0c3f8e-...",
  "status": "processing",
  "progress_percent": 42,
  "created_at": "...",
  "ready_at": null,
  "expires_at": null,
  "error": null,
  "download_url": null
}
```

When `status` is `ready`:
```json
{
  "status": "ready",
  "progress_percent": 100,
  "ready_at": "2026-01-10T10:00:40Z",
  "expires_at": "2026-01-10T10:15:40Z",
  "download_url": "/v1/jobs/5b0c3f8e-.../download"
}
```

When `status` is `failed`:
```json
{
  "status": "failed",
  "error": { "code": "PRIVATE_CONTENT", "message": "...", "retryable": false }
}
```

**Polling guidance:** poll every 2 s for the first 30 s, then every 4 s. Stop at `ready`, `failed`, `expired`, or `cancelled`.

### 2.4 `GET /v1/jobs/{job_id}/download`
Redirects (302) to a signed object URL valid for 5 minutes.

- Returns 409 if not `ready`.
- Returns 410 if expired.
- Each call issues a fresh signed URL (the link itself is not reusable beyond 5 minutes).
- Response includes `Cache-Control: no-store`.

### 2.5 `DELETE /v1/jobs/{job_id}`
Cancel a queued or processing job, or delete a ready file early. Returns 204.

### 2.6 `POST /v1/reports`
Submit a copyright complaint or abuse report. Public, rate limited (10 per IP per day).

**Request**
```json
{
  "report_type": "copyright",
  "content_url": "https://...",
  "job_id": "optional",
  "reporter": {
    "name": "Jane Doe",
    "email": "jane@example.com",
    "organization": "Example Studio",
    "relationship": "owner",
    "address": "123 Example Street, City, Country"
  },
  "description": "This video is my original work published at ...",
  "good_faith_statement": true,
  "accuracy_statement": true,
  "signature": "Jane Doe"
}
```

**Response 201**
```json
{ "report_id": "rpt_...", "status": "open", "acknowledgement_due_at": "..." }
```

Required fields follow document 09 (DMCA procedure). Missing required fields return 400 with a field list.

### 2.7 `GET /v1/reports/{report_id}`
Reporter checks status using a token emailed at submission. Returns status only, never internal notes.

### 2.8 `GET /v1/health`
Liveness, public. Returns `{ "status": "ok" }`.

### 2.9 `GET /v1/health/ready`
Readiness, public minimal. Returns `{ "status": "ready" }` or 503. Detailed dependency status is on the internal admin endpoint only.

### 2.10 `GET /v1/platforms`
Returns supported platforms and their current health status (`operational`, `degraded`, `unavailable`). Used by the UI to show banners.

```json
{
  "platforms": [
    { "id": "youtube", "name": "YouTube", "status": "operational" },
    { "id": "instagram", "name": "Instagram", "status": "degraded", "note": "Slower than usual" }
  ]
}
```

## 3. Admin endpoints (internal only, SSO-protected, not public)

| Method | Path | Purpose |
|---|---|---|
| GET | `/admin/v1/reports?status=open` | List reports |
| POST | `/admin/v1/reports/{id}/action` | Take action (remove, reject, request more info) |
| POST | `/admin/v1/blocklist` | Add a URL or content hash to blocklist |
| GET | `/admin/v1/jobs/{id}` | Full job details including internal fields |
| POST | `/admin/v1/platforms/{id}/status` | Set platform status banner |

Admin endpoints live on a separate host or path prefix, require SSO plus MFA, and are blocked at the edge from public access.

## 4. Validation rules

| Field | Rule |
|---|---|
| `url` | Max 2,048 characters; HTTPS only; host must match allowlist (document 05, SEC-010); no userinfo component; no IP-literal hosts |
| `format_id` | Must be one of the IDs returned by `resolve` for that URL |
| `description` (report) | 10–5,000 characters |
| `email` (report) | Valid format, max 254 characters |

## 5. Versioning and compatibility

- Path versioning: `/v1`. Breaking changes require `/v2`.
- Additive changes (new optional fields, new error codes) are allowed in v1. Clients must ignore unknown fields.
- Deprecations are announced at least 90 days ahead with a `Deprecation` header.

## 6. Idempotency

`POST /v1/jobs` accepts an `Idempotency-Key` header (UUID). Repeating the same key within 24 hours returns the original response instead of creating a second job. This protects against double-clicks and client retries.
