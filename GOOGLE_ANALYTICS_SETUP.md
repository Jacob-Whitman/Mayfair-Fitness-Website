# Analytics & Tracking Architecture

## Current Tracking Stack

- **Cloudflare** injects GTM on every page (no hardcoded scripts in code)
- **GTM** handles GA4 pageviews, events, and Google Ads conversion tags
- **GA4** is separated by brand (Giant Fitness and Jersey Girls each have their own property)
- **Google Ads** conversions are centralized in the MCC (Manager Account)
- **No hardcoded Google scripts** exist in application code

## Architecture Overview

```
┌─────────────────────────────────────────────────────────┐
│                    CLOUDFLARE                            │
│                                                         │
│  Injects GTM container per domain/brand:                │
│    giantfitnessclubs.com  →  GTM-GIANT                  │
│    jerseygirlsclubs.com   →  GTM-JG                     │
└────────────────────┬────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────┐
│              GOOGLE TAG MANAGER (GTM)                    │
│                                                         │
│  GTM-GIANT container          GTM-JG container           │
│  ├── GA4 Config tag           ├── GA4 Config tag         │
│  │   (G-XXXXX Giant)          │   (G-XXXXX JG)           │
│  ├── Ads Conversion tag       ├── Ads Conversion tag     │
│  │   (AW-XXXXX / label)       │   (AW-XXXXX / label)     │
│  ├── Remarketing tag          ├── Remarketing tag        │
│  └── Custom event triggers    └── Custom event triggers  │
└────────────────────┬────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────┐
│                  GOOGLE ADS (MCC)                        │
│                                                         │
│  MCC (Manager Account)                                   │
│  ├── Shared conversion actions (page-load based)         │
│  │   └── Thank-you page conversions                     │
│  ├── Giant Fitness sub-account                           │
│  │   └── Uses MCC-level conversions                     │
│  └── Jersey Girls sub-account                            │
│      └── Uses MCC-level conversions                     │
└─────────────────────────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────┐
│                  GOOGLE ANALYTICS 4                       │
│                                                         │
│  Giant Fitness GA4 property   Jersey Girls GA4 property  │
│  (separate data, separate     (separate data, separate   │
│   reporting)                   reporting)                │
└─────────────────────────────────────────────────────────┘
```

## What Lives Where

### MCC (Manager Account) — Shared

| Resource             | Scope  | Notes                                      |
|----------------------|--------|--------------------------------------------|
| Conversion actions   | MCC    | Defined once, used by both sub-accounts    |
| Conversion labels    | MCC    | Labels like `AW-XXXXX/LABEL` live here     |
| Audiences            | MCC    | Can be shared across sub-accounts          |

### Sub-Accounts — Separate

| Resource             | Scope         | Notes                                |
|----------------------|---------------|--------------------------------------|
| Giant Fitness        | Sub-account   | Own campaigns, budgets, ad groups    |
| Jersey Girls         | Sub-account   | Own campaigns, budgets, ad groups    |

Both sub-accounts reference the MCC-level conversion actions. Do **not** create duplicate conversion actions inside the sub-accounts.

### GTM — Separate Containers

| Container   | Domain                   | Injected by       |
|-------------|--------------------------|-------------------|
| `GTM-GIANT` | giantfitnessclubs.com    | Cloudflare         |
| `GTM-JG`    | jerseygirlsclubs.com     | Cloudflare         |

