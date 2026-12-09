# PokeNow Comprehensive Audit (Phase 0)

- **Audit date:** 2026-12-09
- **Repository:** `churious/pokenow` (branch `WhAnci/eagleray`, base commit `27ddbe6`)
- **Live site inspected:** `https://pokenow.cc`
- **Classification legend:**
  - **Verified**: Confirmed directly via repository code, command execution, or live HTTP inspection.
  - **Suspected**: Strongly supported by code/live evidence and official policy docs, pending external confirmation (e.g., Google's internal AdSense review signals).
  - **Unverified**: Cannot be directly inspected from this environment (e.g., private AdSense dashboard settings, Cloudflare Worker runtime secrets, Search Console indexation report).

---

## 1. Executive Summary — Likely Causes of AdSense "Low-value content"

Google AdSense's **Low-value content** / **Valuable inventory** policies (and Google Search's **Thin content**, **Doorway abuse**, and **Helpful content** guidance) evaluate whether a site delivers original, substantive, trustworthy user value rather than thin templated utility pages.

Our audit identified **six major verified deficiencies** that directly contribute to a "Low-value content" evaluation:

1. **Near-empty, CSS-hidden initial HTML on every page (Verified)** — Both `/` and all 19 `/<id>` pages render only 1–4 short lines inside `<div id="root">` wrapped in `.prerender { visibility: hidden; animation: prerender-show 0s 6s forwards }`.
2. **Templated, thin city/hotspot pages (Verified)** — All 19 hotspot pages (`dist/<id>.html`, ~3.3 KB each) share an identical 1-sentence template (`seoIntro(city, spot)`), a live clock, 3 countdowns, a map, and an empty community section. Only 2 of 19 spots (`rose-bowl`, `seville-setas`) even have a one-line `note`.
3. **No standalone crawlable informational or trust pages (Verified)** — Route, Events, Communities, and Guide live behind URL hashes (`#route`, `#events`, `#communities`, `#guide`) on `/`. There are no `/about`, `/methodology`, `/contact`, `/guides`, `/events`, `/timeline`, `/communities`, or `/hotspots` pages.
4. **Empty directory and error/loading states paired with ad slots (Verified)** — `COMMUNITIES` in `src/data/communities.ts` is `[]`, yet `#communities` mounts an `AdBanner`. Similarly, `#events` mounts an `AdBanner` during loading/error states, and `App.tsx` places a top `AdBanner` above the primary content.
5. **Recommendation model transparency & semantic issues (Verified)** — `scoring.ts` maps all 18:00–19:00 local windows to `status: 'raid-hour'` internally every day of the week, conflates Raid Hour and Spotlight Hour in the same `golden` tier, ignores non-18:00 official events in ranking, silently falls back to hardcoded Wed/Thu rules on feed failure, and does not show recommendation rationale or "live player activity: not available" in the UI.
6. **Cooldown / spoofing-adjacent wording & source provenance risks (Verified)** — `hotspots.ts` comments cite GPS-spoofing tool sites for coordinate provenance; `TravelPanel`, `RoutePlanner`, and `en.ts` prominently feature "Soft-banned" recovery instructions and intercontinental 2-hour Raid Hour chaining without clearly separating real-world travel from unofficial game-cooldown estimates.

---

## 2. Detailed Findings by Area

### 2.1 Routing, Static Rendering & Search Engine Crawlability

| # | Finding | Evidence | Status |
|---|---|---|---|
| R-1 | Initial HTML in `scripts/site-pages.ts` contains minimal boilerplate hidden via `.prerender { visibility: hidden; animation: prerender-show 0s 6s forwards }`. | Verified in `scripts/site-pages.ts:91-92,124-155` and live `curl https://pokenow.cc/` & `https://pokenow.cc/tokyo-harajuku`. | **Verified** |
| R-2 | All 19 spot pages have near-identical templated static HTML (~45–60 words) with no unique local access, transit, environment, or sourcing content. | Verified in `scripts/site-pages.ts:134-159` and `src/components/SpotPage.tsx:72-121`. | **Verified** |
| R-3 | Home sections (`#route`, `#events`, `#communities`, `#guide`) are hash-only tabs, not crawlable URLs. No `/about`, `/methodology`, `/contact`, `/guides`, `/timeline`, `/hotspots`, `/events`, `/communities` routes exist. | Verified in `src/App.tsx:59-81` and `src/lib/routes.ts:16-20`. | **Verified** |
| R-4 | `404.html` returns HTTP 404 on GitHub Pages, but includes the full `index.html` template (including `adsbygoogle.js`!) and runs `history.replaceState(null, '', '/')`, turning unknown URLs into silent home loads with AdSense code present. | Verified in `scripts/site-pages.ts:166-178` and live `curl -D - https://pokenow.cc/does-not-exist-audit-check`. | **Verified** |
| R-5 | `sitemap.xml` lists 21 URLs (`/`, 19 spots, `privacy.html`) with no standalone guides, methodology, about, contact, timeline, or events pages. | Verified in `scripts/site-pages.ts:180` and live `https://pokenow.cc/sitemap.xml`. | **Verified** |
| R-6 | `privacy.html` uses absolute `/favicon.svg` (breaks if deployed under subpath), lacks `<link rel="canonical">` and `<meta name="description">`. | Verified in `privacy.html:1-10`. | **Verified** |

