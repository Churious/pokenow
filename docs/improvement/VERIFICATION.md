# PokeNow Verification Report

- **Verification date:** 2026-12-09
- **Branch:** `WhAnci/eagleray`
- **Build tool:** Vite 8.3.8 + TypeScript `tsc -b` + Vitest 5.1.0 + Playwright Chromium (`chromium-1255`)

---

## 1. Automated Test & Build Gates

| Check | Command | Result |
|---|---|---|
| Type checking | `npm run typecheck` (`tsc -b`) | **PASS** — 0 errors |
| Unit & Worker tests | `npm test` (`vitest run`) | **PASS** — 16 test files, **254 / 254 tests passed** (up from 106 baseline; zero assertions removed or weakened) |
| Production build + PWA | `npm run build` | **PASS** — built in ~507 ms, 0 Vite config warnings, 36 static HTML pages, PWA precache 80 entries, `bootstrap` chunk 307.35 kB (gzip 94.26 kB — smaller than 317.17 kB baseline due to lazy route chunks) |
| Static HTML & internal link audit | Node dist scanner across all 36 emitted HTML files | **PASS** — 0 broken internal `./` links, 0 `visibility:hidden` cloaking CSS, valid canonicals on all content pages |
| AdSense 404 isolation test | `VITE_ADSENSE_CLIENT=ca-pub-1234567890123456 npm run build` (tested by W5 & W6 + `site-pages.test.ts`) | **PASS** — `index.html` retains verification meta + loader + `ads.txt`, `404.html` contains 0 occurrences of `adsbygoogle` or `google-adsense-account` |

### Test Suite Coverage Summary (16 files, 254 tests)
- `src/lib/scoring.test.ts` (62 tests): DST spring-forward/fall-back countdowns, midnight date rollover, Raid Hour vs Spotlight Hour vs Golden Time estimate separation, active Raid Day/Community Day feed windows, tie-breaker explanations, 14-locale key parity, dataset validation.
- `src/data/hotspotContent.test.ts` (44 tests): All 19 hotspot IDs present, unique overviews, valid `https://` official/transit/civic sources, zero spoofing-tool domains, zero fabricated gym/player counts.
- `worker/report-worker.test.js` (21 tests): Allowlisted `spotId` sync with `HOTSPOTS`, unknown spot rejection (`400`), oversized payload rejection (`413`), daily salted SHA-256 IP hashing (no raw IP stored), burst rate limiting (`429`), `'event'` tag, `'spot-error'` fenced GitHub issue generation.
- `src/data/guides.test.ts` (18 tests): All 5 guide slugs, structure, sources, integrity checks.
- `src/lib/schedule.test.ts` (17 tests): Feed parsing, skipped-week non-fabrication, `feed-empty` vs fallback, real event windows.
- `src/lib/timeline.test.ts` (16 tests): East-to-west wave grouping, DST grouping, local vs UTC events, 24h day window clipping, `isModelOnly: true`.
- `scripts/site-pages.test.ts` (11 tests): All 36 generated pages, canonical/JSON-LD, `noindex` on thin spots & 404, 404 AdSense stripping, sitemap completeness.
- `src/lib/adPlacement.test.ts` (11 tests): Conservative ad placement defaults (`top`/`anchor` off by default), `hasActiveAdSlots`, `privacy.html` storage & network disclosures.
- `src/lib/planner.test.ts` (10 tests), `src/lib/routes.test.ts` (10 tests), `src/lib/tags.test.ts` (10 tests), `src/lib/install.test.ts` (8 tests), `src/lib/adblock.test.ts` (5 tests), `scripts/review-issue.test.mjs` (5 tests), `src/lib/favorites.test.ts` (4 tests), `src/lib/specialEvent.test.ts` (2 tests).

---

## 2. Playwright Multi-Viewport & Functional Browser Verification

Verified against the built production output (`dist/`) served with GitHub Pages clean-URL semantics (`/<path>` → `/<path>.html`, unknown path → HTTP `404` + `404.html`).

