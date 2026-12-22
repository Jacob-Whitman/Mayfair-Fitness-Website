# Cloudflare Pages Functions – API Backend

The API is implemented as a **Pages Function** so it deploys with your site. No separate backend server.

## Why /locations might appear blank

Cloudflare looks for the **`functions`** folder at the **root of your Pages project** (the Root directory you set in the dashboard). If you set **Root directory** to **`frontend`**, then the project root is the `frontend/` folder, and `functions` must be **inside** it: **`frontend/functions/`**. If `functions` was only at the repo root, Pages never runs it, so `/api/locations` returns 404 and the locations page stays blank.

Use the settings below so the Function runs and `/api/*` works.

## What you need to change

### 1. Project layout (already done)

- **`frontend/functions/api/[[path]].js`** – catch-all handler for all `/api/*` routes (locations, health, cms, contact, feedback, cancellation).
- **`frontend/public/_routes.json`** – limits Function invocations to `/api/*` so static assets stay free.

### 2. Deploy settings (Cloudflare dashboard)

Set these so the project root is `frontend/` and Pages finds the functions:

- **Root directory:** `frontend`
- **Build command:**  
  `npm ci --legacy-peer-deps && npm run build`
- **Build output directory:**  
  `build`
- **User deploy command:** Leave this **empty** (or remove it if set)

**Important:** For Git-based deployments (recommended), you don't need a custom deploy command. Cloudflare Pages automatically deploys when you push to your connected branch. If you have a "User deploy command" set to `npx wrangler deploy`, remove it or change it to `npx wrangler pages deploy` (though Git deployments don't need it).

The build runs from `frontend/`, outputs to `frontend/build/`, and Pages uses `frontend/functions/` for the API.

### 3. Do **not** set `REACT_APP_BACKEND_URL`

For Pages, the frontend should call the **same origin** (your Pages URL). The app already falls back to `/api` when `REACT_APP_BACKEND_URL` is unset, so:

- **Production (Pages):** leave `REACT_APP_BACKEND_URL` **unset** in the Pages build env. Requests go to `https://your-site.pages.dev/api/...` and are handled by the Function.
- **Local (Python backend):** keep using `REACT_APP_BACKEND_URL=http://localhost:8000` in `frontend/.env` if you run the Python API locally.

### 4. Required: env vars for forms (Resend)

To send contact/feedback/cancellation emails from the Function, set these in the Pages project:

**Settings → Environment variables** (Production and/or Preview):

| Variable           | Description                          | Example                          | Type    |
|--------------------|--------------------------------------|----------------------------------|---------|
| `RESEND_API_KEY`   | Resend API key (keep secret)         | `re_...`                         | Secret  |
| `SENDER_EMAIL`     | From address (must be verified)       | `noreply@yourdomain.com`         | Variable|
| `CONTACT_EMAIL`    | Recipient for contact form & feedback | `contact@giantfitnessclubs.com`  | Variable|

**Important:** 
- Set `RESEND_API_KEY` as a **Secret** (encrypted, not visible in logs)
- Set the email addresses as regular **Variables**
- These must be configured in the Cloudflare Pages dashboard for Git-based deployments
- If these are not set, the forms still return success but no email is sent

### 5. Data: no MongoDB required for locations

Locations are **embedded** in the Function (same 5 sample locations as the Python seed). So:

- **Locations** – work immediately; no database.
- **Homepage CMS** – returns a default object; no database.
- **Contact / feedback / cancellation** – only send email (via Resend) if env vars are set; no DB storage.

To use a real database later you’d need to plug in MongoDB Atlas Data API or another HTTP-friendly store and change the Function code.

## API endpoints (same as Python backend)

| Method | Path                      | Description                |
|--------|---------------------------|----------------------------|
| GET    | `/api/health`             | Health check               |
| GET    | `/api/locations`          | All locations              |
| GET    | `/api/locations/nearest`  | Nearest (query: `lat`, `lng`, `limit`) |
| GET    | `/api/locations/search`   | Search (query: `query`)    |
| GET    | `/api/locations/:id`      | One location               |
| GET    | `/api/cms/homepage`       | Homepage content           |
| POST   | `/api/contact`            | Contact form              |
| POST   | `/api/feedback`           | Feedback form              |
| POST   | `/api/cancellation`       | Cancellation form          |
| POST   | `/api/free-pass`          | 1-day free pass (ABC/M&O)  |
| POST   | `/api/seed`               | No-op (returns message)    |

