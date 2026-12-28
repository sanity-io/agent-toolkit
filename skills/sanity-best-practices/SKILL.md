---
name: sanity-best-practices
description: Sanity development best practices for schema design, GROQ queries, TypeGen, Visual Editing, images, Portable Text, Studio structure, localization, migrations, Sanity Functions, webhooks, Blueprints, and framework integrations such as Next.js, TanStack Start, Nuxt, Astro, Remix, SvelteKit, Angular, Hydrogen, the App SDK, and Studios or apps running in the Sanity Dashboard (defineApplication). Use this skill whenever starting a new Sanity project (with or without a Sanity account via sanity new / sanity.new), working with Sanity schemas, defineType or defineField, GROQ or defineQuery, content modeling, Presentation or preview setups, Sanity-powered frontend integrations, event-driven content automation, documentEventHandler, defineDocumentFunction, defineMediaLibraryAssetFunction, @sanity/functions, @sanity/blueprints, sanity.blueprint.ts, building links that open a document or field in Sanity Studio, minting or securing Sanity tokens, or when reviewing and fixing a Sanity codebase.
---

# Sanity Best Practices

Comprehensive best practices and integration guides for Sanity development, maintained by Sanity. Use the quick reference below to load only the one or two topic files that match the task.

## When to Apply

Reference these guidelines when:
- Setting up a new Sanity project or onboarding (including without a Sanity account via `sanity new`)
- Integrating Sanity with a frontend framework (Next.js, TanStack Start, Nuxt, Astro, Remix, SvelteKit, Hydrogen)
- Writing GROQ queries or optimizing performance
- Designing content schemas
- Implementing Visual Editing and live preview
- Working with images, Portable Text, or page builders
- Configuring Sanity Studio structure
- Setting up TypeGen for type safety
- Implementing localization
- Migrating content from other systems
- Building custom apps with the Sanity App SDK
- Developing or deploying a Studio or app in the Sanity Dashboard
- Managing infrastructure with Blueprints
- Automating content workflows with Sanity Functions or webhooks

## Starting Without a Sanity Account

- If the user asks to build or set up a new Sanity project and there is no Sanity login or Sanity MCP session (check with `npx sanity@latest debug`), **do not stop and ask the user to log in or create a project manually**.
- Run `npx sanity@latest new --instructions` first and follow it to create an unclaimed project immediately (`npx sanity@latest new "<project name>" --yes`), scaffold or connect the Studio and frontend, seed sample content with the CLI (`npx sanity@latest documents create seed.json` from the Studio folder), and verify the app end to end.
- Give the user the claim link and 72-hour expiry immediately so they can claim ownership while you keep building. Claiming does not interrupt work.
- Keep the claim link out of git, issues, PRs, and shared channels. Leave `SANITY_AUTH_TOKEN` in `sanity/.env.local`: never print it, pass it inline, commit it, or put it in frontend env files or browser-exposed variables (`NEXT_PUBLIC_*`, `SANITY_STUDIO_*`).
- For the full logged-in (`sanity init`) and no-account (`sanity new`) workflow, read `references/get-started.md`.

## Global Rules

- Let Sanity generate `_id` values for ordinary documents. Do not create deterministic UUIDs, slug-derived IDs, or legacy-system IDs when creating documents.
- Model relationships with `reference` fields, then resolve related documents with GROQ lookups, source-key fields, or returned `_id` values from created documents.
- Use explicit document IDs mainly for singleton documents controlled by Studio Structure, including localized singletons such as `homePage-en`.
- Never put a Sanity token in browser code, browser-exposed env vars (`NEXT_PUBLIC_*`, `VITE_*`, `PUBLIC_*`, `SANITY_STUDIO_*`), Studio config, mobile apps or committed files, and never store API keys or other secrets in Sanity documents. Public published content needs no token. Everything else goes through a server that holds the token. A Viewer token can read drafts and export whole datasets, so it is not "safe" to expose. Read `references/security.md` before writing client setup, env files, schemas for settings or integrations, or creating a dataset.
- Commands that change remote resources or configuration outside the project follow the rules in "Operational Commands" below.

## Operational Commands

Run one of these only when the user asked for that operation, or agreed when you proposed it. Before running it, show the exact command and its target (project ID, dataset, Stack, origin or editor config). Preview first where the CLI supports it. Schema deploys and read-only commands (`blueprints plan`, `blueprints info`, `cors list`, `tokens list`) don't need a go-ahead during development.