Each container has its own GA4 config tag (pointing to the brand's GA4 property) and its own Ads conversion tags (pointing to the MCC conversion actions).

### GA4 — Separate Properties

| Property          | Brand          | Data              |
|-------------------|----------------|-------------------|
| `G-XXXXX` (Giant) | Giant Fitness  | Giant traffic only |
| `G-XXXXX` (JG)    | Jersey Girls   | JG traffic only    |

## How GTM Is Injected

GTM is injected through **Cloudflare** (via Zaraz or a Cloudflare Worker/snippet), not through application code. This means:

1. The website source code contains **zero** Google tracking scripts.
2. Cloudflare adds the GTM `<script>` tag to every HTML response before it reaches the browser.
3. To change which GTM container is injected, update the Cloudflare dashboard — no code deployment needed.
4. The site works correctly with or without GTM injected (tracking is additive, not functional).

### Why No Hardcoded Scripts

- **Single source of truth:** Cloudflare is the only place that controls GTM injection. No risk of duplicate GTM installs.
- **Clean separation:** Developers work on features; marketers configure tags in GTM. Neither needs to touch the other's domain.
- **Easy to swap:** Changing GTM containers, adding new tags, or disabling tracking entirely requires zero code changes.
- **No build coupling:** Tracking IDs are not baked into the JS bundle. No redeployment needed for tracking changes.

## Conversion Tracking Flow

Conversions are primarily **page-load based** using thank-you pages.

### Flow: Free Guest Pass

```
User fills form → Form submits to API → Success → Redirect to /thank-you-3-day-guest-pass
                                                          │
                                              GTM fires conversion tag
                                              (trigger: Page View matches
                                               /thank-you-3-day-guest-pass)
```

### Flow: Sign Up (Online Join)

```
User clicks "Sign Up" → ABC Fitness opens in new tab
                       → Current tab navigates to /join-thank-you
                                          │
                                GTM fires conversion tag
                                (trigger: Page View matches
                                 /join-thank-you)
```

### Thank-You Pages

| Page                          | Route                        | Trigger for         |
|-------------------------------|------------------------------|---------------------|
| Guest pass confirmation       | `/thank-you-3-day-guest-pass`| Free pass conversion|
| Sign-up confirmation          | `/join-thank-you`            | Join/signup conversion|

### GTM Conversion Tag Setup

In each GTM container, create a **Google Ads Conversion Tracking** tag:

- **Conversion ID:** The `AW-XXXXX` from the MCC
- **Conversion Label:** The label from the MCC conversion action
- **Trigger:** Page View where Page Path equals the thank-you page URL

## Where IDs Belong

| ID Format          | What it is              | Where it lives                          |
|--------------------|-------------------------|-----------------------------------------|
| `GTM-XXXXXXX`     | GTM container ID        | Cloudflare dashboard (injection config) |
| `G-XXXXXXXXXX`    | GA4 measurement ID      | GTM container (GA4 Config tag)          |
| `AW-XXXXXXXXXXX`  | Google Ads account ID   | GTM container (Ads Conversion tag)      |
| Conversion label   | Ads conversion label    | GTM container (Ads Conversion tag)      |

**None of these IDs should appear in the application source code.**

## Custom Events (dataLayer)

The site pushes these events to `window.dataLayer` via the analytics helper in `frontend/src/lib/utils.js`:

| Event                  | When                               | Properties                    |
|------------------------|------------------------------------|-------------------------------|
| `location_search`      | User searches for locations        | `search_query`                |
| `location_select`      | User clicks on a location          | `location_id`, `location_name`|
| `signup_click`         | User clicks a Sign Up button       | `location_id`, `location_name`|
| `free_pass_conversion` | Free guest pass form submitted     | `location_id`, `location_name`|
| `contact_submit`       | Contact form submitted             | —                             |
| `feedback_submit`      | Feedback form submitted            | `category`                    |
| `cancel_submit`        | Cancellation form submitted        | `location_id`                 |

These events can be used as GTM triggers if you need event-based (rather than page-load-based) conversion tracking in the future.

## For New Developers

### How to safely modify tracking

1. **Adding a new conversion:** Create the conversion action in the MCC, then add a conversion tag + trigger in the appropriate GTM container. No code changes.
2. **Adding a new custom event:** Add a call to `analytics.track('event_name', { ... })` in the relevant React component. Then create a matching trigger + tag in GTM.
3. **Adding a new thank-you page:** Create the React page/route, then add a GTM page-view trigger for the new URL path.
4. **Changing GTM containers:** Update the Cloudflare dashboard. No code deployment.
5. **Changing GA4 properties:** Update the GA4 Config tag inside GTM. No code deployment.

### Common mistakes to avoid

| Mistake                                      | Why it's wrong                                              |
|----------------------------------------------|-------------------------------------------------------------|
| Adding `gtag.js` or GTM scripts to `index.html` | Creates duplicate tracking; Cloudflare already injects GTM  |
| Adding tracking IDs to `wrangler.toml` or env vars | Build-time injection was removed; IDs belong in GTM/Cloudflare |
| Creating conversions in sub-accounts instead of MCC | Breaks shared conversion tracking across brands            |
| Using one GA4 property for both brands       | Mixes Giant Fitness and Jersey Girls data                   |
| Using one GTM container for both brands      | Can't configure brand-specific tags/triggers cleanly        |
| Re-enabling `build-with-version.js` tag injection | This system was removed; it would conflict with Cloudflare  |
| Calling `gtag()` directly in React components | Use `analytics.track()` instead; it pushes to `dataLayer` which GTM reads |
| Installing GTM via both Cloudflare and code  | Causes double-counting of all pageviews and events          |

## Configuration Reference

### Cloudflare Dashboard

- **GTM injection:** Configured per domain in Cloudflare (Zaraz or custom snippet). Each brand domain gets its own GTM container.

### GTM Web Interface

- **GA4 tags:** One GA4 Configuration tag per container, pointing to the brand's `G-XXXXXXXXXX` measurement ID.
- **Ads Conversion tags:** Point to the MCC's `AW-XXXXXXXXXXX` conversion ID + label. Triggered by thank-you page URLs.
- **Custom event triggers:** Match on `dataLayer` event names pushed by the site's analytics helper.

### Application Code

- `frontend/src/lib/utils.js` — Analytics helper. Only file that interacts with `dataLayer`.
- `frontend/src/pages/*` — Pages that call `analytics.track()` for specific user actions.
- `frontend/public/index.html` — Clean HTML, no tracking scripts.
