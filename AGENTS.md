# Puppet Box agent instructions

## Interface work

Before creating a workspace, inspect the shared design system in `src/shared/ui/`, the design guidance in `docs/design/`, and existing approved interfaces such as Living Desk.

- Use one shared visual language across Puppet Box.
- Reuse existing components and tokens before creating new ones.
- Consult OneDS for established component anatomy and design conventions before creating new UI components.
- Give content precedence over controls.
- Prefer progressive disclosure and direct manipulation over numerical inputs.
- Use recognizable icons with accessible labels and tooltips.
- Avoid unnecessary labels, borders, containers and nested panels.
- Keep panels compact, inset and collapsible.
- Keep technical implementation details out of primary user controls.

Keep changes scoped to the requested workspace and shared styles it actually needs.

## Public demos

Before adding a demo, review all source and asset rights and remove private production material. Add its route, description and actual screenshot to `public-site/registry.js`, and add the HTML entry to `vite.public.config.js`. Keep paths compatible with the Pages base path. Update the publication inventory, README and Git allowlist. Run the public tests and build, then verify direct navigation and refresh in the browser.
