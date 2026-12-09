# PokeNow Improvement Implementation Plan

## 1. Architecture Goals

Preserve PokeNow's core stack (**React 19 + TypeScript + Vite 8 + Tailwind 4 + Leaflet + PWA + Cloudflare Worker + GitHub Pages**), dark typography-driven identity (`Archivo Variable`, `#0b1120` night, `#121b30` deck, `#f5a524` gold, `#3cc796` peak, `#f06a2b` hot), 14-locale i18n, and all existing URLs and `localStorage` keys — while transforming PokeNow into a transparent, verifiable, genuinely useful global Pokémon GO event & hotspot platform.

## 2. Shared Data Contracts (Coordinator-Controlled)

Added backward-compatibly in `src/types/index.ts` before launching workers:

- `SourceReference`: verified external reference (`official | transit | civic | community | reference`)
- `DataTransparency`: unified source/status/freshness/methodology/limitations contract
- `ScheduledEventWindow`: actual feed event start/end window (`raid-hour | spotlight | community-day | raid-day | event`)
- `RecommendationReason`: explicit reason, data basis (`event-schedule | local-time-estimate | schedule-plus-estimate`), tie-breaker, and `liveActivityAvailable: false`
- `HotspotEditorialContent`: verified per-hotspot editorial profile with `indexable: boolean`
- `GuideArticle`: structured original guide content
- `PageRoute`: discriminated union for all standalone URLs + legacy hash/spot compatibility

## 3. Target URL Architecture (Static HTML + SPA Hydration)

All routes preserve relative `./` links for GitHub Pages and custom domain compatibility:

```text
/                         Home (BestSpot + recommendation rationale + tabs + desktop sidebar)
/hotspots                 Full searchable/filterable Hotspot Directory with editorial previews
/<hotspot-id>             Dedicated Hotspot page (editorial guide + 24h window bar + community reports + map)
/events                   Standalone Global Event Schedule & current raid bosses
/timeline                 Standalone Global Raid & Event Timeline (UTC + local + hotspot wave view)
/communities              Standalone Community Directory + Campfire/local discovery guidance
/guides                   Guides index + 5 original practical guides (/guides/<slug> via query/path or standalone HTML)
/methodology              Ranking model, data sources, event vs estimate distinction, limitations
/about                    Project purpose, unofficial status, PolyForm Noncommercial license, GitHub
/contact                  Working feedback, error reporting (Worker + GitHub Issues), no fake emails
/privacy.html             Updated accurate Privacy Policy (all localStorage keys, Worker tags, OSM tiles, CMP)
/404.html                 True 404 page (noindex, NO AdSense loader, helpful links, no URL rewrite)
```

Note on `/guides/<slug>` and GitHub Pages relative paths (`base: './'`):
- Because `vite.config.ts` uses `base: './'`, top-level HTML files (`/guides.html`, `/guide-<slug>.html` or `/guides.html#<slug>`) keep `./assets/...` working cleanly without broken nested relative asset paths!
- To support clean `/guides` AND `/guides/<slug>` if desired while keeping `base: './'` rock-solid on both `pokenow.cc` and `/pokenow/`: we emit top-level static pages (`hotspots.html`, `events.html`, `timeline.html`, `communities.html`, `guides.html`, `methodology.html`, `about.html`, `contact.html`) AND emit `/guides/<slug>` with `<base href="../">` OR top-level `guide-<slug>.html` / `/guides#<slug>`. Even cleaner: keep top-level static files (`hotspots.html`, `events.html`, `timeline.html`, `communities.html`, `guides.html`, `methodology.html`, `about.html`, `contact.html`) and support `/guides/<slug>` by placing `<base href="../" />` in `guides/<slug>.html`! Let's verify every generated page's asset links with an automated test and Playwright!

## 4. Worker Allocation & Dependency Plan

All implementation workers run via **Orca Orchestration** (`orca orchestration worker-start`) in isolated Git worktrees using:
- **Agent runtime:** `opencode`
- **Model:** `opencode-go/deepseek-v4.1-flash` (verified via `orca agent models --agent opencode --json` as the canonical provider ID for `opencode-go/DeepSeek V4.1 Flash 1017`; the literal string `opencode-go/deepseek-v4.1-flash-1017` returns `provider.no-route`).

### Wave 1 (4 Parallel Workers — Strictly Disjoint Files)

| Task | Worker | Worktree | Scope |
|---|---|---|---|
| T1 | Worker 01 (`w1-engine`) | `w1-engine` | `scoring.ts`, `schedule.ts`, `events.ts`, `time.ts`, `planner.ts`, `transparency.ts`, `useGoEvents.ts` + tests |
| T2 | Worker 02 (`w2-content`) | `w2-content` | `hotspotContent.ts`, `guides.ts`, `CONTENT_SOURCES.md` + tests |
| T3 | Worker 03 (`w3-visuals`) | `w3-visuals` | `timeline.ts`, `GlobalTimeline.tsx`, `HotspotWindowBar.tsx`, `TransparencyNotice.tsx` + tests |
| T4 | Worker 04 (`w4-worker`) | `w4-worker` | `worker/report-worker.js`, `worker/report-worker.test.js`, `worker/README.md`, `tags.ts`, `useSpotTags.ts`, `SpotTagBar.tsx` + tests |

### Wave 2 (After Wave 1 Merge & Review — 2 Parallel Workers + i18n/App Integration)

| Task | Worker | Worktree | Scope |
|---|---|---|---|
| T5 | Worker 05 (`w5-pages-seo`) | `w5-pages-seo` | `routes.ts`, `site-pages.ts`, `InfoPages.tsx`, `SpotPage.tsx`, `BestSpot.tsx`, `StatusBadge.tsx`, `CooldownGuide.tsx`, `TravelPanel.tsx`, `RoutePlanner.tsx`, `HowItWorks.tsx` + tests |
| T6 | Worker 06 (`w6-adsense-ux`) | `w6-adsense-ux` | `config.ts`, `AdBanner.tsx`, `StickyAnchorAd.tsx`, `SupportNote.tsx`, `Footer.tsx`, `ReportDialog.tsx`, `EventSchedule.tsx`, `privacy.html`, `vite.config.ts`, `.env.example`, `.gitignore`, `docs/OPERATING.md` |

### Wave 3 (Integration, i18n Parity & Verification)

| Task | Owner | Scope |
|---|---|---|
| T7 | Coordinator + OpenCode i18n worker (`w7-i18n`) | Wire `src/App.tsx` cleanly across all routes/components; sync `src/i18n/types.ts` and all 14 locale files so `npm test` key-equality passes with natural translations |
| T8 | Coordinator | Automated checks (`typecheck`, `test`, `build`, static HTML/sitemap/canonical/link validation) + Playwright visual verification across 5 viewports + no-JS + failure/empty/404 states + screenshot review + `VERIFICATION.md` + `FINAL_REPORT.md` |
