/**
 * Lead-quality gate for free-pass form submissions.
 *
 * assessLeadQuality() runs after input validation, before D1 insert / ABC / email.
 * It never throws — all D1 errors are caught and logged so the main flow is never blocked.
 *
 * Returns { qualified: boolean, flags: string[] }
 *   qualified: true  → clean lead; fire Google Ads conversion
 *   qualified: false → suspicious; suppress Google Ads conversion and log reason
 */

/** Returns a SQLite-compatible datetime string (YYYY-MM-DD HH:MM:SS) in Eastern Time (ET). */
function eastTime(date) {
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/New_York',
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
    hour12: false,
  });
  const p = Object.fromEntries(fmt.formatToParts(date).map(({ type, value }) => [type, value]));
  return `${p.year}-${p.month}-${p.day} ${p.hour}:${p.minute}:${p.second}`;
}

/** All possible flag identifiers. */
export const FLAG = {
  HONEYPOT:         'honeypot',         // hidden honeypot field was filled (bot/script indicator)
  FAST_SUBMIT:      'fast_submit',      // form submitted faster than a human can realistically fill it
  DUPLICATE_EMAIL:  'duplicate_email',  // same email already submitted a free pass recently
  DUPLICATE_GCLID:  'duplicate_gclid',  // same Google click ID reused across multiple submissions
  LOCATION_SPIKE:   'location_spike',   // location is receiving an abnormal volume of submissions today
  SUSPICIOUS_PHONE: 'suspicious_phone', // phone number matches an obviously fake pattern
  FOREIGN_ORIGIN:   'foreign_origin',   // request originated from a country outside the US
};

/**
 * Countries known to be sources of click-farm activity against these forms.
 * Checked against Cloudflare's cf.country (ISO 3166-1 Alpha-2).
 */
export const FOREIGN_ORIGIN_COUNTRIES = new Set(['IN', 'BD', 'NP']);

/**
 * Returns true if the request country should be flagged as foreign origin.
 * Safe to call with null/undefined — returns false.
 */
export function isForeignOrigin(country) {
  return typeof country === 'string' && FOREIGN_ORIGIN_COUNTRIES.has(country);
}

/** A real user needs at least this many ms to read and fill the form. */
export const FAST_SUBMIT_MS = 5_000;

/** Hours in which the same email counts as a duplicate. */
export const EMAIL_WINDOW_HOURS = 24;

/** Hours in which the same GCLID counts as a duplicate. */
export const GCLID_WINDOW_HOURS = 72;

/** Rolling window for location-volume tracking. */
export const SPIKE_WINDOW_HOURS = 24;

/**
 * Submissions from one location in SPIKE_WINDOW_HOURS that triggers the spike flag.
 * Normal busy day ≈ 5–10; a click-farm spike is typically 20+.
 */
export const SPIKE_THRESHOLD = 20;

/**
 * Returns true when the normalized 10-digit US phone looks obviously fake:
 *   • All same digit  (e.g. 2222222222, 5555555555)
 *   • 555-01xx range  (NANP reserved fictional block, e.g. 800-555-0199)
 */
export function isSuspiciousPhone(phone) {
  if (!phone || phone.length !== 10) return false;
  if (/^(\d)\1{9}$/.test(phone)) return true;        // all same digit
  if (/^\d{3}5550[01]\d{2}$/.test(phone)) return true; // NXX-555-01xx (reserved fictional)
  return false;
}

/**
 * Lightweight synchronous quality check for forms that don't need D1 lookups
 * (contact, feedback, cancellation). Checks honeypot, fast_submit, and foreign_origin.
 *
 * @param {object}      rawBody - Raw parsed request body
 * @param {string|null} country - ISO 3166-1 country code from request.cf.country
 * @returns {{ qualified: boolean, flags: string[] }}
 */
export function assessBasicQuality(rawBody, country) {
  const flags = [];
  if (isForeignOrigin(country)) flags.push(FLAG.FOREIGN_ORIGIN);
  const honeyCompany = typeof rawBody.company === 'string' ? rawBody.company.trim() : '';
  const honeyWebsite = typeof rawBody.website === 'string' ? rawBody.website.trim() : '';
  if (honeyCompany || honeyWebsite) flags.push(FLAG.HONEYPOT);
  const top = typeof rawBody.time_on_page === 'number' ? rawBody.time_on_page : null;
  if (top !== null && top < FAST_SUBMIT_MS) flags.push(FLAG.FAST_SUBMIT);
  return { qualified: flags.length === 0, flags };
}

