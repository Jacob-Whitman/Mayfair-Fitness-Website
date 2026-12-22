/**
 * Location URL mapping - maps location IDs to URL slugs
 * This ensures URLs match the existing site structure
 */

/** Display names for forms (Contact, Feedback, Cancellation) in desired order */
export const LOCATION_DISPLAY_NAMES = {
  "mayfair-fitness-philadelphia": "Mayfair Fitness",
};

export const LOCATION_FORM_ORDER = [
  "mayfair-fitness-philadelphia",
];

export function getLocationDisplayName(locationId) {
  return LOCATION_DISPLAY_NAMES[locationId] ?? null;
}

export const LOCATION_URL_MAP = {
  "mayfair-fitness-philadelphia": "mayfair-philadelphia",
};

// Alternate slugs that map to the same location
export const SLUG_ALIASES = {
  "mayfair": "mayfair-fitness-philadelphia",
  "philadelphia": "mayfair-fitness-philadelphia",
};

// Reverse mapping: slug -> location ID
export const SLUG_TO_ID_MAP = Object.fromEntries(
  Object.entries(LOCATION_URL_MAP).map(([id, slug]) => [slug, id])
);

/**
 * Get URL slug for a location ID
 */
export function getLocationUrl(locationId) {
  return LOCATION_URL_MAP[locationId] || locationId;
}

/**
 * Get location ID from URL slug
 */
export function getLocationIdFromSlug(slug) {
  // Check aliases first (e.g., mayfair -> mayfair-fitness-philadelphia)
  if (SLUG_ALIASES[slug]) {
    return SLUG_ALIASES[slug];
  }
  return SLUG_TO_ID_MAP[slug] || slug;
}

/**
 * Get full location URL path
 */
export function getLocationPath(locationId) {
  const slug = getLocationUrl(locationId);
  return `/${slug}/`;
}
