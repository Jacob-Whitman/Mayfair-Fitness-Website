/**
 * ABC/M&O API client for prospect and guest pass creation.
 * Uses env: ABC_BASE_URL, ABC_APP_ID, ABC_APP_KEY.
 * If OAuth is required, add token fetch here and set Authorization header.
 */

import { getClubNumber } from "./clubNumbers.js";

function getAuthHeaders(env) {
  const appId = env.ABC_APP_ID;
  const appKey = env.ABC_APP_KEY;
  if (!appId || !appKey) return null;
  // Use app credentials; replace with Bearer token when OAuth is required
  return {
    "Content-Type": "application/json",
    "X-App-Id": appId,
    "X-App-Key": appKey,
  };
}

/**
 * Create or update prospect in ABC/M&O.
 * @param {object} data - Normalized form data { firstName, lastName, email, phone, locationId, consentEmail, consentSms, source }
 * @param {object} env - Cloudflare env
 * @returns {{ prospectId: string }}
 */
export async function createProspect(data, env) {
  const base = (env.ABC_BASE_URL || "").replace(/\/$/, "");
  if (!base) throw new Error("ABC API not configured");

  const headers = getAuthHeaders(env);
  if (!headers) throw new Error("ABC API credentials not configured");

  const clubNumber = getClubNumber(data.locationId);
  if (!clubNumber) throw new Error("Invalid club location");

  // TODO: Replace with actual ABC prospect create/update endpoint and payload from ABC docs
  const payload = {
    firstName: data.firstName,
    lastName: data.lastName,
    email: data.email,
    phone: data.phone || undefined,
    clubNumber,
    source: data.source,
    consentEmail: data.consentEmail,
    consentSms: data.consentSms,
  };

  const url = `${base}/prospects`;
  const res = await fetch(url, {
    method: "POST",
    headers,
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Prospect API error: ${res.status} ${text.slice(0, 200)}`);
  }

  const json = await res.json().catch(() => ({}));
  const prospectId = json.id ?? json.prospectId ?? json.prospect_id ?? null;
  return { prospectId };
}

/**
 * Create 1-day guest pass linked to prospect.
 * @param {object} data - Same as createProspect
 * @param {string} prospectId - From createProspect
 * @param {object} env - Cloudflare env
 * @returns {{ guestPassId: string }}
 */
export async function createGuestPass(data, env, prospectId) {
  const base = (env.ABC_BASE_URL || "").replace(/\/$/, "");
  if (!base) throw new Error("ABC API not configured");

  const headers = getAuthHeaders(env);
  if (!headers) throw new Error("ABC API credentials not configured");

  const clubNumber = getClubNumber(data.locationId);
  if (!clubNumber) throw new Error("Invalid club location");

  // TODO: Replace with actual ABC guest pass endpoint and payload from ABC docs
  const payload = {
    prospectId: prospectId ?? undefined,
    clubNumber,
    type: "1-day",
    source: data.source,
  };

  const url = `${base}/guest-passes`;
  const res = await fetch(url, {
    method: "POST",
    headers,
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Guest pass API error: ${res.status} ${text.slice(0, 200)}`);
  }

  const json = await res.json().catch(() => ({}));
  const guestPassId = json.id ?? json.guestPassId ?? json.guest_pass_id ?? null;
  return { guestPassId };
}
