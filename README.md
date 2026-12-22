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
- `wrangler.toml` — Pages project config (env vars, D1/KV bindings)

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

## Before launch (TODOs)

1. **Confirm business facts** in `frontend/functions/api/[[path]].js`:
   hours (`HOURS_MAYFAIR`), amenities, phone, and the contact email.
2. **Membership pricing** — `frontend/src/pages/MembershipsPage.jsx` currently says
   "call for rates"; add real plans/pricing when available.
3. **Testimonials** — `frontend/src/pages/AboutPage.jsx` has placeholder quotes;
   replace with real member testimonials.
4. **Email (Resend)** — set `RESEND_API_KEY` secret in the Pages project, verify the
   sending domain, and confirm `SENDER_EMAIL` / `CONTACT_EMAIL` in `wrangler.toml`.
   See `EMAIL_ROUTING.md`.
5. **Turnstile** — widget created; site key is set in
   `frontend/src/components/TurnstileWidget.jsx`. Remaining: set
   `TURNSTILE_SECRET_KEY` as a secret on the Pages project once it exists
   (dashboard → Pages → Settings, or
   `wrangler pages secret put TURNSTILE_SECRET_KEY --project-name <name>`).
6. **D1 leads database (optional)** — `wrangler d1 create mayfair-fitness-leads`,
   apply `frontend/schema/`, then uncomment the binding in `wrangler.toml`.
7. **KV rate limiting (optional)** — create a namespace and uncomment the binding.
8. **ABC Fitness (optional)** — if Mayfair uses ABC/M&O for sign-ups, set the real
   club number in `frontend/functions/lib/clubNumbers.js` and the `ABC_*` secrets;
   otherwise the free-pass form still works (email + lead only).
9. **Analytics** — set up a GTM container / GA4 property for this site
   (see `GOOGLE_ANALYTICS_SETUP.md`).
10. **Privacy/Terms** — have the policies in `PrivacyPage.jsx` / `TermsPage.jsx`
    reviewed; they were adapted from the sister sites.
