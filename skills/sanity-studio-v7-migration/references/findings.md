# Resolving what the codemod reports

`sanity-v7-migration.json` holds `{version, summary, findings, generalSteps}`, and `notices` and `packages` when there are any: the same as `finalize` in the codemod's `--json` output. Each finding has a `type`, a `file` relative to the Studio and a `line`. The codemod already made every change it could do safely; what's here needs judgement.

`git diff` is your record of what the codemod changed and `git show HEAD:<file>` of what was there before. Several recipes below rely on it.

## `removed-in-use`

The import is still in the file and the code won't build. The finding's `note` says what replaces the export, and `pr` links the pull request that removed it.

1. Open the file at the line and find every use of the name.
2. Do what the note says, after checking it against the installed v7 package as `SKILL.md` rule 2 describes. If the removed export still works there (the codemod's data can be older than the installed build), keep the code and report it as deprecated.
3. Remove the old name from the import.

Notes that need more than a rename:

- **`useSource`, `Source`, `SourceOptions`:** use `useWorkspace` and `Workspace`; they have the same properties. `SourceProvider`: remove the wrapper and keep its children, since Studio provides the workspace.
- **A removed export the file re-exports** (`export {SourceProvider}`): search the repository for importers before removing it, and fix them the same way. If the package is published for others to use, removing an export is a breaking change for them: say so in the report.
- **`WithReferringDocuments`:** it was a render-prop component; `useReferringDocuments(id, [])` is a hook. Move the render function's body into a component that calls the hook. The hook returns `{referringDocuments, isLoading}`, the same values the render prop received, so keep whatever the old code did with `isLoading`.
- **`buildLegacyTheme`:** v7 still exports it, deprecated: Studio v8 removes it. Keep the theme as it is, and list it under "Things to know" in the report. Rebuild it with `buildTheme` from `@sanity/ui/theme` or `@sanity/themer` only if the user asks: it takes different input, and the legacy theme had no dark scheme.
- **`createAuthStore(options)`:** the codemod already replaced `auth: createAuthStore({…})` in `sanity.config.*` when every option is one `auth` takes. What's left passes another option, such as `clientFactory`, or calls it elsewhere. Pass the options `AuthConfig` lists (`loginMethod`, `providers`, `redirectOnSingle`, `apiHost`) to the workspace's `auth` key, drop `projectId` and `dataset`, which the workspace already sets, and ask the user about the rest: v7 has no place for them.
- **`withRouter` / `WithRouter`:** use `const router = useRouter()` from `sanity/router` in a function component.
- **Legacy scheduled publishing exports** (`ScheduleAction`, `ScheduledBadge`, …): import them from `@sanity/scheduled-publishing`, and make sure the plugin is installed.
- **Key-value store** (`useKeyValueStore` and friends): there's no replacement. Ask the user what the stored values are for. Per-user UI preferences usually fit `localStorage`.
- **"Nothing outside Studio used it … There is no replacement":** remove the usage. If the code can't work without it, stop and ask rather than reimplement Studio internals.
- **A replacement on `sanity/_dangerously_use_private_internals_that_do_not_follow_semver/…`:** it works, but it's internal API that can change in any release. Use it only where the note allows (code that's loaded lazily, such as a tool, an input or a document view), and list it in the report.

## `unsupported`

The codemod found a reference to a module it changes but couldn't rewrite it safely. `name` is the changed export, or `*` when it can't tell, and `note` says what happened to that export. `removedEntry: true` means v7 has no such entry at all, as with `sanity/desk`: every reference to it breaks, so none can stay. `reason` says how the module is reached:

| `reason` | Example | What to do |
| --- | --- | --- |
| `require`, `dynamic-import` | `require('sanity').useClient`, `await import('sanity/desk')` | Turn it into a static named import from each export's v7 entry. Keep a dynamic import dynamic if the code loads it lazily on purpose: point it at the new entry instead. |
| `export-all` | `export * from 'sanity'` | List the names the package actually re-exports. Ask if you can't tell which ones its users need. |
| `namespace` | `import * as sanity from 'sanity'`, passed around whole | Import the names it uses instead. The codemod already rewrote member reads like `sanity.useClient`. |
| `import-type` | `import('sanity/desk').StructureBuilder` in a type | Point it at the entry the name moved to, with its new name: `import('sanity/structure').StructureBuilder`. |
| `import-equals` | `import desk = require('sanity/desk')` | Rewrite as a named import. |
| `declare-module` | `declare module 'sanity/desk' {…}` | Move the augmentation to the entry that declares the interface on v7, and check the interface still exists there. |
| `side-effect` | `import 'sanity/desk'` | Remove it if the entry is gone (`removedEntry`), since v7 fails the build on it. Otherwise point it at the new entry. |
| `module-path` | `vi.mock('sanity/desk')`, `jest.mock(…)`, `require.resolve(…)` | Point the path at the entry the mocked names moved to. A mock factory that returns several names may need one mock per entry. |

Check each name against the report's other findings and the installed v7 package.

## `config`

Grouped by the finding's `migration` id. Act on `action: "manual"` findings; `applied` ones are done.

