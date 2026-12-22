/**
 * Cloudflare Pages Function: catch-all for /api/*
 * Serves locations (embedded), health, cms/homepage, and form stubs.
 * No MongoDB required for locations; optional RESEND_API_KEY for contact/feedback/cancellation.
 * Turnstile: set TURNSTILE_SECRET_KEY in dashboard for contact/feedback/cancellation.
 */

import { verifyTurnstile } from "../lib/turnstile.js";
import { insertLead } from "../lib/d1Leads.js";
import { assessBasicQuality } from "../lib/leadQuality.js";

// Security: HTML escaping to prevent XSS
function escapeHtml(text) {
  if (typeof text !== "string") return String(text);
  const map = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;",
  };
  return text.replace(/[&<>"']/g, (m) => map[m]);
}

// Security: Validate email format
function isValidEmail(email) {
  if (!email || typeof email !== "string") return false;
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email.trim()) && email.length <= 254;
}

// Security: Sanitize and validate string input
function sanitizeInput(input, maxLength = 10000) {
  if (typeof input !== "string") return "";
  return input.trim().slice(0, maxLength);
}

// Security: Validate location ID against allowed list
function isValidLocationId(locationId) {
  return SAMPLE_LOCATIONS.some((loc) => loc.id === locationId);
}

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

const CORS = {
  "Access-Control-Allow-Origin": "*", // Restrict in production via env var
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Access-Control-Max-Age": "86400",
};

// Optional: set CC_EMAIL in Cloudflare env to CC all form emails. Leave unset if Resend returns 502 (some plans restrict CC).

// Mayfair Fitness hours — TODO: confirm with the club before launch
const HOURS_MAYFAIR = [
  { day: "Monday", open: "5:30 AM", close: "9:30 PM", is_closed: false },
  { day: "Tuesday", open: "5:30 AM", close: "9:30 PM", is_closed: false },
  { day: "Wednesday", open: "5:30 AM", close: "9:30 PM", is_closed: false },
  { day: "Thursday", open: "5:30 AM", close: "9:30 PM", is_closed: false },
  { day: "Friday", open: "5:30 AM", close: "8:00 PM", is_closed: false },
  { day: "Saturday", open: "7:30 AM", close: "6:00 PM", is_closed: false },
  { day: "Sunday", open: "8:00 AM", close: "6:00 PM", is_closed: false },
];
const DEFAULT_AMENITIES = ["Free Weights", "Cardio Equipment", "Strength Machines", "Personal Training", "Deadlift Platform", "Heavy Bag Area", "Lockers"];
// Fallback photos (used if location-specific photos don't exist)
const DEFAULT_PHOTOS = [
  "https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=800",
  "https://images.unsplash.com/photo-1571902943202-507ec2618e8f?w=800",
  "https://images.unsplash.com/photo-1593079831268-3381b0db4a77?w=800",
];

const LOCATION_DISPLAY_NAMES = {
  "mayfair-fitness-philadelphia": "Mayfair Fitness",
};

const SAMPLE_LOCATIONS = [
  {
    id: "mayfair-fitness-philadelphia",
    name: "Mayfair Fitness",
    address: "7416 Frankford Ave",
    city: "Philadelphia",
    state: "PA",
    zip_code: "19136",
    phone: "267-343-4500",
    latitude: 40.0296,
    longitude: -75.0222,
    hours: HOURS_MAYFAIR,
    special_hours: [],
    amenities: [...DEFAULT_AMENITIES],
    photos: [
      "/locations/Mayfair/Mayfair Fitness - Gym 01.jpg"
    ],
    manager_email: "info@mayfairfitnessphiladelphia.com",
    signup_url: "",
    directions_url: "https://maps.google.com/?q=7416+Frankford+Ave+Philadelphia+PA+19136",
    is_women_only: false
  },
];

function haversineMi(lat1, lon1, lat2, lon2) {
  const R = 3959;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLon / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

const DEFAULT_HOMEPAGE = {
  id: "homepage",
  hero_headline: "Your Neighborhood Gym",
  hero_subheadline: "Serving Mayfair and Northeast Philadelphia on Frankford Avenue",
  promo_active: false,
  promo_text: "",
  promo_expires: "",
};

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json",
      ...CORS,
      "X-Content-Type-Options": "nosniff",
      "X-Frame-Options": "DENY",
      "X-XSS-Protection": "1; mode=block",
      "Referrer-Policy": "strict-origin-when-cross-origin",
    },
  });
}

function parsePath(pathParam) {
  if (pathParam == null || pathParam === "") return [];
  const s = typeof pathParam === "string" ? pathParam : Array.isArray(pathParam) ? pathParam.join("/") : String(pathParam);
  return s.split("/").filter(Boolean);
}

