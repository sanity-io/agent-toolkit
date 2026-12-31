# v7 changes the codemod can't detect

The codemod lists these as `generalSteps`, one line each. Check each item. Most are one search; act on the ones that match and skip the rest. Searches assume the Studio directory and leave out `node_modules`.

## Environment

**Node.js 22.21 or later** (sanity#17291). Look for older versions in `package.json` `engines.node`, `.nvmrc`, `.node-version`, `.tool-versions`, CI workflows (`node-version:` in `.github/workflows/*.yml`), `Dockerfile`s and hosting config (`netlify.toml`, `vercel.json`). Raise the ones in the repository that allow anything older than 22.21 to 22.21 or later, keeping the major version they already use when it is 22 or newer, and list the files in the report. Settings outside the repository, such as a hosting dashboard's Node version, are the user's to change: name them.

**Browsers:** v7 supports browsers in Baseline 2025 and dropped its `URLPattern` polyfill (sanity#17241, sanity#16748). Nothing to change unless the Studio has its own browserslist (`browserslist` in `package.json`, `.browserslistrc`), which can use `baseline 2025 with downstream`, or custom code calls `URLPattern` and must run in older browsers. Mention it in the report: editors on older browsers need to update.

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

**Plugins.** The codemod checks whether the latest versions can install together and lists held packages under `packages`. Read `references/major-upgrades.md` when it flags a major upgrade. After installing, check the installed version of every plugin for a `peerDependencies.sanity` range that includes 7. List any plugin with a missing or incompatible range under **Things to know** in the report and tell the user what to test. For held packages, also check `dependencies.sanity` for an older Studio copy. Build with `npx sanity build --no-auto-updates` to catch imports of removed exports in plugin code. If the embedded Studio runs under an edge runtime, also test server rendering there. A browser build can succeed even if the runtime cannot load a dependency's WebAssembly module.

**SvelteKit.** If `@sanity/sveltekit` still installs Sanity 6, the embedded Studio can run on v6 even after the app upgrades to v7. Check `dependencies.sanity` as well as the peer dependencies. When moving from 2.x to 3.x, import `handlePreviewMode` and `PreviewMode` from `@sanity/sveltekit/preview` and `SanityStudio` from `@sanity/sveltekit/studio`. Check the host app’s SvelteKit peer range and build the app before calling the migration complete.
