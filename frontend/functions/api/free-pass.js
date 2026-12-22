/**
 * POST /api/free-pass – 1-day free pass form.
 * Validates input, rate limits, calls ABC prospect + guest pass APIs.
 * Response: { ok: true, prospectId?, guestPassId? } | { ok: false, error }
 */

import { validateFreePassBody } from "../lib/validate.js";
import { createProspect, createGuestPass } from "../lib/abcClient.js";
import { getClubNumber } from "../lib/clubNumbers.js";
import { insertLead } from "../lib/d1Leads.js";
import { verifyTurnstile } from "../lib/turnstile.js";
import { assessLeadQuality } from "../lib/leadQuality.js";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Access-Control-Max-Age": "86400",
};

const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX = 5;

// TEMP: monitoring address — remove this line when no longer needed
const TEMP_MONITOR_EMAIL = "jacobwhitmanarts@gmail.com";

/**
 * Returns an ISO 8601 send time 6 hours from now if the current Eastern Time
 * falls in the quiet window (11:59 PM – 2:31 AM ET), otherwise returns null.
 * Pass the result as `scheduled_at` in the Resend payload; omit the field when null.
 */
function getEmailScheduledAt() {
  const now = new Date();
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/New_York',
      hour: 'numeric',
      minute: 'numeric',
      hour12: false,
    }).formatToParts(now).map(({ type, value }) => [type, value])
  );
  const totalMinutes = parseInt(parts.hour, 10) * 60 + parseInt(parts.minute, 10);
  // Quiet window: 23:59 (1439) through end of day, or 00:00 through 02:31 (151)
  const inQuietHours = totalMinutes >= 1439 || totalMinutes <= 151;
  if (!inQuietHours) return null;
  return new Date(now.getTime() + 6 * 60 * 60 * 1000).toISOString();
}

const LOCATION_EMAIL_DISPLAY_NAMES = {
  "mayfair-fitness-philadelphia": "Mayfair Fitness - Philadelphia",
};

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json",
      ...CORS,
      "X-Content-Type-Options": "nosniff",
      "X-Frame-Options": "DENY",
    },
  });
}

function getClientIp(request) {
  return request.headers.get("CF-Connecting-IP") || request.headers.get("X-Forwarded-For")?.split(",")[0]?.trim() || "unknown";
}