export async function onRequestGet(context) {
  const { request, params, env } = context;
  const path = parsePath(params.path);
  const url = new URL(request.url);

  if (path[0] === "health" || (path.length === 0 && url.pathname.endsWith("/health"))) {
    return jsonResponse({
      status: "healthy",
      timestamp: new Date().toISOString(),
    });
  }

  if (path[0] === "locations") {
    if (path[1] === "nearest") {
      const lat = parseFloat(url.searchParams.get("lat"));
      const lng = parseFloat(url.searchParams.get("lng"));
      const limit = Math.min(parseInt(url.searchParams.get("limit") || "50", 10) || 50, 100);
      if (Number.isNaN(lat) || Number.isNaN(lng)) {
        return jsonResponse({ detail: "lat and lng are required" }, 400);
      }
      const withDistance = SAMPLE_LOCATIONS.map((loc) => ({
        ...loc,
        distance: Math.round(haversineMi(lat, lng, loc.latitude, loc.longitude) * 10) / 10,
      }));
      withDistance.sort((a, b) => a.distance - b.distance);
      return jsonResponse(withDistance.slice(0, limit));
    }
    if (path[1] === "search") {
      const query = url.searchParams.get("query") || "";
      const q = query.trim().toLowerCase();
      const filtered = q
        ? SAMPLE_LOCATIONS.filter(
            (loc) =>
              loc.zip_code.toLowerCase().includes(q) ||
              loc.city.toLowerCase().includes(q) ||
              loc.address.toLowerCase().includes(q) ||
              loc.name.toLowerCase().includes(q)
          )
        : SAMPLE_LOCATIONS;
      return jsonResponse(filtered);
    }
    if (path[1] && path[1] !== "nearest" && path[1] !== "search") {
      const locationId = sanitizeInput(path[1], 100);
      if (!isValidLocationId(locationId)) {
        return jsonResponse({ detail: "Location not found" }, 404);
      }
      const loc = SAMPLE_LOCATIONS.find((l) => l.id === locationId);
      if (!loc) return jsonResponse({ detail: "Location not found" }, 404);
      return jsonResponse(loc);
    }
    return jsonResponse(SAMPLE_LOCATIONS);
  }

  if (path[0] === "cms" && path[1] === "homepage") {
    return jsonResponse(DEFAULT_HOMEPAGE);
  }

  return jsonResponse({ detail: "Not found" }, 404);
}

