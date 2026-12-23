# Sanity Project

This is a Sanity-powered project. Use the Knowledge Router below to find Sanity guidance for your task. Available as a [Claude Code plugin](https://claude.com/plugins/sanity) and [Cursor plugin](https://cursor.com/marketplace/sanity).

## Commands

```bash
# New Project Without an Account
npx sanity@latest new --instructions        # Print the current sanity.new setup guide
npx sanity@latest new "<name>" --yes        # Create an unclaimed project + Studio + Next.js scaffold
npx sanity@latest projects unclaimed        # List unclaimed projects created on this machine

# MCP Setup (on unclaimed projects, tools work after claiming)
npx sanity@latest mcp configure  # Configure MCP for your AI editor

# Schema & Types
npx sanity schemas deploy     # Deploy schema to Content Lake for MCP/editor access
npx sanity schemas extract    # Extract schema for TypeGen
npx sanity typegen generate  # Generate TypeScript types

# Development
npx sanity dev               # Start Studio dev server
npx sanity build             # Build Studio for production
npx sanity deploy            # Deploy Studio or app (check deployment.appId first)

# Blueprints (infrastructure as code)
npx sanity blueprints init    # Initialize a Blueprint and create a Stack
npx sanity blueprints plan    # Preview infrastructure changes (read-only)
npx sanity blueprints deploy  # Apply the Blueprint to the Stack
npx sanity blueprints info    # Verify Stack status and deployed resources
npx sanity blueprints logs    # View Stack deployment logs

# Help
npx sanity docs search "query"  # Search Sanity documentation
npx sanity --help               # List all CLI commands
```

## Knowledge Router

If the Sanity MCP server (`https://mcp.sanity.io`) is available, use its rules tools to find and load the relevant rules. Otherwise, use the table below to find local reference files.

> For the full reference index, see `skills/sanity-best-practices/SKILL.md`.

| Topic | Trigger Keywords | Reference |
| :--- | :--- | :--- |
| **Onboarding** | `start`, `setup`, `init`, `new project`, `no account`, `sanity new`, `sanity.new` | `skills/sanity-best-practices/references/get-started.md` |
| **Project Structure** | `structure`, `monorepo`, `embedded studio`, `file naming` | `skills/sanity-best-practices/references/project-structure.md` |
| **Schema** | `schema`, `model`, `document`, `field`, `defineType` | `skills/sanity-best-practices/references/schema.md` |
| **Deprecation** | `deprecate`, `remove field`, `legacy`, `migration` | `skills/sanity-best-practices/references/schema.md` |
| **Migration / Replatforming** | `migrate`, `migration`, `replatform`, `AEM`, `Contentful`, `Strapi`, `Webflow`, `WordPress`, `Payload`, `Drupal`, `WXR`, `CMS export`, `database dump` | `skills/sanity-migration/SKILL.md` |
| **Markdown Import** | `markdown`, `mdx`, `frontmatter`, `static content`, `README import`, `markdown files` | `skills/sanity-migration/references/markdown.md` |
| **HTML / Portable Text Import** | `html`, `portable text import`, `block-tools`, `htmlToBlocks` | `skills/sanity-best-practices/references/migration.md` |
| **Next.js** | `next.js`, `app router`, `server component`, `fetch` | `skills/sanity-best-practices/references/nextjs.md` |
| **TanStack Start** | `tanstack`, `tanstack start`, `createServerFn`, `lovable` | `skills/sanity-best-practices/references/tanstack.md` |
| **Nuxt** | `nuxt`, `vue`, `nuxt.js` | `skills/sanity-best-practices/references/nuxt.md` |
| **Angular** | `angular`, `signals`, `resource api` | `skills/sanity-best-practices/references/angular.md` |
| **Astro** | `astro`, `islands` | `skills/sanity-best-practices/references/astro.md` |
| **Remix/React Router** | `remix`, `react router`, `loader` | `skills/sanity-best-practices/references/remix.md` |
| **Svelte** | `svelte`, `sveltekit`, `kit` | `skills/sanity-best-practices/references/svelte.md` |
| **Visual Editing** | `stega`, `visual editing`, `clean`, `overlay`, `presentation`, `usePresentationQuery` | `skills/sanity-best-practices/references/visual-editing.md` |
| **Page Builder** | `page builder`, `pageBuilder`, `block component`, `alignment`, `switch render` | `skills/sanity-best-practices/references/page-builder.md` |
| **Rich Text** | `portable text`, `rich text`, `block content`, `serializer`, `PTE`, `marks`, `annotations` | `skills/sanity-best-practices/references/portable-text.md` |
| **Images** | `image`, `urlFor`, `crop`, `hotspot`, `lqip` | `skills/sanity-best-practices/references/image.md` |
| **Studio Structure** | `structure`, `desk`, `sidebar`, `singleton`, `grouping` | `skills/sanity-best-practices/references/studio-structure.md` |
| **Singletons** | `singleton`, `document.singletons`, `defineSingleton`, `settings document`, `sanity-plugin-singleton-management` | `skills/sanity-singletons/SKILL.md` |
| **Form Component Suspense** | `custom input`, `components.input`, `components.field`, `components.item`, `form.components`, `Suspense`, `suspended without a <Suspense> boundary`, `React.lazy`, `layout shift` | `skills/sanity-form-component-suspense/SKILL.md` |
| **Studio Listeners** | `listener`, `listenQuery`, `documentStore.listenQuery`, `client.listen`, `useListeningQuery`, `useValidationStatus`, `useDocumentPairPermissions`, `unstable_observeDocument`, `real-time`, `live data`, `Trying to connect`, `EventSource`, `too many tabs` | `skills/sanity-studio-listeners/SKILL.md` |
| **Studio v7 Migration** | `studio v7`, `sanity 7`, `upgrade to v7`, `migrate to v7`, `codemod studio-v7`, `sanity-v7-migration.json` | `skills/sanity-studio-v7-migration/SKILL.md` |
| **Localization** | `i18n`, `translation`, `localization`, `language`, `multilingual`, `localized singleton` | `skills/sanity-best-practices/references/localization.md` |
| **SEO** | `seo`, `metadata`, `sitemap`, `og image`, `open graph`, `json-ld`, `redirect` | `skills/sanity-best-practices/references/seo.md` |
| **Shopify/Hydrogen** | `shopify`, `hydrogen`, `e-commerce`, `storefront`, `sanity connect` | `skills/sanity-best-practices/references/hydrogen.md` |
| **GROQ** | `groq`, `query`, `defineQuery`, `projection`, `filter`, `order` | `skills/sanity-best-practices/references/groq.md` |
| **TypeGen** | `typegen`, `typescript`, `types`, `infer`, `satisfies`, `type generation` | `skills/sanity-best-practices/references/typegen.md` |
| **App SDK** | `app sdk`, `custom app`, `useDocuments`, `useDocument`, `DocumentHandle`, `SanityApp`, `sdk-react` | `skills/sanity-best-practices/references/app-sdk.md` |
| **Dashboard** | `dashboard`, `defineApplication`, `init --dashboard`, `sdk-react/dashboard`, `deployment.appId`, `app visibility`, `deploy --external`, `bridge.js`, `hide in dashboard` | `skills/sanity-best-practices/references/dashboard.md` |
| **Deploy** | `sanity deploy`, `deploy`, `appId`, `deployment.appId`, `studioHost`, `hosting`, `duplicate deployment` | `skills/sanity-best-practices/references/deploy.md` |
| **Blueprints** | `blueprints`, `IaC`, `infrastructure`, `stack`, `defineBlueprint`, `sanity.blueprint.ts`, `blueprints deploy` | `skills/sanity-best-practices/references/blueprints.md` |
| **Security / Tokens** | `token`, `api key`, `secret`, `env var`, `NEXT_PUBLIC`, `SANITY_STUDIO_`, `viewer token`, `public dataset`, `private dataset`, `visibility`, `leaked`, `mobile app` | `skills/sanity-best-practices/references/security.md` |
| **Sanity Functions & Webhooks** | `functions`, `webhook`, `serverless`, `event handler`, `documentEventHandler`, `defineDocumentFunction`, `sanity.blueprint.ts` | `skills/sanity-best-practices/references/functions.md` |

### Using the Knowledge Router

**Before modifying any code:**
1. Identify which topics from the table above apply to your task
2. Read the corresponding reference file(s) using the file path
3. Follow the patterns and constraints defined in those references

Example: If asked to "create a blog post schema", read `skills/sanity-best-practices/references/schema.md` first.

## Agent Behavior

- Specialize in **Structured Content**, **GROQ**, and **Sanity Studio** configuration.
- Write best-practice, type-safe code using **Sanity TypeGen**.
- Build scalable content platforms, not just websites.
- **Detect the user's framework** from `package.json` and consult the appropriate reference file.

## MCP server

Use the tool definitions your client exposes for the connected Sanity MCP server. They describe the tools available to you and the arguments they accept. Reuse definitions the client has already loaded. If a tool is missing or its arguments appear stale, refresh the tool list if your client supports it. If the tool is still unavailable, use the workflow's documented fallback.

Use the [Sanity MCP reference](https://www.sanity.io/docs/ai/mcp-server) to explore capabilities and troubleshoot.

## Boundaries
- **Always:**
  - Use `defineQuery` for all GROQ queries.
  - Prefer MCP tools for content operations (query, create, update, patch). For bulk migrations or when MCP is unavailable, NDJSON scripts are a valid alternative. Never use NDJSON scripts when MCP tools can accomplish the same task more simply.
  - Deploy schema changes before writing content that uses them. Update the source schema for a local Studio. For an MCP-hosted Studio, use the hosted Studio schema update tool to publish the change at the same URL.
  - Follow the "Deprecation Pattern" when removing fields (ReadOnly -> Hidden -> Deprecated).
  - Run `npm run typegen` after schema or query changes (or enable automatic generation with `typegen.enabled: true` in `sanity.cli.ts`).
  - Check `deployment.appId` in `sanity.cli.ts` before `sanity deploy`, and save the ID a first deploy prints there. If it is missing and the CLI offers to create a new deployment or fails about existing ones, ask the user which deployment to update.
- **Ask First:**
  - Before modifying `sanity.config.ts`.
  - Before deleting any schema definition file.
- **Never:**
  - Hardcode API tokens (use `process.env`).
  - Use loose types (`any`) for Sanity content.