---

## 1-Day Free Pass (ABC/M&O)

The free-pass form is handled by a dedicated Function that validates input, applies bot protection (honeypot + optional rate limiting), and calls the ABC/M&O API to create a prospect and a 1-day guest pass.

### Cloudflare environment variables

- **`ABC_BASE_URL`** is set in `wrangler.toml` (default `https://api.abcfitness.com`). Override in the Pages dashboard per environment if needed.
- Set these in **Settings → Environment variables** (Production and/or Preview) for the free-pass API to work:

| Variable         | Description                    | Example              | Type   |
|------------------|--------------------------------|----------------------|--------|
| `ABC_APP_ID`     | ABC application ID            | (from ABC)           | Secret |
| `ABC_APP_KEY`    | ABC application key           | (from ABC)           | Secret |
| `RATE_LIMIT_KV`  | (Optional) KV namespace for rate limiting | Bind in Workers & Pages → KV | Binding |

- **Required for ABC:** `ABC_APP_ID` and `ABC_APP_KEY` must be set (or the endpoint returns 502 with a friendly error). `ABC_BASE_URL` comes from `wrangler.toml` unless overridden in the dashboard.
- **Rate limiting:** If `RATE_LIMIT_KV` is bound, the endpoint allows 5 requests per IP per minute. Without KV, no cross-request rate limit is applied.

### Test locally

1. From the **frontend** directory, run the app and the Pages dev server so `/api/*` is handled by Functions:
   ```bash
   cd frontend
   npx wrangler pages dev build --compatibility-date=2024-01-01
   ```
   (Build the React app first with `npm run build` so `build` exists.)

2. Or run the React dev server and point it at a deployed or local API:
   - Set `REACT_APP_BACKEND_URL` to your local or staging API base (e.g. `http://localhost:8788`) if you're running Functions separately.

3. For local Function secrets, create a `.dev.vars` file in the project root (do not commit it). `ABC_BASE_URL` is already in `wrangler.toml`; put only secrets here:
   ```
   ABC_APP_ID=your-app-id
   ABC_APP_KEY=your-app-key
   ```

### Verify in ABC/M&O

After a successful submission:

1. Log in to the ABC/M&O dashboard (or equivalent).
2. Confirm a **prospect** was created/updated with the submitted name, email, phone, and club.
3. Confirm a **1-day guest pass** was created and linked to that prospect for the selected club.

The API response includes `prospectId` and `guestPassId` when the ABC API returns them; you can use these IDs to look up the records.

### Code layout

- **Frontend:** `frontend/src/pages/FreePassPage.jsx` – form UI, submit via `fetch('/api/free-pass', …)`.
- **Backend:** `frontend/functions/api/free-pass.js` – POST handler, rate limit, validation, ABC calls.
- **Shared lib:** `frontend/functions/lib/validate.js` (validation + normalization), `frontend/functions/lib/abcClient.js` (prospect + guest pass API calls), `frontend/functions/lib/clubNumbers.js` (location ID → club number map).

### Club locations dropdown

Club numbers are defined in `frontend/functions/lib/clubNumbers.js` (`LOCATION_TO_CLUB_NUMBER`). The dropdown is populated from `GET /api/locations`; only location IDs that exist in `clubNumbers.js` are accepted by the free-pass endpoint. To add or change clubs, update `clubNumbers.js` and ensure those location IDs are returned by `/api/locations`.

---

## Summary

1. Deploy with **build output directory** = `frontend/build`, **root** = repo root.  
2. Do **not** set `REACT_APP_BACKEND_URL` for the Pages build.  
3. Optionally set Resend-related env vars for form emails.  
4. No MongoDB or other backend required for the locations page to work.