A finding about a workspace "built where the codemod can't edit it", or that "gets options from code the codemod can't follow", is about config written in a module the config imports, a function call, or a spread of an imported object. The codemod loaded the config to see the workspace, so the rest of the message is what applies to it. Find where that workspace's options are written (follow the config's imports, or search for the option named in the message), and make the change there. If that code is shared with other workspaces or other apps, check the change is right for all of them.

A finding with a `plugin` is about options a plugin sets, which Studio applies to every workspace that uses the plugin and doesn't set the option itself. The codemod migrates plugins the project builds with `definePlugin`, in any file, and what's left there is a normal finding in the plugin's file. A finding with `loaded: true` comes from the loaded config instead: the plugin comes from a package, or is built where the codemod can't follow. Find out which (search the project for the plugin's `name`):

- **The project's own code:** make the change in the plugin, as the message says.
- **A package:** check for a version that supports Studio v7 (`npm view <package> versions peerDependencies`) and use it. If there's none, set the option on each workspace the message names instead, which wins over a plugin, and list the package under "Things to know" in the report.

When the codemod couldn't load the config at all, `notices` says so, and only workspaces written out in `sanity.config.*` were migrated. Find the others by hand and check them against every `migration` below.

### `scheduled-publishing`

The codemod removed the `scheduledPublishing` option from every workspace, since v7 ignores it, and added the plugin to the workspaces in the answer you passed. A `manual` finding is a workspace it couldn't edit:

- It couldn't find the workspace in the file: the workspaces come from another module or a function call, or the name comes from an environment variable and the workspaces aren't a plain list. The message names the workspace.
- Its `plugins` isn't a plain array, or it spreads in a value the codemod can't read.
- It inherits the plugin from a workspace that gets it, but wasn't in the answer.

The message has the call to add. Add `scheduledPublishing()` from `@sanity/scheduled-publishing`, keeping the workspace's old `inputDateTimeFormat` (it's in `git show HEAD:<file>`), without dropping spread-in plugins (`plugins: [...shared.plugins, scheduledPublishing({…})]`), and set `scheduledDrafts: {enabled: false}`, so the plugin's Schedule action is the only one. For an inherited plugin, ask the user whether that workspace should keep it; if not, give it its own `plugins` without it.

### `beta-comments`

The codemod usually handles this itself: it removes `{v2: true}`, since the Comments API is now the default, and replaces anything else it can read with `comments: {legacy: true}`, which keeps the comments stored in the legacy add-on dataset. List that as a decision in the report, and ask the user whether to remove it and move to the Comments API.

A `manual` finding is a value it couldn't read, a workspace that already sets `comments`, or a plugin that sets `beta.comments`:

- **A workspace:** remove `beta.comments`. If it wasn't `{v2: true}`, ask the user which comments to keep, and set `comments: {legacy: true}` for the legacy ones, merged into an existing `comments` object.
- **A plugin** (the finding has a `plugin`): a plugin can't set `comments`. Unless it sets `v2: true`, ask the user the same question, and set `comments: {legacy: true}` on each workspace that uses the plugin and doesn't set `beta.comments` itself. Remove `beta.comments` from the plugin if it's the project's own code.

### `presentation-preview-url`

`previewUrl` no longer accepts a function. The finding points at the `previewUrl` option, whether the function is written inline, declared in the file and passed by name, or imported. When the message says the value "comes from code the codemod can't see", find out what it is first: if it's already a string or an object, nothing needs to change. What replaces a function depends on what it did, so read it first:

- **It only builds the URL Presentation opens** (it returns a URL and uses at most `client`, the way most hand-written ones do): move it unchanged to `previewUrl: {initial: <the function>}`. v7 calls `initial` with `{client, origin}`. This keeps the behaviour: in v6, Presentation used the function form only for the first URL and never for turning draft mode on.
- **It was built with `definePreviewUrl`, or reads `previewUrlSecret` / `previewSearchParam`:** it turned on draft mode itself, through a route in the front end. Rewrite it as `{initial: '<the page to open>', previewMode: {enable: '<that route>'}}`, taking both from the old call (`preview` and `draftMode.enable` in `definePreviewUrl`).

Check the option names in `PreviewUrlResolverOptions` in `node_modules/sanity`. Show the user the old function and your rewrite in the report.

### `unstable-tasks`, `document-comments`, `react-activity-mode`

The workspace sets both the old key and its v7 name, so the codemod didn't merge them. Show the user both values and ask which to keep; then remove the old key.

### `workspace-sources`

v7 has no workspace sources: each workspace has one project, dataset and schema.

- **One source, in a workspace that spreads in shared config:** check what the spread provides, then move the source's options (`schema`, `plugins`, …) onto the workspace and remove `unstable_sources`.
- **Several sources, or one with a different project or dataset:** each extra source becomes a workspace of its own. Ask the user for its `name`, `title` and `basePath`, since they become URLs editors use.
- Code that read `workspace.unstable_sources[n]` for another dataset should use a client instead: `useClient({apiVersion}).withConfig({dataset})`.

### `create-auth-store`

