# v7 changes the codemod can't detect

The codemod lists these as `generalSteps`, one line each. Check each item. Most are one search; act on the ones that match and skip the rest. Searches assume the Studio directory and leave out `node_modules`.

## Environment

**Node.js 22.21 or later** (sanity#17291). Look for older versions in `package.json` `engines.node`, `.nvmrc`, `.node-version`, `.tool-versions`, CI workflows (`node-version:` in `.github/workflows/*.yml`), `Dockerfile`s and hosting config (`netlify.toml`, `vercel.json`). Raise the ones in the repository that allow anything older than 22.21 to 22.21 or later, keeping the major version they already use when it is 22 or newer, and list the files in the report. Settings outside the repository, such as a hosting dashboard's Node version, are the user's to change: name them.

**Browsers:** v7 supports browsers in Baseline 2026 and dropped its `URLPattern` polyfill (sanity#16518, sanity#16748). Nothing to change unless the Studio has its own browserslist (`browserslist` in `package.json`, `.browserslistrc`), which can use `baseline 2026 with downstream`, or custom code calls `URLPattern` and must run in older browsers. Mention it in the report: editors on older browsers need to update.

## Build and hosting

**Custom `_document` component** (sanity#16114): `ls _document.*` in the Studio root. v7 ignores it by default. Moving its changes into a Vite plugin (the `vite` option in `sanity.cli.ts`) is the long-term fix and needs a person. To keep the current behaviour for now, set `unstable_documentComponent: true` in `defineCliConfig`, and say in the report that it's a stopgap.

**Embedded or server-rendered Studio** (sanity#16659, sanity#16787): look for `<Studio` or `<StudioProvider` outside the Sanity CLI's own entry points, such as a Next.js route. Server-rendering them now suspends: wrap them in `<Suspense>`. Remove an `unstable_noAuthBoundary` prop, since the Studio always renders its own sign-in now, and ask the user how their app handled sign-in if it relied on that prop.

## Behaviour changes in Studio APIs

**Validation and permission hooks use a shared listener** (sanity#16066, sanity#16102). Search for `useValidationStatus`, `useSetImmediateValidation`, `.validation(` and `useDocumentPairPermissions`. By default they now see saved changes only. Where one sits in a custom input, document action or document view for the document being edited, and has to react to unsaved edits as before, pass `{listener: 'document'}` (the same listener for both validation hooks). Elsewhere (lists, dashboards, tools that show many documents), leave the default.

**`CurrentUser.role` is optional** (sanity#15617). The type checker reports each read. Use `currentUser.roles` (an array of `{name, title}`), or handle `undefined`.

**Removed document pane and store APIs.** Search for each; the type checker reports them too.

- `forcedVersion` on structure pane props (sanity#13886): wrap the pane in `PerspectiveProvider` with `selectedPerspectiveName`.
- `WorkspaceSummary.schema`, from `useWorkspaces` and similar (sanity#16496): read the schema from the loaded workspace (`useWorkspace().schema`) instead.
- `unstable_observePathsDocumentPair` (sanity#16235): combine `unstable_observeDocumentPairAvailability` and `observePaths` from `useDocumentPreviewStore()`.

**Cross-dataset references:** v7 removed the `__experimental_search` option. No documented replacement exists, so remove it and mention it in the report.

## Dependencies

**i18next 27 and react-i18next 18** (sanity#16749). If the project depends on `i18next` or `react-i18next` directly, upgrade them to those majors. Custom locale bundles with empty-string translations now fall back to English: search for `: ''` in locale resource files and ask whether those were deliberate.

**Plugins.** The codemod upgrades every `sanity-plugin-*` and `@sanity/*` plugin to its latest version, except `@sanity/ui` and `@sanity/icons`, which it keeps at the project's versions, unless that version's peer dependencies don't fit the Studio (such as a framework major it doesn't use): it keeps those as they are and lists them under `packages`. It stops before a plugin's major upgrade until you've dealt with it (`references/major-upgrades.md`). After installing, check each plugin's `peerDependencies` (`npm view <package> peerDependencies`) for `sanity` 7. One that doesn't list it may still work, but say so in the report so the user knows what to test.
