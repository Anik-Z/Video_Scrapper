# 06: UX Design and Design System

**Version:** 0.1 | **Last reviewed:** [date]

## 1. Design principles

1. **One job per screen.** The primary action is always obvious: paste, choose, download.
2. **Honest about limits.** Say what we can and cannot do, with a specific reason when something fails.
3. **Fast feels trustworthy.** Show progress, never a spinner without context.
4. **Calm, not cluttered.** Ads never compete with the download action.
5. **Accessible by default.** WCAG 2.1 AA is a requirement, not a polish step.

## 2. Target devices and breakpoints

| Name | Width | Notes |
|---|---|---|
| Mobile | 320–599 px | Primary. Design this first. |
| Tablet | 600–1023 px | Two-column layout optional |
| Desktop | 1024 px+ | Max content width 960 px |

Touch targets: minimum 44 × 44 px. Body text: minimum 16 px on mobile.

## 3. Information architecture

```
/                      Home: URL input, supported platforms, how it works
/download/[jobId]      Result page: metadata, format picker, progress, download
/supported             Platform list, status, known limitations
/faq                   Common questions and errors
/report                Copyright and abuse report form
/terms                 Terms of Service
/privacy               Privacy Policy
/acceptable-use        Acceptable Use Policy
/dmca                  Copyright policy and how to file a notice
/contact               Support contact
/pricing               (phase 2) Free vs Pro
/404, /500             Error pages
```

Navigation: minimal header (logo, Supported, FAQ, Pro in phase 2). Footer contains all legal pages.

## 4. Key screens

### 4.1 Home
- Headline: states the job in one line (e.g., "Save public videos from YouTube, Instagram, Facebook, and TikTok").
- Primary element: a single URL input with a "Get video" button. Paste detection auto-submits on valid URL paste (optional, user setting).
- Secondary: a short line on the rule: "Public videos only. Make sure you have the right to download this content."
- Supported platform icons (text labels required, not icons alone).
- Below the fold: three steps (Paste, Choose, Download), FAQ teaser, legal links.

**States**
| State | Behavior |
|---|---|
| Empty | Input focused on load (desktop only) |
| Invalid URL (client check) | Inline message under input, input marked with `aria-invalid` |
| Unsupported platform | Inline message: "We support YouTube, Instagram, Facebook, and TikTok links." |
| Submitting | Button shows loading text; input disabled |

### 4.2 Result page
- Header: thumbnail (max 320 px width on mobile), title (2-line clamp), duration, platform badge.
- Format list: radio group. Video options first (highest quality marked "Best quality"), then audio. Each shows resolution and estimated size.
- Primary button: "Prepare download" (changes to "Download" when ready).
- Progress: linear bar with percent and text status ("Preparing your file…"). Never a bare spinner.
- Ready state: "Your file is ready. Download now. Link expires in 15 minutes" with a visible countdown.
- Expired state: "This file expired. Start again" with the original URL prefilled.
- Report link under the result: "Report this content."

**Result states**

| State | Heading | Body | Action |
|---|---|---|---|
| Resolving | "Checking your link" | Skeleton thumbnail and title | None |
| Choose format | Video title | Format list | Prepare download |
| Processing | "Preparing your file" | Progress bar, percent | Cancel |
| Ready | "Your file is ready" | Expiry countdown | Download |
| Failed | Specific error title (from error code) | Error message, retry hint if retryable | Try another link / Retry |
| Expired | "This file expired" | Explanation | Start again |

### 4.3 Error page
Specific, plain-language messages from `02-architecture.md` section 7. Each error includes one suggested next step. Never blame the user; say what happened.

Example:
> **This video is private**
> We can only download public videos. If you're the owner, make the video public and try again.

### 4.4 Supported platforms page
Table or card list with: platform name, status (operational, degraded, unavailable), a short note on limits. Status is always shown with text, not color alone.

### 4.5 Report form
- Fields follow document 09. Each field has a visible label and help text.
- Confirmation screen shows the ticket reference and says what happens next, including expected response time.

## 5. Ads and monetization placement

- Ads never appear between the format picker and the download button.
- Maximum one ad slot per screen on mobile, below the fold.
- Ads are clearly labelled "Advertisement."
- No interstitials, no auto-playing video ads, no ads that look like download buttons.
- Pro users (phase 2) see no ads.
- Ads are loaded after the page is interactive (no impact on Core Web Vitals targets).

## 6. Design tokens

### 6.1 Colors (light theme)

| Token | Hex | Use |
|---|---|---|
| `color.brand.600` | #2563EB | Primary button, links |
| `color.brand.700` | #1D4ED8 | Primary hover |
| `color.neutral.900` | #111827 | Headings |
| `color.neutral.700` | #374151 | Body text |
| `color.neutral.500` | #6B7280 | Secondary text (4.5:1 on white) |
| `color.neutral.100` | #F3F4F6 | Surfaces |
| `color.neutral.0` | #FFFFFF | Background |
| `color.success.600` | #15803D | Ready state |
| `color.warning.600` | #B45309 | Degraded, expiry warnings |
| `color.danger.600` | #B91C1C | Errors |
| `color.focus` | #1D4ED8, 3 px outline, 2 px offset | Keyboard focus |