The codemod replaced `auth: createAuthStore({…})` with its options where it could. A `manual` finding is one of these:

- **It passes an option `auth` doesn't take:** see `createAuthStore` under `removed-in-use`.
- **It was given a different project or dataset than the workspace,** or the codemod couldn't tell (two different environment variables, say): Studio v7 always signs editors in to the workspace's project and dataset, so sign-in may now go elsewhere. Show the user both values, from `git show HEAD:<file>` if the codemod already removed them, and ask which project and dataset editors should sign in to. If it's the one `createAuthStore` had, the workspace's `projectId` or `dataset` has to change, which also changes where its content comes from: confirm that first, and never change it without asking.

### `structure-tool-source`

Studio v7 removes `structureTool`'s `source` option: panes always show the workspace. The codemod removed it wherever it could read the options. A `manual` finding passes options it couldn't read, such as an imported object: find where they're built and remove `source` there. If `source` named anything but the workspace's only source, the tool now shows the workspace's content instead: say so in the report, alongside the `workspace-sources` finding for that workspace.

### `graphql-source`

In `sanity.cli.*`, a GraphQL API that names a `source` now selects a whole workspace. Point `workspace` at the workspace that source became (see `workspace-sources`) and remove `source`.

## `notices`

- **The config couldn't be loaded:** see `config` above.
- **Files it can't parse** (`.vue`, `.svelte`, `.astro`, `.mdx`): open each listed file and update its imports from `sanity` by hand, as the codemod would. When the same name appears in a `moved`, `replaced` or `removed-in-use` finding for another file, do the same here; otherwise look it up in the installed v7 package, as `SKILL.md` rule 2 describes.

## `moved` with `internal: true`

The codemod already moved the import to a `sanity/_dangerously_use_private_internals_that_do_not_follow_semver` entry. Don't refactor it. Check the note: entries ending in `/lazy` or `/structure` should only be imported from code that's loaded lazily. List these imports in the report as internal API the user depends on.

## Packages

- **`@sanity/ui` and `@sanity/icons`.** Compare the project's installed versions with the ranges in the installed v7 Studio's manifest. If they are below those ranges, aligning them can let the package manager share one copy. Check the app's own imports and ask before moving them across a major version.
- **Listed in both sections** (`packages`: "`<name>` is listed in both `dependencies` and `devDependencies`"): the codemod upgraded the `dependencies` entry only, so the package manager doesn't move it or update one catalog entry twice. Remove the stale `devDependencies` entry, and leave its catalog alone if it names one: other packages in the workspace may use it. Then install.
- **Held-back packages** (`packages` in `finalize`: "Kept `<name>` as it is"): the codemod didn't upgrade a package whose latest version needs a peer the Studio doesn't have, such as a newer framework major. Leave it unless the user wants to upgrade that peer too. Check the kept version’s installed `dependencies.sanity` and `peerDependencies.sanity`. A hard dependency on v6 can install a second copy even when the app declares v7. Resolve any conflict before shipping and build with `npx sanity build --no-auto-updates` to check for imports of removed exports.
- **Local packages** (`packages`: "declares `sanity` … as a peer"): a package in the same repository, such as a shared plugin, still asks for `sanity` 6. Run the codemod in that package too, then widen its `sanity` peer and dev ranges to include 7.
- **Older Studio copies.** If a sibling workspace still declares Sanity v6, update that workspace when it is ready and reinstall from the workspace root. Check which version the affected app and any hoisted plugins actually resolve.
- **pnpm workspace root:** when the Studio's directory is the root of a pnpm workspace, the codemod installs with `--workspace-root`. If an install still fails with `ERR_PNPM_ADDING_TO_ROOT`, rerun its command with `-w`.
- **Catalog updates** (`packages`: "Updated the catalog in …"): the codemod set the new ranges in the workspace's catalog (`pnpm-workspace.yaml`, `.yarnrc.yml`, or the root `package.json` for bun) and installed. The catalog is shared: every other package in the workspace that uses those entries now gets the new versions too. Check whether any of them is another app or package that isn't ready for Studio v7, and list them in the report.
- **Catalog entries it couldn't update** (`packages`: "Update these in your package manager's catalog"): the catalog file or the entry wasn't where the codemod looks. Set the listed ranges where the workspace defines its catalog, then install.
- **No v7 to install:** the codemod warns `Could not look up the Studio v7 prerelease` and installs `^7`, which fails until v7 is released (npm: `ERESOLVE` with `Found: sanity@undefined`; others: `ETARGET`, `No matching version`). It names some plugin's peer range, but no plugin is at fault. Check the network, then install the packages it lists at one `next-major` version they all have (`npm view <package>@<version> version` for each).
- **Peer dependency conflicts** (`ERESOLVE` that names a real `sanity` version, unmet peer warnings): find the package whose peer range excludes `sanity@7` or the new React. Check its newer versions with `npm view <package> versions peerDependencies`. If one supports v7, use it. If none does, it blocks the migration: tell the user and ask whether to remove the plugin, wait for an update or replace it. Never install past it with `--force` or `--legacy-peer-deps` on your own.