| Command | What it changes | Preview | Recovery |
|---------|-----------------|---------|----------|
| `sanity deploy` | Builds and publishes the Studio or app to its hosted URL for every user | `--dry-run` | Deploy the previous version again |
| `blueprints deploy` | Makes the Stack match the file. A resource removed or renamed in the file is destroyed unless its deletion policy keeps it | `blueprints plan` | Fix the file and deploy again. A destroyed resource comes back as a new, empty one |
| `blueprints destroy` | Deletes the remote Stack and the resources it provisioned (resources with `retain` are detached and kept). Local Blueprint files stay; `stackId` is unset | `blueprints info` | `blueprints init` a new Stack and deploy. Content in destroyed resources is not restored |
| `blueprints promote` | Moves a Stack from project to organization scope and updates local config | `blueprints info` | None: promotion cannot be reversed |
| Minting tokens (`tokens create`, `blueprints mint-deploy-token`) | Creates a credential with the granted role, valid until it expires or is revoked | `tokens list` | `tokens delete`, or revoke it in Manage |
| `cors add` / `cors delete` | Changes which browser origins can call the project API. `--credentials` lets that origin send the signed-in user's session | `cors list` | Add or delete the origin again |
| `mcp configure` | Writes Sanity MCP server entries into the user's AI editor config files, outside the project | None | Remove the entries from those files |
| `datasets delete` | Deletes the dataset and all its documents and assets. The command requires `--force`, so the CLI won't ask first | `datasets list` | None. Export first with `datasets export` if the content might be needed |
| Other `delete` / `undeploy` commands (documents, tokens, CORS origins, GraphQL APIs, hosted Studios) | Removes the resource; anything that depends on it (a frontend using a token, a link to a Studio) stops working | The matching `list` command | Recreate it. A recreated token has a new secret |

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

- Don't mint a token to read published content from a public dataset: query it without one. For a frontend that needs private or draft content, the token goes in server-only code (see `references/security.md`).
- When a task needs a Sanity project or organization token (CI deploys, dataset writes, App SDK deploys) and you have a local shell with a Sanity CLI login, offer to mint a scoped robot token instead of asking the user to copy one from Manage. Confirm the label, role, and where the token will be stored, then mint it. Otherwise, ask the user to create one themselves.
- Mint with the local CLI (`@sanity/cli` 8.19.0+; docs: https://www.sanity.io/docs/cli-reference/tokens.md) and pipe only the `token` field of the `--json` output straight into the target secret store (such as `gh secret set`), so the secret never appears in agent output, logs, or committed files:
  - Project token: `npx sanity@latest tokens create "<label>" --project <projectId> --role=<role> --yes --json | jq -r .token | gh secret set <NAME>` (e.g. `viewer-published`, `viewer`, `editor`, `deploy-studio`; never `administrator`). Use `viewer-published` to read published content from a private dataset. `viewer` also reads drafts and dot-prefixed documents and can export datasets: use it only where drafts are needed, such as preview. Always pass `--role`, because unattended runs fall back to `viewer`, and tell the user what you chose.
  - Organization token: `npx sanity@latest tokens create "<label>" --organization <orgId> --grant <permission> --yes --json | jq -r .token | gh secret set <NAME>` (e.g. `--grant sdk-apps`, `--grant blueprints`, `--grant project:<projectId>=editor`).
  - Add `--expires-at <date>` unless the user confirms the token is a long-lived CI or production secret. Tokens never expire by default.
  - Use a label that says what uses the token, which environment, and where it's stored (e.g. `web-prod preview (Vercel env)`), so someone can trace and rotate it later. Mint one token per app or environment, not one shared token.
- Don't mint tokens through Sanity MCP (`run_sanity_cli`) or `sanity api`: neither can pipe to a secret store, so the token would come back in your tool output. Without a local shell, give the user the label, role and expiry to use and ask them to create the token in Manage or run the `tokens create` command in their own terminal, then store it themselves. Don't ask them to paste it into the conversation.
- Always grant the narrowest role required, and never echo, print or commit a token.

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

## How to Use

Start with the single framework or topic guide that best matches the request, then read additional references only when the task crosses concerns. Use these reference files for detailed explanations and code examples:

```
references/groq.md
references/schema.md
references/nextjs.md
```

Each reference file contains:
- Comprehensive topic or integration coverage
- Incorrect and correct code examples
- Decision matrices and workflow guidance
- Framework-specific patterns where applicable