function escapeHtml(text) {
  if (typeof text !== "string") return String(text);
  const map = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" };
  return text.replace(/[&<>"']/g, (m) => map[m]);
}

/**
 * Check rate limit. If KV is bound as env.RATE_LIMIT_KV, use it; otherwise allow (no cross-request limit).
 */
async function checkRateLimit(env, ip) {
  const kv = env.RATE_LIMIT_KV;
  if (!kv) return { allowed: true };

  const windowKey = `fp:${ip}:${Math.floor(Date.now() / RATE_LIMIT_WINDOW_MS)}`;
  const raw = await kv.get(windowKey);
  const count = raw ? parseInt(raw, 10) : 0;
  if (count >= RATE_LIMIT_MAX) return { allowed: false };
  await kv.put(windowKey, String(count + 1), { expirationTtl: 120 });
  return { allowed: true };
}

export async function onRequestPost(context) {
  const { request, env } = context;
  const requestId = `fp-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;

  const ip = getClientIp(request);
  const rate = await checkRateLimit(env, ip);
  if (!rate.allowed) {
    return jsonResponse({ ok: false, error: "Too many requests. Please try again later." }, 429);
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ ok: false, error: "Invalid JSON" }, 400);
  }

  const turnstileToken = body["cf-turnstile-response"] || body.cfTurnstileResponse || "";
  const turnstileOk = await verifyTurnstile(env, turnstileToken);
  if (!turnstileOk.ok) {
    return jsonResponse({ ok: false, error: turnstileOk.reason || "Verification failed. Please try again." }, 400);
  }

  const validation = validateFreePassBody(body);
  if (!validation.valid) {
    return jsonResponse({ ok: false, error: validation.error }, 400);
  }

  const data = validation.data;

  const gclid = typeof body.gclid === "string" ? body.gclid.slice(0, 500) : null;
  const country = request.cf?.country ?? null;

  // Lead-quality gate: assess signals before committing to D1 / ABC / email.
  // Never blocks the submission — suspicious leads are saved but flagged.
  const quality = await assessLeadQuality(env, body, data, gclid, country);
  const clubNumber = getClubNumber(data.locationId);
  const locationDisplayName = LOCATION_EMAIL_DISPLAY_NAMES[data.locationId] || data.locationId;
  const abcConfigured = env.ABC_BASE_URL && env.ABC_APP_ID && env.ABC_APP_KEY;

  let prospectId = undefined;
  let guestPassId = undefined;

  try {
    // Only create ABC prospect + guest pass for qualified leads.
    // Flagged submissions must not pollute the CRM with fake records.
    if (abcConfigured && quality.qualified) {
      const prospect = await createProspect(data, env);
      prospectId = prospect.prospectId;
      const guest = await createGuestPass(data, env, prospectId);
      guestPassId = guest.guestPassId;
    }

    // Emails are suppressed entirely for flagged submissions.
    // All submissions (qualified or not) are still saved to D1 for monitoring.
    if (env.RESEND_API_KEY && quality.qualified) {
      try {
        const primaryRecipient = env.CONTACT_EMAIL || "info@mayfairfitnessphiladelphia.com";
        const brandName = "Mayfair Fitness";
        const cc = [env.CC_EMAIL, TEMP_MONITOR_EMAIL].filter(Boolean);
        const html = `<h2>${escapeHtml(brandName)} Clubs</h2><h3>Guest Pass Request</h3><p><strong>Name:</strong> ${escapeHtml(data.firstName)} ${escapeHtml(data.lastName)}</p><p><strong>Email:</strong> ${escapeHtml(data.email)}</p><p><strong>Phone:</strong> ${escapeHtml(data.phone || "")}</p><p><strong>Date of Birth:</strong> ${escapeHtml(data.dateOfBirth || "")}</p><p><strong>Sex:</strong> ${escapeHtml(data.sex || "")}</p><p><strong>Location:</strong> ${escapeHtml(locationDisplayName)} - ${escapeHtml(brandName)}</p><p><strong>Consent email:</strong> ${data.consentEmail ? "Yes" : "No"}</p><p><strong>Consent SMS:</strong> ${data.consentSms ? "Yes" : "No"}</p>${gclid ? `<p><strong>GCLID:</strong> ${escapeHtml(gclid)}</p>` : ""}<p style="margin-top:1em;font-size:0.9em;color:#666;">Free Day pass available for your first visit only. Must be over 10 years old. Photo ID is required to redeem your free day pass.</p>`;
        const scheduledAt = getEmailScheduledAt();
        await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${env.RESEND_API_KEY}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            from: env.SENDER_EMAIL || "noreply@mailcopilot.app",
            to: primaryRecipient,
            cc,
            subject: `${escapeHtml(brandName)} Guest Pass: ${escapeHtml(data.firstName)} ${escapeHtml(data.lastName)} - ${escapeHtml(locationDisplayName)}`,
            html,
            ...(scheduledAt ? { scheduled_at: scheduledAt } : {}),
          }),
        });

        const confirmHtml = `<p>Hi ${escapeHtml(data.firstName)},</p><p>Thanks for requesting your Mayfair Fitness free day pass. Just mention your request at the front desk – photo ID required for your first visit.</p><p>Mayfair Fitness<br/>7416 Frankford Ave, Philadelphia, PA 19136<br/>267-343-4500</p><p>We look forward to seeing you!</p>`;
        await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${env.RESEND_API_KEY}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            from: env.SENDER_EMAIL || "noreply@mailcopilot.app",
            to: data.email,
            cc: [],
            subject: `Your ${escapeHtml(brandName)} Day Pass – Confirmation`,
            html: confirmHtml,
            ...(scheduledAt ? { scheduled_at: scheduledAt } : {}),
          }),
        });
      } catch (_) {
        // Don't fail the request if notification email fails
      }
    }

    try {
      const leadExtra = { ...(gclid ? { gclid } : {}), ip };
      if (env.DB ?? env.jersey_girls_leads) {
        await insertLead(
          env,
          {
            ...data,
            extra: leadExtra,
            qualityFlags: quality.flags,
            qualified: quality.qualified,
          },
          { prospectId, guestPassId }
        );
      }
    } catch (_) {
      // Never let D1 failure affect response; emails and ABC are already done
    }

    console.info(JSON.stringify({
      requestId,
      clubNumber,
      status: "ok",
      qualified: quality.qualified,
      ...(quality.flags.length > 0 && { qualityFlags: quality.flags }),
    }));
    return jsonResponse({
      ok: true,
      qualified: quality.qualified,
      ...(prospectId != null && { prospectId }),
      ...(guestPassId != null && { guestPassId }),
    });
  } catch (err) {
    const message = err?.message ?? "Service unavailable";
    const sanitized = message.replace(/Bearer\s+[\w-]+/gi, "[REDACTED]").slice(0, 200);
    console.warn(JSON.stringify({ requestId, clubNumber, status: "error", code: sanitized }));
    // Return 200 so the client gets JSON and can show the error toast; 502 often shows a gateway error page
    return jsonResponse(
      { ok: false, error: "We couldn't process your request. Please try again or contact the club." },
      200
    );
  }
}

export async function onRequestGet() {
  return jsonResponse({ ok: false, error: "Method not allowed" }, 405);
}

export async function onRequestOptions() {
  return new Response(null, { status: 204, headers: CORS });
}