### 2.2 Recommendation Engine, Event Data & Time Accuracy

| # | Finding | Evidence | Status |
|---|---|---|---|
| E-1 | `STATUS_BY_TIER` assigns `status: 'raid-hour'` to `tier: 'golden'` on every day of the week, including days without Raid Hour or Spotlight Hour. | Verified in `src/lib/scoring.ts:72-76`. | **Verified** |
| E-2 | Raid Hour and Spotlight Hour share the same `golden` tier and identical priority; `planner.ts` treats every 18:00–19:00 golden window as a "Raid Hour chase". | Verified in `src/lib/scoring.ts:54,66-70` and `src/lib/planner.ts:169-200`. | **Verified** |
| E-3 | `calendarFrom()` only inspects `wallClock(e.start) === '18:00'` and discards actual event start/end times and non-18:00 events (e.g., Community Day 14:00–17:00, Raid Day 14:00–17:00). | Verified in `src/lib/schedule.ts:211-220`. | **Verified** |
| E-4 | Event feed failure vs empty calendar is indistinguishable: `App.tsx:105` passes `undefined` in both cases, silently falling back to hardcoded Wed/Thu rules with no UI indication. | Verified in `src/App.tsx:103-105` and `src/lib/scoring.ts:89-100`. | **Verified** |
| E-5 | Countdowns use local wall-clock subtraction (`WINDOWS.golden.start - sod`), which is off by ±1 hour across DST transitions (explicitly noted in source comments). | Verified in `src/lib/scoring.ts:138-140` and `src/lib/events.ts:22-36`. | **Verified** |
| E-6 | UI (`BestSpot`, `SpotRow`, `SpotPage`) does not explain *why* a spot ranks #1 (tie-breakers, event vs local-time estimate) nor explicitly state that live player activity is not measured. | Verified in `src/components/BestSpot.tsx` and `README.md:8`. | **Verified** |
| E-7 | `useGoEvents.ts` keeps stale cached data silently when a refresh fails, without exposing `stale: true` or last-fetched metadata to the UI. | Verified in `src/hooks/useGoEvents.ts:35-70`. | **Verified** |

### 2.3 Content Quality, Sources & Cooldown / Policy Integrity

| # | Finding | Evidence | Status |
|---|---|---|---|
| C-1 | `src/data/hotspots.ts` coordinate comments reference GPS-spoofing tool sites (`itoolab.com`, `imyfone.com`, `mobikin.com`, `tuneskit.com`, `unictool.com`, `coolmuster.com`). | Verified in `src/data/hotspots.ts:34-235`. | **Verified** |
| C-2 | `src/data/communities.ts` is completely empty (`COMMUNITIES = []`), leaving the Communities tab and spot-page community blocks empty. | Verified in `src/data/communities.ts:38`. | **Verified** |
| C-3 | `TravelPanel`, `RoutePlanner`, `CooldownGuide`, and `en.ts` emphasize "Soft-banned" recovery steps and intercontinental 2-hour Raid Hour chains without clearly noting non-guarantee of account safety or differentiating real travel time from unofficial distance-cooldown estimates. | Verified in `src/components/TravelPanel.tsx`, `src/components/RoutePlanner.tsx`, `src/i18n/locales/en.ts:40-77`. | **Verified** |
| C-4 | Live ScrapedDuck feed (`raw.githubusercontent.com/bigfoott/ScrapedDuck/data/events.min.json`) is reachable and returned 67 events across 15 event types on 2026-12-09. | Verified via live `curl` check. | **Verified** |

### 2.4 AdSense, Privacy & Monetization UX