export async function onRequestPost(context) {
  const { request, params, env } = context;
  const path = parsePath(params.path);

  if (path[0] === "contact") {
    const body = await request.json().catch(() => ({}));
    const turnstileToken = body["cf-turnstile-response"] || body.cfTurnstileResponse || "";
    const turnstileOk = await verifyTurnstile(env, turnstileToken);
    if (!turnstileOk.ok) {
      return jsonResponse({ detail: turnstileOk.reason || "Verification failed. Please try again." }, 400);
    }
    const name = sanitizeInput(body.name || "", 200);
    const email = sanitizeInput(body.email || "", 254);
    const phone = sanitizeInput(body.phone || body.phone_number || "", 50);
    const locationId = sanitizeInput(body.location_id || body.locationId || "", 100);
    const message = sanitizeInput(body.message || "", 5000);

    const locationName = locationId
      ? (LOCATION_DISPLAY_NAMES[locationId] || SAMPLE_LOCATIONS.find((l) => l.id === locationId)?.name || locationId)
      : "";

    // Validation
    if (!name || name.length < 1) {
      return jsonResponse({ detail: "Name is required" }, 400);
    }
    if (!isValidEmail(email)) {
      return jsonResponse({ detail: "Valid email is required" }, 400);
    }
    if (!message || message.length < 10) {
      return jsonResponse({ detail: "Please enter a message of at least 10 characters" }, 400);
    }

    const country = request.cf?.country ?? null;
    const quality = assessBasicQuality(body, country);

    const phoneLine = phone ? `<p><strong>Phone:</strong> ${escapeHtml(phone)}</p>` : "";
    const locationLine = locationName ? `<p><strong>Club / Location:</strong> ${escapeHtml(locationName)}</p>` : "";

    // Emails suppressed entirely for flagged submissions; submission still saved to D1.
    if (env.RESEND_API_KEY && quality.qualified) {
      try {
        const scheduledAt = getEmailScheduledAt();
        const payload = {
          from: env.SENDER_EMAIL || "noreply@mailcopilot.app",
          to: env.CONTACT_EMAIL || "info@mayfairfitnessphiladelphia.com",
          subject: `Contact Form: ${escapeHtml(name)}`,
          html: `<h2>New Contact Form Submission</h2><p><strong>Name:</strong> ${escapeHtml(name)}</p><p><strong>Email:</strong> ${escapeHtml(email)}</p>${phoneLine}${locationLine}<p><strong>Message:</strong></p><p>${escapeHtml(message)}</p>`,
          cc: [env.CC_EMAIL, TEMP_MONITOR_EMAIL].filter(Boolean),
          ...(scheduledAt ? { scheduled_at: scheduledAt } : {}),
        };
        const res = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${env.RESEND_API_KEY}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        });
        if (!res.ok) {
          const err = await res.text();
          return jsonResponse({ detail: "Email send failed. Check Resend dashboard and env (from/cc).", error: err }, 502);
        }
      } catch (e) {
        return jsonResponse({ detail: "Email send failed.", error: String(e && e.message ? e.message : e) }, 502);
      }
    }
    try {
      if (env.DB ?? env.jersey_girls_leads) await insertLead(env, { source: "contact", name, email, phone: phone || undefined, locationId: locationId || undefined, message, qualityFlags: quality.flags, qualified: quality.qualified });
    } catch (_) {
      // Never let D1 failure affect response; email is already sent
    }
    return jsonResponse({ message: "Contact form submitted successfully", id: `contact-${Date.now()}` }, 201);
  }

  if (path[0] === "feedback") {
    const body = await request.json().catch(() => ({}));
    const turnstileToken = body["cf-turnstile-response"] || body.cfTurnstileResponse || "";
    const turnstileOk = await verifyTurnstile(env, turnstileToken);
    if (!turnstileOk.ok) {
      return jsonResponse({ detail: turnstileOk.reason || "Verification failed. Please try again." }, 400);
    }
    const name = sanitizeInput(body.name || "", 200);
    const emailRaw = sanitizeInput(body.email || "", 254);
    const email = emailRaw && isValidEmail(emailRaw) ? emailRaw : "";
    const locationId = sanitizeInput(body.location_id || body.locationId || "", 100);
    const currentMember = sanitizeInput(body.current_member || "", 10);
    const message = sanitizeInput(body.message || "", 5000);

    // Validation
    if (!name || name.length < 1) {
      return jsonResponse({ detail: "Name is required" }, 400);
    }
    if (emailRaw && !email) {
      return jsonResponse({ detail: "Please provide a valid email or leave it blank" }, 400);
    }
    if (!currentMember || (currentMember !== "Yes" && currentMember !== "No")) {
      return jsonResponse({ detail: "Current Member (Yes or No) is required" }, 400);
    }
    if (locationId && !isValidLocationId(locationId)) {
      return jsonResponse({ detail: "Invalid location" }, 400);
    }
    if (!message || message.length < 10) {
      return jsonResponse({ detail: "Please enter a message of at least 10 characters" }, 400);
    }

    const loc = locationId ? SAMPLE_LOCATIONS.find((l) => l.id === locationId) : null;
    const locationName = loc ? loc.name : (locationId || "Not provided");
    const emailDisplay = email || "Not provided";
    const locationDisplay = locationId && loc ? loc.name : "Not provided";

    const country = request.cf?.country ?? null;
    const quality = assessBasicQuality(body, country);

    // Emails suppressed entirely for flagged submissions; submission still saved to D1.
    if (env.RESEND_API_KEY && quality.qualified) {
      const scheduledAt = getEmailScheduledAt();
      await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${env.RESEND_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: env.SENDER_EMAIL || "noreply@mailcopilot.app",
          to: env.CONTACT_EMAIL || "info@mayfairfitnessphiladelphia.com",
          cc: [env.CC_EMAIL, TEMP_MONITOR_EMAIL].filter(Boolean),
          subject: `Feedback: ${escapeHtml(name)}`,
          html: `<h2>Customer Feedback</h2><p><strong>Name:</strong> ${escapeHtml(name)}</p><p><strong>Email:</strong> ${escapeHtml(emailDisplay)}</p><p><strong>Location:</strong> ${escapeHtml(locationDisplay)}</p><p><strong>Current Member:</strong> ${escapeHtml(currentMember)}</p><p><strong>Message:</strong></p><p>${escapeHtml(message)}</p>`,
          ...(scheduledAt ? { scheduled_at: scheduledAt } : {}),
        }),
      });
    }
    try {
      if (env.DB ?? env.jersey_girls_leads) await insertLead(env, { source: "feedback", name, email: email || undefined, locationId: locationId || undefined, message, extra: { current_member: currentMember }, qualityFlags: quality.flags, qualified: quality.qualified });
    } catch (_) {
      // Never let D1 failure affect response; email is already sent
    }
    return jsonResponse({ message: "Feedback submitted successfully", id: `feedback-${Date.now()}` }, 201);
  }

  if (path[0] === "cancellation") {
    const body = await request.json().catch(() => ({}));
    const turnstileToken = body["cf-turnstile-response"] || body.cfTurnstileResponse || "";
    const turnstileOk = await verifyTurnstile(env, turnstileToken);
    if (!turnstileOk.ok) {
      return jsonResponse({ detail: turnstileOk.reason || "Verification failed. Please try again." }, 400);
    }
    if (!body.acknowledgement) {
      return jsonResponse({ detail: "Acknowledgement is required" }, 400);
    }
    const fullName = sanitizeInput(body.full_name || "", 200);
    const email = sanitizeInput(body.email || "", 254);
    const phone = sanitizeInput(body.phone || "", 50);
    const locationId = sanitizeInput(body.location_id || "", 100);
    const membershipId = sanitizeInput(body.membership_identifier || "", 200);
    const reason = sanitizeInput(body.reason || "", 500);
    const notes = sanitizeInput(body.notes || "", 2000);
    
    // Validation
    if (!fullName || fullName.length < 1) {
      return jsonResponse({ detail: "Full name is required" }, 400);
    }
    if (!isValidEmail(email)) {
      return jsonResponse({ detail: "Valid email is required" }, 400);
    }
    if (!locationId || !isValidLocationId(locationId)) {
      return jsonResponse({ detail: "Valid location is required" }, 400);
    }
    if (!membershipId || membershipId.length < 1) {
      return jsonResponse({ detail: "Membership identifier is required" }, 400);
    }
    
    const loc = SAMPLE_LOCATIONS.find((l) => l.id === locationId);
    const locationName = loc ? loc.name : "Unknown";
    const locationDetails = loc 
      ? `${escapeHtml(loc.name)} - ${escapeHtml(loc.address)}, ${escapeHtml(loc.city)}, ${escapeHtml(loc.state)} ${escapeHtml(loc.zip_code)}`
      : "Unknown Location";
    const country = request.cf?.country ?? null;
    const quality = assessBasicQuality(body, country);

    // Emails suppressed entirely for flagged submissions; submission still saved to D1.
    if (env.RESEND_API_KEY && quality.qualified) {
      const scheduledAt = getEmailScheduledAt();
      await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${env.RESEND_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: env.SENDER_EMAIL || "noreply@mailcopilot.app",
          to: loc && loc.manager_email ? loc.manager_email : env.CONTACT_EMAIL || "info@mayfairfitnessphiladelphia.com",
          cc: [env.CONTACT_EMAIL || "info@mayfairfitnessphiladelphia.com", env.CC_EMAIL, TEMP_MONITOR_EMAIL].filter(Boolean),
          subject: `Cancellation Request: ${fullName} - ${locationName}`,
          html: `<h2>Cancellation Request</h2><p><strong>Full Name:</strong> ${escapeHtml(fullName)}</p><p><strong>Email:</strong> ${escapeHtml(email)}</p><p><strong>Phone:</strong> ${phone ? escapeHtml(phone) : "Not provided"}</p><p><strong>Location:</strong> ${locationDetails}</p><p><strong>Membership ID / Barcode:</strong> ${escapeHtml(membershipId)}</p><p><strong>Reason:</strong> ${reason ? escapeHtml(reason) : ""}</p><p><strong>Notes:</strong> ${notes ? escapeHtml(notes) : ""}</p>`,
          ...(scheduledAt ? { scheduled_at: scheduledAt } : {}),
        }),
      });
      await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${env.RESEND_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: env.SENDER_EMAIL || "noreply@mailcopilot.app",
          to: email,
          cc: [env.CC_EMAIL].filter(Boolean),
          subject: "Cancellation Request Received - Mayfair Fitness",
          html: `<h2>Cancellation Request Received</h2><p>Dear ${escapeHtml(fullName)},</p><p>We have received your cancellation request for:</p><p><strong>${locationDetails}</strong></p><p>Your club manager will contact you as soon as possible.</p>`,
          ...(scheduledAt ? { scheduled_at: scheduledAt } : {}),
        }),
      });
    }
    try {
      if (env.DB ?? env.jersey_girls_leads) await insertLead(env, {
        source: "cancellation",
        fullName,
        email,
        phone: phone || undefined,
        locationId,
        message: [reason, notes].filter(Boolean).join("\n") || undefined,
        extra: { membership_identifier: membershipId, reason, notes },
        qualityFlags: quality.flags,
        qualified: quality.qualified,
      });
    } catch (_) {
      // Never let D1 failure affect response; emails are already sent
    }
    return jsonResponse({ message: "Cancellation request submitted successfully", id: `cancel-${Date.now()}` }, 201);
  }

  if (path[0] === "seed") {
    return jsonResponse({
      message: "Locations are served from embedded data. No seed needed.",
    });
  }

  return jsonResponse({ detail: "Not found" }, 404);
}

export async function onRequestOptions() {
  return new Response(null, { status: 204, headers: CORS });
}