### Viewports Tested (5 × 15 routes = 75 checks)
- `390 × 844` (Mobile)
- `375 × 812` (Compact Mobile)
- `768 × 1024` (Tablet)
- `1440 × 900` (Desktop)
- `1920 × 1080` (Wide Desktop)

### Routes Verified
`/`, `/tokyo-harajuku`, `/pier-39`, `/chancay` (non-indexable thin spot), `/hotspots`, `/events`, `/timeline`, `/communities`, `/guides`, `/guides/find-next-raid-hour`, `/methodology`, `/about`, `/contact`, `/privacy.html`, `/nonexistent-spot-xyz` (404).

### Results (Final Pass After Mobile Overflow Fixes)
- **Horizontal overflow (`scrollWidth > innerWidth`):** **0 / 75** (fixed initial 375/390px overflow in Home region-filter bar, `TransparencyNotice` long source links/URLs, and `privacy.html` tables)
- **Runtime page errors (`pageerror`):** **0 / 75**
- **HTTP status mismatches:** **0 / 75** (200 on all 14 valid routes, **404** on `/nonexistent-spot-xyz`)
- **JavaScript disabled checks (8 routes):** **8 / 8 PASS** — visible dark-theme static HTML (`visibility !== 'hidden'`), full editorial/guide/info text (`>200` chars), working internal navigation links
- **Simulated Event Feed Failure (`/events`, `/timeline`):** **PASS** — clearly reports network/upstream failure (distinct from empty calendar), displays `Data & method: Unavailable`, links official Pokémon GO news, renders **0 ads**
- **Simulated Empty Event Feed (`HTTP 200 []` on `/events`):** **PASS** — reports `"No events in the next two weeks. The feed loaded successfully..."`, `Data & method: Live`, renders **0 ads**
- **Static SEO audit:**
  - `sitemap.xml`: 31 indexable URLs (excludes `chancay`, `larissa`, `izmir-bornova` and `404.html`)
  - `404.html`: `noindex` present, `history.replaceState` redirect removed, zero AdSense tags

---

## 3. Visual Screenshot Inspection Summary

Screenshots were directly inspected by the Coordinator across desktop (`1440×900`), mobile (`375×812`, `390×844`), no-JS, 404, and feed failure/empty states:

- **Home (Desktop & Mobile):** Existing dark visual identity preserved; compact `WHY RECOMMENDED` block clearly distinguishes `Local-time estimate only` vs scheduled events and displays `Live player activity: Not available`; zero horizontal scroll on 375px.
- **Tokyo Spot Page (Desktop & Mobile):** 24-hour local window visualization clearly displays peak band, evening band, live scheduled event overlay, visitor-time conversion, and `"Schedule & local-time window model — not measured live player activity"`; full verified Place & Play Guide with external source links and verification date; honest unverified community check-in block.
- **Global Raid Timeline (Desktop & Mobile):** Clean UTC + visitor clock header, event type filters, east-to-west wave cards (`GMT+13` → `GMT-8`) scrolling cleanly inside their own strip without page overflow.
- **Standalone Pages (`/guides`, `/guides/find-next-raid-hour`, `/methodology`, `/about`, `/contact`, `/privacy.html`, `404`):** Cohesive typography, readable contrast, duplicate `/events` heading removed after first visual review, accurate data transparency cards, zero fabricated contact info or operator claims.
- **No-JS Spot Page (`/tokyo-harajuku`):** Immediately visible dark-theme editorial content and full navigation without JavaScript.

---

## 4. Not Executed / Outside Scope
- Live production deployment (`main` push / GitHub Pages deploy / Cloudflare Worker deploy) — intentionally not performed per safety constraints.
- Live AdSense dashboard / CMP / Auto-ads configuration — external account settings cannot be verified from this environment.
- Live ad-serving creative rendering or ad clicking — intentionally avoided per AdSense policy rules.