| # | Finding | Evidence | Status |
|---|---|---|---|
| A-1 | Live `https://pokenow.cc` has `VITE_ADSENSE_CLIENT=pub-7301486406425805`, `<meta name="google-adsense-account">`, `adsbygoogle.js` loader, and valid `/ads.txt`. All 4 manual ad slot env vars (`TOP`, `INFEED`, `ANCHOR`, `SIDEBAR`) are currently `""`. | Verified via live HTML, `/ads.txt`, and compiled `bootstrap-*.js` inspection. | **Verified** |
| A-2 | In code, `App.tsx:163` renders `AdBanner` (`slots.top`) above `BestSpot` / `SpotPage`, pushing primary content down on mobile once slots are configured. | Verified in `src/App.tsx:163`. | **Verified** |
| A-3 | `StickyAnchorAd.tsx` mounts automatically on mobile whenever `VITE_AD_SLOT_ANCHOR` is set, with no default-off switch. | Verified in `src/components/StickyAnchorAd.tsx:37`. | **Verified** |
| A-4 | `AdBanner` is mounted inside `#communities` (empty list) and `#events` (even during loading/error states), violating Google Publisher Policy against ads on screens without publisher content. | Verified in `src/App.tsx:332-354`. | **Verified** |
| A-5 | `SupportNote.tsx` opens a blocking modal `<dialog>` 400ms after load for ad-blocker visitors whenever `VITE_ADSENSE_CLIENT` is configured — even when zero ad slots are active on live `pokenow.cc`! | Verified in `src/components/SupportNote.tsx:31-52` and live config. | **Verified** |
| A-6 | `privacy.html` omits `pokenow:install-note` and `pokenow:tag-vote:*` localStorage keys, omits Worker `/tags` IP rate-limiting, and omits OpenStreetMap map tile requests via Leaflet. | Verified in `privacy.html:28-49` vs `src/lib/install.ts`, `src/lib/tags.ts`, `worker/report-worker.js:329`. | **Verified** |
| A-7 | EEA/UK/Switzerland Google-certified CMP configuration in the AdSense dashboard cannot be inspected from the repo; `privacy.html` claims it is shown, which must be verified by the site owner in AdSense → Privacy & messaging before enabling ads. | Code + `docs/OPERATING.md:18`. | **Unverified** |
| A-8 | Whether AdSense Auto ads are currently toggled on/off in the publisher account cannot be verified from code alone. | Publisher dashboard is external. | **Unverified** |

### 2.5 Community Features, Worker Backend & Technical Maintenance

| # | Finding | Evidence | Status |
|---|---|---|---|
| T-1 | 21 runtime Wrangler/Miniflare SQLite/WAL/SHM files under `worker/.wrangler/state/v3/` are tracked in Git, and `.gitignore` does not ignore `.wrangler/` or `*.sqlite*`. | Verified via `git ls-files worker/` and `.gitignore`. | **Verified** |
| T-2 | `worker/report-worker.js` `/tags` endpoint accepts any arbitrary `spotId` matching `/^[a-z0-9-]{2,50}$/`, has no `Content-Length` limit, has no cross-spot IP burst rate limit, and stores raw client IPs in KV keys (`vote:${ip}:...`). | Verified in `worker/report-worker.js:213,256,317-341`. | **Verified** |
| T-3 | `SpotRow` only passes `tagEntries`/`onVoteTag` to the top 4 spots (`ordered.slice(0, 4)`), and `SpotPage` omits community tags entirely. No sample-size threshold or staleness indicator is shown. | Verified in `src/App.tsx:280-315`, `src/components/SpotPage.tsx`, `src/components/SpotTagBar.tsx`. | **Verified** |
| T-4 | `vite.config.ts` & `scripts/site-pages.ts` trigger Vite 8 native-config warnings for extensionless TS imports; `workbox.navigateFallback: 'index.html'` needs denylist alignment for standalone static pages. | Verified during `npm test` and `npm run build` output. | **Verified** |
| T-5 | All 14 locales pass key-equality tests (`npm test`: 106/106 passing). New UI strings must maintain full 14-locale parity. | Verified via `npm test`. | **Verified** |

---

## 3. Official Policy Distinctions (AdSense vs. Search vs. SEO Best Practices)

- **Google AdSense & Publisher Policies** (mandatory for monetization):
  - *Inventory value / Low-value content*: No ads on screens with little/no original publisher content, templated/replicated pages, error/404 screens, loading/empty states, or screens with more ads than publisher content.
  - *Ad placement & Behavioral policies*: Ads must not interfere with navigation/buttons/maps, must avoid accidental clicks, and sticky ads must remain restrained and never obscure content.
  - *EU User Consent Policy*: Serving personalized ads to EEA, UK, and Switzerland traffic requires a Google-certified CMP integrated with IAB TCF (configured via AdSense Privacy & Messaging or a certified third-party CMP).
- **Google Search Spam Policies** (mandatory for search compliance):
  - *Doorway abuse & Scaled content abuse*: Programmatic city/location pages that differ only by city name/coordinates without distinct local value risk doorway/thin-content demotion.
  - *Cloaking / hidden text*: Static HTML served to crawlers must represent the same core content visible to users (avoiding hidden-only crawler summaries).
- **SEO / UX Best Practices** (recommended, not policy mandates):
  - Standalone crawlable URLs for guides, methodology, timeline, events, about, and contact; accurate `canonical`, `sitemap.xml`, `404.html`, and truthful JSON-LD structured data matching visible page content.
