/**
 * Scans frontend/public/locations/<folder>/ for image files and writes
 * src/data/locationGalleryManifest.json (locationId -> public URL paths).
 * Run before build (see build-with-version.js) or after adding photos.
 */
const fs = require("fs");
const path = require("path");

/** Maps API location id to one or more folder names under public/locations/ */
const LOCATION_FOLDER_MAP = {
  "mayfair-fitness-philadelphia": ["Mayfair"],
};

const IMAGE_EXT = /\.(jpe?g|png|gif|webp)$/i;

function collectImages(locationsRoot, folderName) {
  const dir = path.join(locationsRoot, folderName);
  if (!fs.existsSync(dir)) {
    console.warn(`[gallery-manifest] Missing folder: ${dir}`);
    return [];
  }
  const names = fs.readdirSync(dir);
  return names
    .filter((n) => {
      const full = path.join(dir, n);
      return IMAGE_EXT.test(n) && fs.statSync(full).isFile();
    })
    .sort((a, b) => a.localeCompare(b, undefined, { sensitivity: "base" }))
    .map((n) => `/locations/${folderName}/${n}`);
}

function dedupePhotoPathsPreserveOrder(urls) {
  const seenUrls = new Set();
  const seenBasename = new Set();
  const out = [];
  for (const u of urls) {
    if (typeof u !== "string" || !u.trim()) continue;
    const url = u.trim();
    if (seenUrls.has(url)) continue;
    const base = url.split("/").pop().toLowerCase();
    if (base && seenBasename.has(base)) continue;
    seenUrls.add(url);
    if (base) seenBasename.add(base);
    out.push(url);
  }
  return out;
}

const locationsRoot = path.join(__dirname, "../public/locations");
const manifest = {};

for (const [locationId, folders] of Object.entries(LOCATION_FOLDER_MAP)) {
  const urls = [];
  for (const folder of folders) {
    urls.push(...collectImages(locationsRoot, folder));
  }
  manifest[locationId] = dedupePhotoPathsPreserveOrder(urls);
}

const outPath = path.join(__dirname, "../src/data/locationGalleryManifest.json");
fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, `${JSON.stringify(manifest, null, 2)}\n`, "utf8");
console.log(
  `[gallery-manifest] Wrote ${outPath} (${Object.keys(manifest).length} locations, ${Object.values(manifest).reduce((n, a) => n + a.length, 0)} images)`
);