/**
 * Assess the quality of a validated free-pass submission.
 *
 * @param {object}      env           - Cloudflare env (env.DB = D1 binding)
 * @param {object}      rawBody       - Raw parsed request body (for honeypot + time_on_page)
 * @param {object}      validatedData - Output of validateFreePassBody().data
 * @param {string|null} gclid         - GCLID extracted from body (may be null)
 * @param {string|null} country       - ISO 3166-1 country code from request.cf.country (may be null)
 * @returns {Promise<{ qualified: boolean, flags: string[] }>}
 */
export async function assessLeadQuality(env, rawBody, validatedData, gclid, country = null) {
  const flags = [];

  // ── 0. Foreign origin ─────────────────────────────────────────────────────────
  if (isForeignOrigin(country)) {
    flags.push(FLAG.FOREIGN_ORIGIN);
  }

  // ── 1. Honeypot fields ────────────────────────────────────────────────────────
  const honeyCompany = typeof rawBody.company === 'string' ? rawBody.company.trim() : '';
  const honeyWebsite = typeof rawBody.website === 'string' ? rawBody.website.trim() : '';
  if (honeyCompany || honeyWebsite) {
    flags.push(FLAG.HONEYPOT);
  }

  // ── 2. Fast submission ────────────────────────────────────────────────────────
  const timeOnPage = typeof rawBody.time_on_page === 'number' ? rawBody.time_on_page : null;
  if (timeOnPage !== null && timeOnPage < FAST_SUBMIT_MS) {
    flags.push(FLAG.FAST_SUBMIT);
  }

  // ── 3. Suspicious phone pattern ───────────────────────────────────────────────
  if (isSuspiciousPhone(validatedData.phone)) {
    flags.push(FLAG.SUSPICIOUS_PHONE);
  }

  // ── D1 async checks (run in parallel) ─────────────────────────────────────────
  const db = env?.DB ?? env?.jersey_girls_leads ?? null;
  if (db) {
    const pending = [];

    // 4. Duplicate email within EMAIL_WINDOW_HOURS
    pending.push(
      db
        .prepare(
          `SELECT COUNT(*) AS cnt FROM leads
           WHERE email = ?
             AND source = 'Website Free Pass'
             AND created_at > ?`
        )
        .bind(validatedData.email, eastTime(new Date(Date.now() - EMAIL_WINDOW_HOURS * 3_600_000)))
        .first()
        .then((row) => {
          if ((row?.cnt ?? 0) > 0) flags.push(FLAG.DUPLICATE_EMAIL);
        })
        .catch((err) => {
          console.warn('[leadQuality] duplicate-email check failed:', err?.message ?? err);
        })
    );

    // 5. Duplicate GCLID within GCLID_WINDOW_HOURS
    if (gclid) {
      pending.push(
        db
          .prepare(
            `SELECT COUNT(*) AS cnt FROM leads
             WHERE json_extract(extra, '$.gclid') = ?
               AND created_at > ?`
          )
          .bind(gclid, eastTime(new Date(Date.now() - GCLID_WINDOW_HOURS * 3_600_000)))
          .first()
          .then((row) => {
            if ((row?.cnt ?? 0) > 0) flags.push(FLAG.DUPLICATE_GCLID);
          })
          .catch((err) => {
            console.warn('[leadQuality] duplicate-gclid check failed:', err?.message ?? err);
          })
      );
    }

    // 6. Location spike — spike-day detection
    if (validatedData.locationId) {
      pending.push(
        db
          .prepare(
            `SELECT COUNT(*) AS cnt FROM leads
             WHERE location_id = ?
               AND source = 'Website Free Pass'
               AND created_at > ?`
          )
          .bind(validatedData.locationId, eastTime(new Date(Date.now() - SPIKE_WINDOW_HOURS * 3_600_000)))
          .first()
          .then((row) => {
            if ((row?.cnt ?? 0) >= SPIKE_THRESHOLD) flags.push(FLAG.LOCATION_SPIKE);
          })
          .catch((err) => {
            console.warn('[leadQuality] location-spike check failed:', err?.message ?? err);
          })
      );
    }

    await Promise.all(pending);
  }

  return {
    qualified: flags.length === 0,
    flags,
  };
}
