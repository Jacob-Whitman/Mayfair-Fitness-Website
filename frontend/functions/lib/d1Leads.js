/**
 * Persist leads (free pass, contact, feedback, cancellation) to Cloudflare D1 when env.DB is bound.
 * Does not throw; log and ignore so the API response is not affected.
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

function str(x) {
  return x != null && x !== "" ? String(x).slice(0, 5000) : null;
}

function optionalBool(x) {
  if (x === true || x === "true" || x === 1) return 1;
  if (x === false || x === "false" || x === 0) return 0;
  return 0;
}

/**
 * Insert a lead into D1. Works for free_pass, contact, feedback, cancellation.
 * @param {object} env - Cloudflare env (must have env.DB when D1 is bound)
 * @param {object} data - Form data; shape varies by source. Must include at least one of: name/firstName/fullName, email, phone.
 *   - free_pass: firstName, lastName, email, phone, dateOfBirth, sex, locationId, consentEmail, consentSms, source
 *   - contact: name → first_name, email, phone?, locationId?, message
 *   - feedback: name → first_name, email?, locationId?, message, extra?: { current_member }
 *   - cancellation: fullName → first_name, email, phone?, locationId?, message/extra?: { membership_identifier, reason, notes }
 * @param {{ prospectId?: string, guestPassId?: string }} [ids] - Optional ABC IDs (free_pass only)
 */
/**
 * Returns true if the same email submitted a free pass within the last windowHours.
 */
export async function checkDuplicateEmail(env, email, windowHours = 24) {
  try {
    const db = env?.DB ?? env?.jersey_girls_leads;
    if (!db) return false;
    const cutoff = eastTime(new Date(Date.now() - windowHours * 3_600_000));
    const result = await db
      .prepare(
        `SELECT COUNT(*) as cnt FROM leads WHERE email = ? AND source = 'Website Free Pass' AND created_at > ?`
      )
      .bind(email.toLowerCase(), cutoff)
      .first();
    return (result?.cnt ?? 0) > 0;
  } catch {
    return false;
  }
}

export async function insertLead(env, data, ids = {}) {
  try {
    const db = env?.DB ?? env?.jersey_girls_leads;
    if (!db) return;

    const source = data.source ?? "free_pass";
    const firstName = data.firstName ?? data.first_name ?? data.name ?? data.fullName ?? "";
    const lastName = data.lastName ?? data.last_name ?? "";
    const email = (data.email ?? "").toString().trim().toLowerCase().slice(0, 254) || null;
    const phone = str(data.phone) || null;
    const locationId = str(data.locationId ?? data.location_id) || null;
    const message = str(data.message) || null;
    let extraJson = null;
    if (data.extra != null && typeof data.extra === "object") {
      try {
        extraJson = JSON.stringify(data.extra);
      } catch {
        extraJson = null;
      }
    } else if (typeof data.extra === "string") {
      extraJson = data.extra.slice(0, 10000);
    }

    if (!firstName && !email && !phone) return;

    const first = String(firstName).trim().slice(0, 200) || "";
    const last = String(lastName).trim().slice(0, 200) || "";

    // quality_flags: JSON array string (e.g. '["duplicate_email"]') or null
    const qualityFlagsJson = Array.isArray(data.qualityFlags) && data.qualityFlags.length > 0
      ? JSON.stringify(data.qualityFlags)
      : null;
    // qualified: 1 = clean (default), 0 = suppressed from Google Ads conversions
    const qualified = data.qualified === false ? 0 : 1;

    await db
      .prepare(
        `INSERT INTO leads (source, first_name, last_name, email, phone, date_of_birth, sex, location_id, consent_email, consent_sms, prospect_id, guest_pass_id, message, extra, quality_flags, qualified, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        source,
        first,
        last,
        email ?? "",
        phone,
        str(data.dateOfBirth ?? data.date_of_birth) ?? null,
        str(data.sex) ?? null,
        locationId,
        optionalBool(data.consentEmail ?? data.consent_email),
        optionalBool(data.consentSms ?? data.consent_sms),
        ids.prospectId ?? null,
        ids.guestPassId ?? null,
        message,
        extraJson,
        qualityFlagsJson,
        qualified,
        eastTime(new Date())
      )
      .run();
  } catch (err) {
    console.warn("D1 insertLead failed:", err?.message ?? err);
  }
}
