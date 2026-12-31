---
name: sanity-best-practices
description: Set up, build, or review Sanity projects. Use for sanity new or sanity init, schemas (defineType, defineField), GROQ (defineQuery), TypeGen, Studio and edit links, Visual Editing and preview, Portable Text, images, localization, content imports, token security, Sanity Functions, webhooks, Blueprints, the App SDK, Dashboard apps, and frontend integrations such as Next.js, TanStack Start, Nuxt, Astro, Remix, SvelteKit, Angular, and Hydrogen.
---

# Sanity Best Practices

Start with the matching guide under `references/` and load others as needed. For new projects, read [Getting Started](references/get-started.md) first. If neither the CLI nor Sanity MCP is signed in, follow its unclaimed project workflow.

## Global Rules

- Let Sanity generate `_id` values for ordinary document creation. Set explicit IDs for singletons and use stable IDs for [rerunnable imports](references/migration.md#document-identity-during-import). Use `reference` fields for relationships and set `_ref` to the target document's actual ID.
- Keep tokens and other secrets in server-side secret stores. Never put them in client code, Studio config, client-exposed env vars, committed files, or Sanity documents. Keep raw credentials out of MCP tool arguments and results. Read [Security](references/security.md) before setting up clients, env vars, integration schemas, or datasets.

## Operational Commands

- For review-only requests, inspect and report findings without making changes.
- Run Studio or app deploys, Stack changes, token creation, CORS changes, deletions, undeploys, and editor setup with `mcp configure` only with the user's authorization. Show the command and target before running it. Use a read-only preview when available, such as `sanity deploy --dry-run` or `blueprints plan`. Follow the dataset deletion rules below when a change would delete a dataset.
- Schema deploys can proceed during implementation.

### Dataset deletion

The user confirms and performs dataset deletion in [Sanity Manage](https://www.sanity.io/manage), under **Datasets** in the target project. Confirm the project ID with the user, then use `datasets list --project <project-id>` to verify the dataset name. Explain that deletion removes its documents and assets, and help the user verify a [backup or export](https://www.sanity.io/docs/content-lake/backups) before they proceed. If a Blueprint operation would delete or replace a dataset, share the plan and hand the operation back to the user.

## Video

- Do not store or serve video from Sanity `file` assets for production playback. File assets are delivered as raw downloads with no transcoding or adaptive streaming, and video traffic drives very high bandwidth usage and unexpectedly large bills.
- On Enterprise plans with the video add-on, use Sanity Media Library for video: uploads are transcoded and streamed adaptively via Mux. Model video fields with `defineVideoField()` from `sanity/media-library` and play them with `@mux/mux-player-react` using the asset's playback ID.
- On other plans, use a dedicated video service: install `sanity-plugin-mux-input` to upload and manage videos in your Mux account from the Studio, or host video on a platform such as YouTube or Vimeo and store only the embed URL in Sanity.
- Small clips and short previews in a `file` field are acceptable, but any user-facing video at scale must go through Media Library or a streaming service.

## Studio Edit Links

- Before building a URL that opens a document or a field in Studio (an "Edit in Studio" button, a link in a message or report), read https://www.sanity.io/docs/visual-editing/studio-edit-intent-links.md. Use the intent form, `{studioUrl}/intent/edit/id={id};type={type};path={path}`: it opens the document wherever it sits in the Structure tree, and `path` focuses one field.
- Encode the `path` value with `encodeURIComponent`. Studio splits each parameter on `=`, so an unencoded `body[_key=="abc"]` is cut short at `body[_key` and the link focuses the wrong field.
- Select array items by `_key`, not by index, in links that are stored or sent. Path syntax: https://www.sanity.io/docs/studio/how-form-paths-work.md
- With only a Content Source Map and no document ID, use `resolveEditUrl` from `@sanity/client/csm` instead of building the URL by hand.

## API & Robot Tokens

- Query public published content without a token. For role, label, expiry, and local CLI guidance, see [Minting tokens](references/security.md#5-minting-tokens).
- In MCP workflows, send users to [Sanity Manage](https://www.sanity.io/manage) to create tokens and store them in their secret store. Give them the label, role, and expiry to use. For a new project, use the API settings link returned by `create_project`.

## Quick Reference

### Integration Guides

- `get-started` - Setting up a new Sanity project with an account (`sanity init`) or without one (`sanity new` / `sanity.new`)
- `nextjs` - Next.js App Router, Live Content API, standalone Studio
- `tanstack` - TanStack Start (including Cloudflare Workers and Lovable), server functions, Live Content API, Visual Editing
- `nuxt` - Nuxt integration with @nuxtjs/sanity
- `angular` - Angular integration with @sanity/client, signals, resource API, Visual Editing
- `astro` - Astro integration with @sanity/astro
- `remix` - React Router / Remix integration
- `svelte` - SvelteKit integration with @sanity/svelte-loader
- `hydrogen` - Shopify Hydrogen with Sanity
- `project-structure` - Standalone Studio and monorepo patterns
- `app-sdk` - Custom applications with Sanity App SDK
- `dashboard` - Studios and apps in the Sanity Dashboard: defineApplication, local dev, deploys, classic Studio registration, Dashboard hooks
- `blueprints` - Infrastructure as Code: blueprint files, stacks, plan/deploy workflow, error recovery, CI deploys
- `functions` - Automating content workflows with Sanity Functions and webhooks

### Topic Guides

- `groq` - GROQ query patterns, type safety, performance optimization
- `schema` - Schema design, field definitions, validation, deprecation patterns
- `visual-editing` - Presentation Tool, Stega, overlays, live preview
- `page-builder` - Page Builder arrays, block components, live editing
- `portable-text` - Rich text rendering and custom components
- `image` - Image schema, URL builder, hotspots, LQIP, Next.js Image
- `studio-structure` - Desk structure, singletons, navigation
- `typegen` - TypeGen configuration, workflow, type utilities
- `seo` - Metadata, sitemaps, Open Graph, JSON-LD
- `localization` - i18n patterns, document vs field-level, locale management
- `migration` - Content import overview (see also `migration-html-import`)
- `migration-html-import` - HTML to Portable Text with @portabletext/block-tools
- `security` - Where tokens may live, what Viewer tokens can read, public vs private datasets, no secrets in documents, token labels and expiry, leaked-token audits
