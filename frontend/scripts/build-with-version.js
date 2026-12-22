// Build script that sets REACT_APP_BUILD_TIME for cache busting
const { execSync } = require('child_process');
const path = require('path');

// Set build time as current timestamp
process.env.REACT_APP_BUILD_TIME = Date.now().toString();

console.log('\n=== Build ===');
console.log('Build time:', process.env.REACT_APP_BUILD_TIME);
console.log('Note: Google Tag Manager is injected via Cloudflare; no build-time tag injection needed.');
console.log('');

// Photo gallery: scan public/locations folders into src/data/locationGalleryManifest.json
console.log('Generating location gallery manifest...');
execSync('node scripts/generate-location-gallery-manifest.js', {
  stdio: 'inherit',
  cwd: path.join(__dirname, '..'),
});

// Run React build
console.log('Building React app...');
execSync('craco build', { stdio: 'inherit' });

console.log('\n✅ Build complete.');
console.log('');
