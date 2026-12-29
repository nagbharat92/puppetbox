# Shared icon subset

Eleven unmodified SVG files from `lucide-static@0.468.0`, fetched from the published package at `https://unpkg.com/lucide-static@0.468.0/icons/`. The overflow asset is named `ellipsis.svg`; the shared API calls it `more`. Restart maps to `skip-back.svg`.

Upstream: https://lucide.dev/ · https://github.com/lucide-icons/lucide

The package's ISC LICENSE is retained here and copied byte-identically to `public/licenses/lucide.txt`, which Vite includes in the built app. No runtime CDN requests or new package dependency. Individual SVGs retain their license headers. `icons.js` parses only this fixed trusted subset and marks decorative SVG content hidden from assistive technology.

Director V02 adds the lock icon from the same pinned package for protected events.
