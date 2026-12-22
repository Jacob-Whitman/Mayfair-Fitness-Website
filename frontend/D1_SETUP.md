# Store leads in Cloudflare D1

All form submissions that collect name, email, or phone are saved to D1 when the `DB` binding is configured:

- **Free pass** – first/last name, email, phone, DOB, sex, location, consents, ABC prospect/guest pass IDs
- **Contact us** – name, email, phone, location, message
- **Feedback** – name, email (optional), location, message, current member (in `extra`)
- **Cancellation** – full name, email, phone, location, membership ID, reason, notes (message + `extra`)

## 1. Create the D1 database

From the **repo root** (or any directory with Wrangler access to your account):

```bash
npx wrangler d1 create jersey-girls-leads
```

Note the **database_id** (UUID) in the output.

## 2. Create the table (remote)

From the **repo root**:

```bash
npx wrangler d1 execute jersey-girls-leads --remote --file=frontend/schema/leads.sql
```

Or if you run from `frontend/`:

```bash
npx wrangler d1 execute jersey-girls-leads --remote --file=./schema/leads.sql
```

## 3. Connect D1 to your Pages project

**Git-based Pages (deploy on push):** You **must** add the binding in the dashboard. Git builds do not read `wrangler.toml` for D1 bindings.

1. Cloudflare Dashboard → **Pages** → your project.
2. **Settings** → **Functions** → **D1 database bindings**.
3. **Add binding**:
   - **Variable name:** `DB`
   - **D1 database:** choose `jersey-girls-leads` (or the DB you created).
4. Save. The next deploy (automatic on push or manual “Retry deployment”) will have `env.DB` set; no code changes needed.

**CLI / wrangler.toml (only if you deploy with `wrangler pages deploy`):**  
If you deploy via the CLI instead of Git, put your database ID in `wrangler.toml` under `[[d1_databases]]` so the binding is applied.

For **local** Pages dev with D1:

```bash
npx wrangler pages dev frontend/build --d1=DB=jersey-girls-leads
```

Create the table locally first:

```bash
npx wrangler d1 execute jersey-girls-leads --local --file=frontend/schema/leads.sql
```

## 4. Existing database (message / extra columns)

If you created the table before `message` and `extra` were added, run once:

```bash
npx wrangler d1 execute jersey-girls-leads --remote --file=frontend/schema/leads_add_message_extra.sql
```

## 5. What gets stored

Each successful form submit inserts one row into `leads` with:  
`source` (free_pass | contact | feedback | cancellation), `first_name`, `last_name`, `email`, `phone`, `location_id`, `message`, `extra` (JSON for form-specific fields), plus free-pass-only columns when applicable.

If D1 is not bound or the insert fails, the API still returns success and emails still send; the failure is only logged.
