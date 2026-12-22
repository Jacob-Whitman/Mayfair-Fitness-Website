/**
 * Location ID to ABC club number mapping for free-pass and ABC API.
 * Update this list when you add locations or receive official club numbers from ABC/M&O.
 * TODO: Replace the placeholder club number with Mayfair Fitness's real ABC club number
 * (or leave ABC env vars unset to skip ABC prospect creation entirely).
 */
export const LOCATION_TO_CLUB_NUMBER = {
  "mayfair-fitness-philadelphia": "00000",
};

export function getClubNumber(locationId) {
  return LOCATION_TO_CLUB_NUMBER[locationId] ?? null;
}

export function isValidLocationId(locationId) {
  return typeof locationId === "string" && locationId in LOCATION_TO_CLUB_NUMBER;
}
