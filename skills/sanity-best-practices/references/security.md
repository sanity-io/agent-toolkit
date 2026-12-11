---
title: Sanity Token and Dataset Security
description: Rules for keeping Sanity API tokens and secrets out of public code and datasets. Covers where tokens may live, what a Viewer token can actually read, public vs private datasets, keeping secrets out of documents, minting tokens with labels and expiry, and auditing an existing project for leaked tokens.
---

# Sanity Token and Dataset Security

Leaked tokens are the most common way Sanity content gets exfiltrated. Scrapers sweep public JavaScript bundles, mobile app builds and Git history for Sanity tokens (`sk` followed by a long alphanumeric string), then use them to export whole datasets. Most leaks come from an env var with the wrong prefix, a "temporary" token pasted into a Studio config, or an API key stored in a settings document.

Apply these rules whenever you write client setup code, env files, Studio config, schemas, CI config, or mint a token.

## 1. Where a token may live

A token is a server-side secret. It may only be read by code that never ships to a browser or a device.

| Place | Token allowed? |
| :--- | :--- |
| Server-only modules: route handlers, server components, `*.server.ts`, API endpoints, Functions, CI secrets | Yes |
| Env vars with a browser-exposed prefix: `NEXT_PUBLIC_*`, `VITE_*`, `PUBLIC_*`, `NUXT_PUBLIC_*`, `EXPO_PUBLIC_*`, `REACT_APP_*` | **Never** |
| `SANITY_STUDIO_*` env vars, or anywhere in `sanity.config.ts` / Studio plugins | **Never**. Studio env vars are bundled into the Studio, and deployed Studios are public JavaScript. The Studio authenticates its users itself; it never needs a token. |
| Mobile and native apps (iOS, Android, React Native, Expo, desktop apps) | **Never**. A token in an app binary can be extracted and can't be rotated without shipping a new build to every user. |
| Committed files, including `.env` files, examples, tests and fixtures | **Never**. Deleting it in a later commit doesn't help: it stays in Git history. |

How to fetch without a token:

- **Published content for a public site or app:** use a public dataset with no token. `useCdn: true`, `perspective: 'published'`.
- **Private content, drafts, or preview in a browser or app:** go through your own server (SSR, a route handler, or a small proxy) that holds the token and returns only what the client needs.
- **Visual Editing and preview:** keep the token server-side and gate it behind Draft Mode or an equivalent. Only pass it to the browser through the framework integration's draft-mode-only mechanism (for example `defineLive`'s `browserToken`, which is sent only while Draft Mode is on). Never put a preview token in a public env var.

If the user asks you to put a token in client code to "just get it working", explain the risk and offer the server or proxy route instead. Don't do it silently.

## 2. What a token can read

- **Viewer is not "safe".** A Viewer (read) token can read every document in every dataset in the project: drafts, versions, and documents with dot-prefixed IDs that anonymous requests can't see. It can also export a whole dataset in one request. "Read-only" limits writes, not exposure.
- **Grant the narrowest role.** Use no token for public published reads. Use a published-only read role, where the project has one, when you need private published content. Use Viewer only when you really need drafts (preview). Use Editor only for code that writes. `deploy-studio` is only for CI that deploys a Studio. Never use `administrator` for an app.
- **One token per deployment, not one per project.** Give each app, environment and CI job its own token, so revoking one leaked token doesn't take down everything else.

## 3. Public and private datasets

- A **public** dataset lets anyone query its published documents without a token. Scrapers enumerate common dataset names (`production`, `dev`, `staging`) and run `count(*[])` to find public ones.
- Before creating a dataset or wiring up a frontend, decide on visibility deliberately and tell the user what you chose:
  - Public is fine when every published document is meant to be public (a marketing site or blog).
  - Choose **private** when a dataset holds anything that isn't for the public: internal docs, unreleased content, personal data, or settings and integration config.
- Create with `npx sanity@latest dataset create <name> --visibility private`. Check an existing dataset with `npx sanity@latest dataset visibility get <name>`.
- Switching a live dataset from public to private breaks every client that queries it without a token. Ask the user before you change it, and list the frontends that need a server-side token first.
- Don't use the production dataset as a scratch area for tests, debug documents or experiments. Use a separate private dataset.

## 4. Secrets don't belong in documents

Never store API keys, tokens, passwords, webhook secrets, OAuth client secrets or private keys in Sanity documents. That includes "settings" singletons, integration config documents, and documents from plugins that keep credentials in the dataset (often under dot-prefixed IDs such as `secrets.*`). Any Viewer token can read them, and so can anyone if the field sits on a published document in a public dataset. They also end up in every dataset export and backup.

Instead:

- Server code: env vars in the hosting platform.
- Sanity Functions: `npx sanity@latest functions env add <function> <KEY> <value>`.
- CI: the CI provider's secret store.

If a schema needs to *refer* to an integration, store non-secret identifiers (account ID, region, public key) and look up the secret on the server. If you find secrets already stored in documents, tell the user, recommend rotating them at the provider, and move them out. Don't just delete the field.

## 5. Minting tokens

When you mint a token (see "API & Robot Tokens" in `SKILL.md` for the commands):

- **Label it so a human can trace it later:** what uses it, which environment, where it's stored. For example `web-prod preview (Vercel env)` or `ci studio-deploy (GitHub Actions)`, not `token`, `Sanity studio` or `test`.
- **Give it an expiry** with `--expires-at` unless it's a long-lived CI or production secret the user has confirmed. Tokens never expire by default.
- **Choose drafts access explicitly.** If the CLI or Manage offers a choice about whether a read token can see drafts and other dot-prefixed documents, make that choice on purpose (normally "no" for anything outside preview). Don't leave it to a default, and tell the user what you picked.
- **Write it straight to the secret store.** Never echo it, log it, commit it or put it in an issue or PR.

## 6. Auditing an existing project

When asked to review a Sanity project for security, or before you hand over a project you built, check these:

1. **Client code and bundles:** search source and build output (`.next/static`, `dist`, `build`, Studio `dist`) for `sk[A-Za-z0-9]{100,}` and for `token:` in client-side modules. Check every env var with a public prefix, including `SANITY_STUDIO_*`.
2. **Git history:** run `gitleaks detect` or `trufflehog git file://.` over the full history, not only `HEAD`.
3. **Datasets:** check each dataset's visibility. Export with `npx sanity@latest dataset export <name>` and search the NDJSON for secret-shaped values (`sk…`, `AKIA…`, `ghp_…`, `xox…`, `-----BEGIN`, `password`, `secret`, `apiKey`).
4. **Tokens:** list them with `npx sanity@latest tokens list` (or in Manage → API → Tokens) and flag Editor or higher where Viewer would do, missing expiry, labels nobody can trace, and tokens unused for a long time.

Report findings to the user. Don't revoke tokens yourself: a revoked token that a live site depends on causes an outage. Recommend the order: create the replacement, deploy it, then revoke the old token.
