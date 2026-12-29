# Puppet Box

A creative technology workspace for exploring photographic puppetry, cinematic staging and the tools that connect a storyboard to a performance.

[Launch Puppet Box](https://nagbharat92.github.io/puppetbox/) · [Studio](https://nagbharat92.github.io/puppetbox/studio.html) · [Design System Lab](https://nagbharat92.github.io/puppetbox/design-system.html)

## Explore

### Puppet Box Studio

[Open the public sample](https://nagbharat92.github.io/puppetbox/studio.html)

![Puppet Box Studio sample](public-site/screenshots/studio.png)

Explore a small geometric storyboard, select shots, edit direction and scrub the timeline. The sample saves in your browser and supports JSON backup and restore.

### Design System Lab

[Open the lab](https://nagbharat92.github.io/puppetbox/design-system.html)

![Design System Lab](public-site/screenshots/design-system.png)

Inspect the shared interface controls and interaction states in a working fixture.

## Philosophy

Start with a concrete creative experiment. Keep the controls close to the work, reuse the shared visual language and make each useful experiment independently accessible. The public site uses original geometric sample content. Private films, personal imagery and recordings remain in the local workspace.

## Run locally

Install Node.js 22 and npm, then run

```sh
npm ci
npm run test:pages
npm run build:pages
npm run preview:pages
```

Open the URL printed by Vite, including the `/puppetbox/` base path. For the full local workspace, use `npm run dev` and open the printed address. The original local labs require their locally retained assets and production modules. These are intentionally absent from the public checkout. Local service integrations require the corresponding tools and configuration.

```sh
npm test          # full local unit suite, with local project materials
npm run build     # full local workspace build
```

## Architecture

- `public-site/` holds the public homepage, demo registry, original sample artwork and screenshots.
- `src/shared/` contains shared interface and timeline primitives.
- `src/director/` contains Director and Studio workspace code. The public build substitutes a limited sample model for private production inputs.
- Other `src/` directories contain the independent labs. See [the publication inventory](docs/PUBLICATION.md) for capabilities and local-only requirements.
- `vite.public.config.js` builds the allowlisted static entry points under the repository base path. GitHub Actions deploys `dist/` to Pages on pushes to main.

## Development status

The Studio sample and Design System Lab are published. The other experiments remain local until their assets and redistribution rights can be reviewed. Speech analysis, recording preparation, local asset management and production services are not available on Pages. The public sample stores data in browser storage, which can be cleared by the browser.

## Credits and notices

The shared icons use [Lucide](https://lucide.dev/), distributed under the ISC license with portions derived from Feather under MIT. See [third-party notices](THIRD_PARTY_NOTICES.md). No blanket rights are asserted over locally retained artwork, recordings or third-party materials.
