---
title: Sanity Deploys
description: Rules for running `sanity deploy` on Studios, App SDK apps, and Dashboard apps (defineApplication) so every deploy updates the same deployment instead of creating a duplicate, including checking deployment.appId in sanity.cli.ts, saving the ID the first deploy prints, and what to do when the CLI prompts or fails about existing deployments.
---

# Sanity Deploys

`sanity deploy` picks its target from `sanity.cli.ts`. When nothing there names an existing deployment, the CLI either creates a new one or asks which one to update, and the first choice it offers is the new one. An agent that takes that choice, passes `--create`, or invents a `--url` hostname leaves the user with two copies of the same Studio or app.

`deployment.appId` is what pins the target. It works the same for Studios (Sanity-hosted or registered with `--external`), App SDK apps, and Dashboard apps (`defineApplication`), and it takes precedence over `studioHost` and `--url`. For Dashboard app config and first-deploy flags, see the `dashboard` rule.

## Boundaries

- **Always:** Read `sanity.cli.ts` first, then show the user the command and target and get their go-ahead before `sanity deploy` (see Operational Commands in SKILL.md). If `deployment.appId` is set, deploy without target flags; that updates the deployment it names.
- **Always:** When a deploy creates a deployment, save its ID as `deployment.appId` in `sanity.cli.ts`, commit the change, and tell the user the ID.
- **Ask first:** When `deployment.appId` is missing, list the existing deployments and ask the user whether one of them is this code's deployment or a new one should be created.
- **Never:** Choose "New application deployment" or "Create new studio hostname", pass `--create`, or pass a new `--url` hostname to get past that prompt or error.
- **Never:** Remove or change an existing `deployment.appId` to make a failing deploy pass. Report the error and ask.

---

## Before Deploying

| `sanity.cli.ts` | What `sanity deploy` does |
|-----------------|---------------------------|
| `deployment.appId` set | Updates that Studio or app. |
| Studio with `studioHost` only | Updates the Studio at that hostname, or creates it if the hostname is free. |
| Studio with neither | Prompts with "Create new studio hostname" first, then the project's existing Studios (or asks for a hostname when there are none). With `--yes`, fails: "No studio hostname configured". |
| App SDK app (`app: {organizationId, entry}`), no `appId` | Prompts with "New application deployment" first, then the organization's apps. With `--yes`, fails: "No `deployment.appId` configured (N existing applications to choose from)". Its suggested `--create` makes another app; do not follow it without the user's go-ahead. |
| `defineApplication`, no `appId` | Prompts the same way. With `--yes`, creates an app from `slug`, or fails with "An application already exists at slug … (app ID …)" when it is taken. |

Older configs may set `app.id`. The CLI still reads it but asks to move it to `deployment.appId`; move it.

`npx sanity@latest deploy --dry-run` reports whether a deploy would update an existing deployment or create one, without changing anything. Use it when unsure.

## When `deployment.appId` Is Missing

The interactive picker shows existing deployments by title only, and agent terminals usually cannot answer it. With `--yes`, the CLI reports only a count. There is no `sanity` command that lists deployments, so fetch them with `sanity api` (authenticated by `sanity login`):

```bash
# Studios in the project (id, appHost, title, urlType)
npx sanity@latest api 'projects/{projectId}/user-applications?appType=studio' --api-version v2024-08-01

# Classic App SDK apps in the organization (id, appHost, title)
npx sanity@latest api 'user-applications?appType=coreApp&organizationId=<orgId>' --api-version v2024-08-01
```

For a `defineApplication` app, `deploy --yes --dry-run` names the app already at the configured `slug` with its ID. Sanity MCP `get_project_studios` also lists Studios, and `npx sanity manage` opens the project's Studios page.

1. Show the user the list (title, URL or host, ID) and ask whether one of them is this Studio or app, or whether to create a new deployment.
2. Existing: save its ID as `deployment.appId`, then deploy.
3. New: deploy, then save the ID it prints. For a classic App SDK app with `--yes`, that means `--create --title "<name>"`.
4. Empty list: deploy normally; the first deploy creates it.

## After the First Deploy

The CLI prints the ID in a "Next step" or "Add `appId`" hint, and `--json` returns it as `application.id`. Write it into `sanity.cli.ts`, keeping any other `deployment` keys such as `autoUpdates`:

```typescript
import { defineCliConfig } from 'sanity/cli'

export default defineCliConfig({
  // api, app, studioHost, ...
  deployment: {
    autoUpdates: true,
    appId: 'abc123', // from the first deploy
  },
})
```

- Commit `sanity.cli.ts` so CI and other developers deploy to the same place. The ID is not a secret.
- Tell the user the ID and URL, and that the next `sanity deploy` updates this deployment.
- If one codebase deploys several Studios or apps (per environment or tenant, often with `studioHost` from env vars), read `appId` from an env var such as `process.env.SANITY_STUDIO_APP_ID` and set it for each target.

For every `sanity deploy` flag, read https://www.sanity.io/docs/cli-reference/deploy.md.
