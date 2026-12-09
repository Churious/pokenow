# AdSense & Search Quality Remediation Plan

> **Important:** Compliance improvements reduce policy risk and raise user value, but no code change can guarantee Google AdSense approval or search ranking outcomes.

## 1. Policy Mapping (AdSense vs. Google Search vs. UX)

| Issue Area | Governing Policy | Current Gap (Verified) | Remediation Action |
|---|---|---|---|
| Thin / templated hotspot pages | AdSense *Valuable inventory / Low-value content*; Search *Doorway / Thin content* | 19 spot pages share 1-sentence boilerplate with ~50 words in static HTML and no local editorial value | Add verifiable per-spot editorial content (`overview`, transit, access, local play environment, event history, sources, verification date) for all 19 spots; mark 3 lower-documentation spots (`chancay`, `larissa`, `izmir-bornova`) `noindex, follow` and exclude from `sitemap.xml` until deeper verified sources exist |
| Hidden initial HTML / no-JS gap | Search *Cloaking / crawlability*; AdSense crawler comprehension | `.prerender { visibility: hidden; animation: 6s }` hides short crawler-only summary | Emit genuine, visible, substantive static HTML matching React-rendered core content and real internal navigation links on every route |
| Missing standalone info/trust pages | AdSense *Site navigation & trustworthiness* | Hash-only tabs; no `/about`, `/methodology`, `/contact`, `/guides`, `/timeline`, `/events`, `/hotspots`, `/communities` | Build dedicated static + interactive pages with real substance, honest limitations, and working feedback channels |
| Ads above primary content & sticky anchor | AdSense *Ad placement & Behavioral policies* | `AdBanner` (`slots.top`) above `BestSpot`/`SpotPage`; `StickyAnchorAd` enabled automatically when slot env var exists | Default `VITE_AD_TOP_ENABLED=false` and `VITE_AD_ANCHOR_ENABLED=false`; keep minimal, well-separated in-content/sidebar slots configurable via env vars |
| Ads on empty, loading, error, or 404 screens | AdSense *Valuable inventory* (no ads on screens without publisher content) | Ads mounted on empty `#communities`, loading/error `#events`, and `adsbygoogle.js` loaded on `404.html` | Add `eligible` guard on `AdBanner` (never mount on empty/loading/error/thin/404 views); strip AdSense script from `404.html` |
| Aggressive ad-block modal | UX / Publisher trust | `SupportNote` pops a blocking `<dialog>` 400ms after load even when zero ad slots are active on `pokenow.cc` | Only show an unobtrusive inline dismissible note when active ad slots are actually configured and enabled |
| Privacy & Consent accuracy | Google *EU User Consent Policy* (EEA/UK/Switzerland CMP) & privacy accuracy | `privacy.html` omits `pokenow:install-note`, `pokenow:tag-vote:*`, Worker `/tags`, and OSM tiles | Update `privacy.html` to accurately match all browser storage and network requests; document required AdSense Privacy & Messaging CMP check for operator |
| Cooldown / ToS perception | Publisher content safety & user trust | Prominent "Soft-banned" recovery instructions and intercontinental hopping language | Reframe around transparent unofficial community estimates, distinguish real-world travel time from distance cooldown estimates, add clear non-guarantee / ToS wording while preserving existing data compatibility |

## 2. Preserved AdSense Verification Assets

The following official publisher identification assets remain untouched when `VITE_ADSENSE_CLIENT` is configured:
- `/ads.txt` (`google.com, pub-..., DIRECT, f08c47fec0942fa0`)
- `<meta name="google-adsense-account" content="ca-pub-..." />` on valid content pages
- `adsbygoogle.js` loader script on valid content pages (excluded from `404.html`)
- `public/naver141a28b409bf258525390d10f067327d.html` and Naver verification meta tag
