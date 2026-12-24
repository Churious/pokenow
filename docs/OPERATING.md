# Operating PokeNow

Notes for running the live site (pokenow.cc). The report Worker has its own guide in [`worker/README.md`](../worker/README.md).

## AdSense setup

AdSense needs the site on its own domain (ads.txt must be served from the domain root), so connect a custom domain first.

0. **Site URL** — set the repository variable `VITE_SITE_URL` (e.g. `https://pokenow.example.com/`) so canonical links and the sitemap use your domain.
1. **Custom domain** — Settings → Pages → Custom domain, then add the DNS records GitHub shows. The build uses relative paths, so no code change is needed.
2. **Repository variables** — Settings → Secrets and variables → Actions → *Variables*:
   - `VITE_ADSENSE_CLIENT` = `ca-pub-…` (your publisher id)
   - after approval, the ad unit ids: `VITE_AD_SLOT_TOP`, `VITE_AD_SLOT_INFEED`, `VITE_AD_SLOT_ANCHOR` (mobile 300×50), `VITE_AD_SLOT_SIDEBAR` (desktop 300×250), `VITE_AD_INFEED_LAYOUT_KEY`
   - the placement opt-ins below (only the two intrusive formats need one).
3. **Redeploy** (push to `main` or run the workflow). With `VITE_ADSENSE_CLIENT` set, the build automatically:
   - adds `<meta name="google-adsense-account">` and the AdSense loader to every app page,
   - publishes `/ads.txt` with your publisher line,
   - strips those two AdSense tags from the generated `404.html` (no ads on error pages).
4. **Apply in AdSense** with the custom domain. `privacy.html` covers the required cookie/ads disclosures.
5. **Consent** — before serving ads, turn on a Google-certified consent message (AdSense → Privacy & messaging) for EEA/UK/Swiss visitors.

Without `VITE_ADSENSE_CLIENT` (or without a slot id), no ad code is loaded and no ad container is rendered at all — dev builds and forks stay ad-free. A publisher id with **no active slot** also stays silent: no ad request, no ad-blocker note.

### Placement flags (conservative by default)

Every slot is switched on by a slot id **and** a placement flag. The two formats that push content down or cover the screen are opt-in:

| Placement | Flag (default) | Where | Notes |
| --- | --- | --- | --- |
| `inFeed` | `VITE_AD_INFEED_ENABLED` (on when a slot is set) | Between spot rows, on the route/events/communities tabs | In-feed unit, needs `VITE_AD_INFEED_LAYOUT_KEY`. |
| `sidebar` | `VITE_AD_SIDEBAR_ENABLED` (on when a slot is set) | Desktop sidebar ≥1024px | 300×250, the only sticky unit on desktop. |
| `top` | `VITE_AD_TOP_ENABLED=false` | Above the hero | AdSense discourages ads that push primary content below the fold. Turn on deliberately, not by accident. |
| `anchor` | `VITE_AD_ANCHOR_ENABLED=false` | Bottom of phones <768px | 300×50 sticky bar with its own close button. |

Flag values are read strictly: only the string `true` enables `top`/`anchor`; only `false` disables `in-feed`/`sidebar`. Anything else keeps the default. `CONFIG.adsense.placements` holds the result and `hasActiveAdSlots()` decides whether the site behaves as ad-supported at all (loader checks, ad-blocker note).

### Content guards

`AdBanner` and `StickyAnchorAd` take an `eligible` prop. Pass `eligible={false}` on loading, empty, error, thin and not-found screens so no ad is requested and no space is reserved:

- `#events` while the feed is loading or failed,
- `#communities` with no listings,
- any page with no real content (404, an empty search/filter result).

### Pre-resubmission checklist

Before asking AdSense to re-review the site:

- [ ] `VITE_ADSENSE_CLIENT` set; `/ads.txt` served from the domain root and readable (`google.com, pub-…, DIRECT, f08c47fec0942fa0`).
- [ ] `<meta name="google-adsense-account">` and the loader present on real pages and **absent** from `404.html` (check the built `dist/404.html`).
- [ ] **Auto ads → Anchor ads and vignette overlays turned OFF** while the mobile anchor is enabled (one sticky unit at a time).
- [ ] `VITE_AD_TOP_ENABLED` left off unless you have re-measured the layout; top banners push the hero down.
- [ ] No ad unit renders on loading, empty or error states (open the Events tab offline and check).
- [ ] EEA/UK/Switzerland: a Google-certified CMP message is published in AdSense → Privacy & messaging and appears in an incognito window from an EU IP.
- [ ] `privacy.html` is current (date, all storage keys, OpenStreetMap, Worker `/tags`).
- [ ] Exactly one sticky unit is visible at any breakpoint.
- [ ] `npm run build` output contains no ad code on the 404 page and no hidden slots.

### Notes

- Exactly one sticky unit is ever mounted: the **300×50** bottom anchor below 768px, the **300×250** sidebar unit from 1024px. Breakpoint-specific units are mounted only when visible (AdSense errors on hidden slots), and the anchor is off unless opted in.
- The sticky anchor uses a fixed **300×50** unit, pinned to the bottom edge on mobile only. AdSense allows only **one sticky ad visible at a time**, so don't also enable Auto ads → Anchor ads while this component is in use.
- In-feed units need the `data-ad-layout-key` from your AdSense code snippet.
- In-content units are labelled "Advertisement" and framed with a hairline rule, with reserved height so an ad never looks like a spot row or shifts the page after load.
- PokeNow doesn't provide or endorse location-changing tools; keep wording that way to stay within Google Publisher Policies.

## Support link (optional)

Set the repository variable `VITE_SPONSOR_URL` (https only, e.g. `https://github.com/sponsors/WhAnci` once that
profile is approved and public) and redeploy: the footer gains a "Sponsor PokeNow" link in every language. Without the
variable nothing is shown. To also get GitHub's **Sponsor** button on the repository page, add `.github/FUNDING.yml`
with `github: [WhAnci]` after the profile is live.

## Analytics (optional)

Set one repository variable to count page views without cookies: `VITE_CF_ANALYTICS_TOKEN` (Cloudflare Web Analytics) or `VITE_GOATCOUNTER_CODE` (GoatCounter; its hosted free tier is for non-commercial sites).

## PWA / static pages

The service worker (`vite-plugin-pwa`) precaches the app shell and generated `.html` pages. Its `navigateFallbackDenylist` keeps standalone files out of the SPA fallback: `/privacy`, `/ads.txt`, `/sitemap.xml`, `/robots.txt`, `/naver*.html`, `/404.html`, and the info pages (`/hotspots`, `/events`, `/timeline`, `/communities`, `/guides`, `/methodology`, `/about`, `/contact`). When you add another top-level static page, add its path there too — otherwise a navigation to it would be answered with the app shell on repeat visits.
