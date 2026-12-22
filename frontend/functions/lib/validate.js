/**
 * Server-side validation and normalization for free-pass form.
 */

import { isValidLocationId } from "./clubNumbers.js";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
// Latin/Roman characters: basic + extended Latin, accented chars, smart apostrophes, Unicode dashes, period, space
const LATIN_NAME_REGEX = /^[a-zA-Z\u00C0-\u024F\s'\u2018\u2019\-\u2010-\u2015\.]+$/;
const MAX_NAME_LEN = 100;
const MAX_EMAIL_LEN = 254;

function trim(s) {
  return typeof s === "string" ? s.trim() : "";
}

function normalizePhone(value) {
  const s = trim(value);
  if (!s) return "";
  let digits = s.replace(/\D/g, "");
  // Strip leading country code +1
  if (digits.length === 11 && digits[0] === "1") digits = digits.slice(1);
  return digits.slice(0, 15);
}

function isValidUSPhone(digits) {
  return digits.length === 10 && digits[0] !== "0" && digits[0] !== "1";
}

function isValidDOB(dateStr) {
  const dob = new Date(dateStr);
  if (isNaN(dob.getTime())) return { valid: false, reason: "invalid" };
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (dob >= today) return { valid: false, reason: "future" };
  const cutoff = new Date(today);
  cutoff.setFullYear(cutoff.getFullYear() - 10);
  if (dob > cutoff) return { valid: false, reason: "underage" };
  return { valid: true };
}

/**
 * Validate and normalize free-pass request body.
 * @returns {{ valid: true, data: object } | { valid: false, error: string }}
 */
export function validateFreePassBody(body) {
  if (!body || typeof body !== "object") {
    return { valid: false, error: "Invalid request body" };
  }

  const firstName = trim(body.firstName ?? body.first_name ?? "").slice(0, MAX_NAME_LEN);
  const lastName = trim(body.lastName ?? body.last_name ?? "").slice(0, MAX_NAME_LEN);
  const email = trim(body.email ?? "").toLowerCase().slice(0, MAX_EMAIL_LEN);
  const phone = normalizePhone(body.phone ?? "");
  const locationId = trim(body.locationId ?? body.location_id ?? "").slice(0, 100);
  const dateOfBirth = trim(body.dateOfBirth ?? body.date_of_birth ?? "");
  const consentEmail = Boolean(body.consentEmail ?? body.consent_email);
  const consentSms = Boolean(body.consentSms ?? body.consent_sms);
  const honeypot = trim(body.company ?? "");
  const sexRaw = trim(body.sex ?? body.gender ?? "").toLowerCase();
  const sex = sexRaw === "male" || sexRaw === "female" ? (sexRaw[0].toUpperCase() + sexRaw.slice(1)) : "";

  if (!firstName) return { valid: false, error: "First name is required" };
  if (!LATIN_NAME_REGEX.test(firstName)) return { valid: false, error: "First name must use English/Roman characters only" };
  if (!lastName) return { valid: false, error: "Last name is required" };
  if (!LATIN_NAME_REGEX.test(lastName)) return { valid: false, error: "Last name must use English/Roman characters only" };
  if (!email) return { valid: false, error: "Email is required" };
  if (!EMAIL_REGEX.test(email)) return { valid: false, error: "Valid email is required" };
  if (!phone) return { valid: false, error: "Phone number is required" };
  if (!isValidUSPhone(phone)) return { valid: false, error: "Please enter a valid US phone number" };
  if (!dateOfBirth) return { valid: false, error: "Date of birth is required" };
  if (!DATE_REGEX.test(dateOfBirth)) return { valid: false, error: "Valid date of birth is required" };
  const dobCheck = isValidDOB(dateOfBirth);
  if (!dobCheck.valid) {
    if (dobCheck.reason === "underage") return { valid: false, error: "You must be at least 10 years old" };
    return { valid: false, error: "Valid date of birth is required" };
  }
  if (!sex) return { valid: false, error: "Sex is required" };
  if (!locationId) return { valid: false, error: "Club location is required" };

  if (!isValidLocationId(locationId)) {
    return { valid: false, error: "Valid club location is required" };
  }

  // Note: honeypot is intentionally not hard-blocked here.
  // The lead-quality gate (leadQuality.js) checks it as a soft flag so the
  // submission is saved for audit purposes rather than silently discarded.

  return {
    valid: true,
    data: {
      firstName,
      lastName,
      email,
      phone,
      dateOfBirth,
      sex,
      locationId,
      consentEmail,
      consentSms,
      source: "Website Free Pass",
    },
  };
}
