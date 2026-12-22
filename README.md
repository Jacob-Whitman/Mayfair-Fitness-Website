# Mayfair Fitness Website

Website for **Mayfair Fitness** — mayfairfitnessphiladelphia.com
7416 Frankford Ave, Philadelphia, PA 19136 · (267) 343-4500

Built from the same stack as the Giant Fitness / Jersey Girls sites: React (CRA + craco) +
Tailwind, deployed to **Cloudflare Pages** with Pages Functions serving `/api/*`
(locations, contact / feedback / cancellation forms, free day pass).

## Structure

- `frontend/` — React app (Pages build root)
  - `frontend/public/locations/Mayfair/` — gym photo gallery (served statically)
  - `frontend/functions/` — Cloudflare Pages Functions (`/api/*`)
  - `frontend/src/data/locationGalleryManifest.json` — gallery photo list
- `frontend/wrangler.toml` — Pages project config (env vars, D1/KV bindings);
  lives in the build root so CI and `wrangler pages deploy` both pick it up

## Local development

```bash
cd frontend
npm install --legacy-peer-deps
npm start
```

## Cloudflare Pages build settings

- **Root directory:** `frontend`
- **Build command:** `npm ci --legacy-peer-deps && npm run build`
- **Build output directory:** `build`
- Functions in `frontend/functions/` are picked up automatically for `/api/*`.
- Do **not** set `REACT_APP_BACKEND_URL` (the app uses same-origin `/api`).

## Deployment status (2026-12-22)

Live on Cloudflare Pages as project **`mayfair-fitness-website`** with custom domains
`mayfairfitnessphiladelphia.com` / `www.`. Done so far:

- ✅ **Turnstile** — widget `0x4AAAAAAG8ciiiQvWBtaBdf`, `TURNSTILE_SECRET_KEY` secret set.
- ✅ **D1 leads database** — `mayfair-fitness-leads`
  (`681f406e-007b-4665-b5f7-2234d19cbf65`), schema + quality migration applied,
  bound as `DB` in `frontend/wrangler.toml`.
- ✅ **KV rate limiting** — namespace `mayfair-rate-limit`
  (`464c0882f3ce433a91020e9745a32fce`), bound as `RATE_LIMIT_KV`.
- ✅ **Git integration** — repo connected; pushes to `main` auto-deploy.
- ❌ **ABC Fitness** — intentionally not used for this site; the free-pass form
  captures leads via email + D1 only.

## Before launch (remaining TODOs)

1. **Email (Resend)** — create/verify the sending domain in Resend, add DKIM/SPF in
   Cloudflare DNS, set the `RESEND_API_KEY` secret on the Pages project, and set up
   Cloudflare Email Routing so `info@mayfairfitnessphiladelphia.com` forwards to a
   real mailbox. See `EMAIL_ROUTING.md`. Until then, form emails are skipped
   (leads still land in D1).
2. **Confirm business facts** in `frontend/functions/api/[[path]].js`:
   hours (`HOURS_MAYFAIR`), amenities, phone, and the contact email
   (current values came from Yelp/Fresha listings, unconfirmed by the owner).
3. **Membership pricing** — `frontend/src/pages/MembershipsPage.jsx` currently says
   "call for rates"; add real plans/pricing when available.
4. **Testimonials** — `frontend/src/pages/AboutPage.jsx` has placeholder quotes;
   replace with real member testimonials.
5. **Analytics** — set up a GTM container / GA4 property for this site
   (see `GOOGLE_ANALYTICS_SETUP.md`).
6. **Privacy/Terms** — have the policies in `PrivacyPage.jsx` / `TermsPage.jsx`
   reviewed; they were adapted from the sister sites.
7. **Listings/SEO** — point Google Business Profile, Yelp, etc. at the new domain
   (old mayfair-fitness.com is dead) and submit to Google Search Console.
8. **End-to-end form test** — submit contact/feedback/cancellation/free-pass on the
   live site; confirm Turnstile passes, leads appear in D1, emails arrive.
