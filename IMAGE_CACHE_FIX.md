# Image Cache Fix

## Problem
When images are updated locally, they don't appear updated on the deployed website due to browser and CDN caching.

## Solution Implemented

### 1. Cache Headers (`frontend/public/_headers`)
- Added `_headers` file to set `Cache-Control: public, max-age=0, must-revalidate` for images
- This tells browsers and Cloudflare to always revalidate images

### 2. Cache-Busting Query Parameters
- Added `addCacheBust()` utility function in `frontend/src/lib/utils.js`
- Automatically adds `?_v={timestamp}` query parameter to image URLs
- Uses build timestamp so images refresh on each deployment
- Applied to all location images in:
  - `LocationDetailPage.jsx` (hero image, gallery images)
  - `LocationsPage.jsx` (location card thumbnails)

### 3. Build Script Update
- Updated `package.json` build script to set `REACT_APP_BUILD_TIME` environment variable
- Each build gets a unique timestamp for cache busting

## How It Works

1. **On Build**: The build script sets `REACT_APP_BUILD_TIME` to current timestamp
2. **In Code**: `addCacheBust()` adds `?_v={timestamp}` to image URLs
3. **On Deploy**: Cloudflare Pages serves images with new query params
4. **Browser**: Sees new URL and fetches fresh image instead of using cache

## Testing

After updating images and deploying:
1. Hard refresh the page (Ctrl+Shift+R or Cmd+Shift+R)
2. Check image URLs in browser dev tools - they should have `?_v=...` query param
3. Images should load fresh versions

## Notes

- External URLs (Unsplash placeholders) are not modified
- The `_headers` file helps with Cloudflare CDN caching
- Query params ensure browser cache is bypassed
- Each deployment gets a new timestamp, so all images refresh automatically
