# Publication inventory

The public deployment contains only the reviewed entry points in `vite.public.config.js` and `public-site/registry.js`. Local workspace materials remain on disk and are excluded from Git by default.

| Workspace | Local entry | Capability | Publication |
| --- | --- | --- | --- |
| Puppet Box Studio / Film Director | director.html | Shot direction, storyboard, timeline and production workspaces | Public sample at studio.html; production projects stay local |
| Design System Lab | design-system.html | Shared controls, menus and timeline fixtures | Public |
| Living Desk Lab | living-desk.html | Camera, cutting grid, lighting, typography and motion studies | Local only, pending artwork and environment asset rights review |
| Speech Lab | speech.html | Mouth-pose playback and audio synchronization | Local only, personal imagery and recordings excluded |
| Head Lab | head.html | Head pose inspection and movement | Local only, personal imagery excluded |
| Talking Head Lab | talking.html | Speech and head movement performance | Local only, personal imagery and recordings excluded |
| Facial Performance Lab | facial.html | Facial drivers and secondary motion | Local only, personal imagery excluded |
| Character Lab | character.html | Character performance, paper and narration timing | Local only, character assets and narration excluded |
| Audio Lab | audio.html | Audio projects and narration preparation | Local only, recordings and local services excluded |

## Material review

- Private film scripts, shot data, storyboard images, projects and narration are excluded. The public Studio uses independently authored geometric sample content.
- Personal photographs and derived character sheets are excluded.
- Recordings, voice samples, generated narration, transcripts and local analysis caches are excluded. CMU ARCTIC recordings have accompanying local notices, but are excluded from publication along with other recordings.
- Floral artwork, desk and environment imagery, foliage motion and related derivatives have uncertain redistribution rights and require review before publication.
- Local tools, downloaded binaries, dependencies, caches and generated outputs are excluded.
- Local service endpoints and production integrations require the original development server and any separately installed tools. The public sample omits these actions.

The Git allowlist is intentionally restrictive. Review source for embedded private text and paths as well as binary assets before adding files.