Dark theme (phase 2) uses the same tokens with mapped values. Contrast is verified for each.

### 6.2 Typography

| Token | Size / line height | Weight | Use |
|---|---|---|---|
| `type.display` | 36/44 (desktop), 28/36 (mobile) | 700 | Home headline |
| `type.h1` | 28/36, 22/30 mobile | 700 | Page titles |
| `type.h2` | 20/28 | 600 | Section titles |
| `type.body` | 16/24 | 400 | Default text |
| `type.small` | 14/20 | 400 | Help text, metadata |
| `type.label` | 14/20 | 500 | Form labels |

Font: system UI stack (`system-ui, -apple-system, Segoe UI, Roboto, sans-serif`). No web font download at launch, which keeps pages fast.

### 6.3 Spacing, radius, elevation
- Spacing scale (px): 4, 8, 12, 16, 24, 32, 48, 64.
- Radius: 8 px for controls and cards; 12 px for large cards.
- Elevation: one shadow level for cards (`0 1px 2px rgba(0,0,0,.06)`). Avoid heavy shadows.

## 7. Component library

| Component | Variants | States |
|---|---|---|
| Button | primary, secondary, ghost, danger | default, hover, focus, active, disabled, loading |
| TextInput (URL) | default | default, focus, invalid, disabled |
| RadioCard (format) | default | default, selected, disabled, unavailable |
| ProgressBar | determinate, indeterminate (avoid) | default, complete, error |
| Alert | info, success, warning, error | with/without action |
| Badge (platform) | one per platform | neutral |
| Skeleton | card, text line, thumbnail | loading |
| Countdown | expiry | normal, under 2 min (warning), expired |
| Toast | success, error | auto-dismiss 6 s, persistent for errors with action |
| Modal | confirm | focus trapped, Escape closes |
| Footer | standard | none |

## 8. Content and microcopy rules

- Use plain English. Avoid jargon such as "extractor," "format selector," or "yt-dlp."
- Use sentence case for headings and buttons.
- Use "download" for the action and "file" for the output.
- Error messages state what happened and what to do next. Avoid "Oops" and similar filler.
- Never imply the user did something illegal. Use "we can't download this" rather than "you can't download this."
- Legal notice text is short on screen, with a link to the full policy.

## 9. Accessibility (WCAG 2.1 AA)

- All text meets 4.5:1 contrast (3:1 for large text and UI components).
- Full keyboard navigation with a visible focus indicator.
- Form inputs have visible labels (not placeholder-only). Errors are linked with `aria-describedby`.
- Status updates (progress, ready, error) announced via `aria-live="polite"`; errors use `role="alert"` once.
- Progress bar uses `role="progressbar"` with `aria-valuenow`.
- Images have alt text; thumbnails use the video title as alt text, or empty alt if the title is already shown.
- Respect `prefers-reduced-motion`; no autoplay animations.
- Zoom to 200% without loss of content. Test at 320 px wide.
- Skip-to-content link on every page.
- Language attribute set on `<html>`.

## 10. Performance budgets

| Metric | Target |
|---|---|
| Largest Contentful Paint (mobile, 4G) | < 2.5 s |
| Interaction to Next Paint | < 200 ms |
| Cumulative Layout Shift | < 0.1 |
| Initial JavaScript (gzip) on home | < 120 KB |
| Ad scripts | Loaded after interaction ready, excluded from budget measurement |

Design implications: no large hero images, no decorative animation libraries, thumbnails are fetched at the smallest acceptable size.

## 11. Internationalization readiness

- All strings in a message catalog from the start (`en` only at launch).
- Layout tolerates text expansion up to 40%.
- Dates and numbers formatted with `Intl` APIs.
- Right-to-left layout is not in scope for v1 but should not be broken by CSS choices (use logical properties).

## 12. Usability testing plan

| Test | Participants | Tasks | Success criteria |
|---|---|---|---|
| Round 1 (prototype) | 5 | Download a YouTube video; download an audio file | 4 of 5 complete without help; median under 90 s |
| Round 2 (beta build) | 8 mobile users | Download from each platform; recover from a private video error | 7 of 8 complete; error messages understood by 7 of 8 |
| Round 3 (pre-launch) | 5 | Find the report form; understand the rights notice | 4 of 5 find form in under 30 s |

Record sessions with consent. Track task success, time, and verbal confusion points.

## 13. Deliverables from design phase

- [ ] Low-fidelity wireframes for all screens in section 3
- [ ] High-fidelity mobile and desktop designs for home, result, error, and report pages
- [ ] Component library in Figma matching section 7, with tokens exported as JSON
- [ ] Interactive prototype of the core flow
- [ ] Copy deck for all states and errors (aligned with document 02, section 7)
- [ ] Accessibility annotations for each screen
