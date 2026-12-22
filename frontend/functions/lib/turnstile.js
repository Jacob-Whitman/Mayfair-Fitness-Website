/**
 * Verify Cloudflare Turnstile token via siteverify API. edit
 * @param {{ TURNSTILE_SECRET_KEY?: string }} env - Cloudflare env (secret key set in dashboard)
 * @param {string} token - The "cf-turnstile-response" token from the client
 * @returns {Promise<{ ok: boolean, reason?: string }>} - ok: true if verification succeeded; ok: false and optional reason for user message
 */
export async function verifyTurnstile(env, token) {
  const secret = env.TURNSTILE_SECRET_KEY;
  if (!secret || typeof secret !== "string" || !secret.trim()) {
    return { ok: false, reason: "Turnstile not configured. Set TURNSTILE_SECRET_KEY in Cloudflare Pages environment variables." };
  }
  if (!token || typeof token !== "string" || !token.trim()) {
    return { ok: false, reason: "Verification expired or missing. Complete the checkbox and try again." };
  }

  const body = new URLSearchParams({
    secret: secret.trim(),
    response: token.trim(),
  }).toString();

  try {
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
    });
    const data = await res.json().catch(() => ({}));
    if (data.success === true) return { ok: true };
    return { ok: false, reason: "Verification failed. Please try again." };
  } catch (_) {
    return { ok: false, reason: "Verification failed. Please try again." };
  }
}
