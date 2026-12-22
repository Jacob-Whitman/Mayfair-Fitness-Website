# Location Photos Setup Guide

## Directory Structure

Store location photos in the following directory structure:

```
frontend/public/images/locations/
├── giant-fitness-clementon/
│   ├── hero.jpg (or hero.png)
│   ├── photo1.jpg
│   ├── photo2.jpg
│   ├── photo3.jpg
│   └── ...
├── giant-fitness-voorhees/
│   ├── hero.jpg
│   ├── photo1.jpg
│   └── ...
├── giant-fitness-woodbury-heights/
│   └── ...
├── giant-fitness-philadelphia/
│   └── ...
├── giant-fitness-mount-ephraim/
│   └── ...
├── jersey-girls-westville/
│   └── ...
├── jersey-girls-blenheim/
│   └── ...
├── giant-fitness-moorestown/
    └── ...
└── philly-girls-philadelphia/
    └── ...
```

## How to Reference Photos

Photos are referenced using **absolute paths from the public directory**. The path `/images/locations/[location-id]/photo1.jpg` will resolve to `frontend/public/images/locations/[location-id]/photo1.jpg` when deployed.

### Example:
- File location: `frontend/public/images/locations/giant-fitness-clementon/photo1.jpg`
- Reference in code: `/images/locations/giant-fitness-clementon/photo1.jpg`

## Location IDs

Use these exact location IDs (matching the `id` field in location data):

1. **giant-fitness-clementon** - Gloucester Township
2. **giant-fitness-voorhees** - Voorhees
3. **giant-fitness-woodbury-heights** - Woodbury Heights
4. **giant-fitness-philadelphia** - Philadelphia
5. **giant-fitness-mount-ephraim** - Mount Ephraim
6. **jersey-girls-westville** - Westville
7. **jersey-girls-blenheim** - Blenheim
8. **giant-fitness-moorestown** - Moorestown
9. **philly-girls-philadelphia** - Philadelphia (Women Only)

## Photo Recommendations

- **Hero image**: First photo in the array (used as main banner on location detail page)
  - Recommended size: 1920x1080px or larger
  - Format: JPG or PNG
  
- **Gallery photos**: Additional photos for the gallery grid
  - Recommended size: 800x600px or larger
  - Format: JPG or PNG
  - Can have 3-6 photos per location

## Current Implementation

The location data structure expects a `photos` array:
```javascript
photos: [
  "/images/locations/giant-fitness-clementon/hero.jpg",
  "/images/locations/giant-fitness-clementon/photo1.jpg",
  "/images/locations/giant-fitness-clementon/photo2.jpg",
  "/images/locations/giant-fitness-clementon/photo3.jpg"
]
```

The first photo (`photos[0]`) is used as:
- Hero image on the location detail page
- Thumbnail on the locations listing page

## Notes

- All paths start with `/` (root of public directory)
- Cloudflare Pages will serve these files statically
- Photos are optimized automatically by Cloudflare's CDN
- Use descriptive filenames (e.g., `equipment.jpg`, `pool.jpg`, `lobby.jpg`)
