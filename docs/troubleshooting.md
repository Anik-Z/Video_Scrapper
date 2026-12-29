# Troubleshooting

Start here when downloads fail or the status page shows a problem.

## "Video is not parsing" (the link is rejected or the lookup hangs)

When you paste a link, the API asks the worker to run **yt-dlp** against it. yt-dlp reads the page
the platform serves and extracts the title, formats, and download address. Platforms change their
pages often, so yt-dlp needs regular updates. This is the most common cause of "it stopped working".

**Check, in order:**

1. **Status page** (`/status`, or `GET /v1/status`). Look at the Extractor card:
   - *Update needed* means the installed yt-dlp is older than 45 days. Update it (below).
   - *Unknown* means the worker has not reported a version. Confirm the worker is running.
2. **Error code shown on the page.** Each code has a specific meaning:

| Code | Meaning | What to do |
|---|---|---|
| `EXTRACTOR_ERROR` | yt-dlp could not parse the page; Instagram's “empty media response” is not proof that a post is private | Update yt-dlp (below). If the latest release also fails, the platform changed; wait for an upstream fix |
| `PLATFORM_RATE_LIMITED` | The platform is throttling our IP | Wait a few minutes. Reduce `WORKER_CONCURRENCY` |
| `PRIVATE_CONTENT` / `AGE_RESTRICTED` | The video needs sign-in | Expected. Not a bug |
| `GEO_BLOCKED` | The video is region-locked | Expected |
| `NOT_FOUND` | The video was deleted or the link is wrong | Check the link |
| `UNSUPPORTED_URL` | The link is not a single video page | Use a video link, not a profile or playlist |
| `INVALID_URL` | The text is not a valid https link | Copy the full address |
| `INTERNAL_ERROR` | A bug or a dependency failed | Check the worker logs (below) |

3. **Worker logs.** Look for `extractor missing or outdated` (a warning written at startup and
   every 10 minutes) and for `resolve failed` / `download failed` lines. Each line includes the
   error code and a scrubbed detail with URLs removed.

**Update yt-dlp**

- Local development: `yt-dlp -U`, or `pip install -U --break-system-packages yt-dlp`.
- Docker: change `YTDLP_VERSION` in `apps/worker/Dockerfile` to a release that exists, rebuild, and redeploy.
  Confirm the version with `docker run --rm <image> yt-dlp --version`.
- After updating, restart the worker so the status is republished.

**Reproduce outside the app** (isolates the problem to yt-dlp):

```bash
yt-dlp --ignore-config --no-playlist --skip-download --dump-single-json -- "https://www.youtube.com/watch?v=<id>" | head -c 300
```

If this fails too, the problem is yt-dlp or the platform, not the app.

## "The dashboard is broken" (blank page, spinner forever, or status says Down)

- **Blank page or error screen.** Open the browser console. A failed `/v1/...` request usually
  means the API is not reachable from the web app. Check `API_INTERNAL_URL` in `.env` and that
  `npm run dev:api` (or the API container) is running on that port.
- **Status says Database or Queue is Down.** Check Postgres and Redis are running. Run
  `npm run infra:up`, then `npm run db:migrate` if the schema is missing.
- **Status loads but shows "Unknown" for the extractor.** The worker is not running, or it cannot
  execute `YTDLP_PATH`. Start `npm run dev:worker` and check its first log lines.
- **Status page keeps saying "Showing the last known status".** The API stopped responding after
  the first load. Refresh, then check the API terminal for errors.

## "Downloads are paused" (SERVICE_UNAVAILABLE)

Set `DOWNLOADS_ENABLED=true` in the API environment and restart the API.

## Files disappear before I can download them

This is by design. Files are deleted 15 minutes after they are prepared. The countdown on the
download page shows the time left. Start the download again to get a new copy.

## Resetting local state

- History is stored in your browser only. Clear it with **Clear all** on the home page, or remove the
  `vd.history.v1` key from local storage.
- Rate limits are counters in Redis. Reset them with `redis-cli --scan --pattern 'rl:*' | xargs redis-cli del`.
