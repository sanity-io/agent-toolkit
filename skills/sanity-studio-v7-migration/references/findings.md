# Resolving what the codemod reports

`sanity-v7-migration.json` holds `{version, summary, findings}`. Each finding has a `type`, a `file` relative to the Studio and a `line`. The codemod already made every change it could do safely; what's here needs judgement.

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
- **`buildLegacyTheme`:** rebuild the theme with `buildTheme` from `@sanity/themer` and pass it to the workspace's `theme`. Map `--brand-primary` or `--focus-color` to the accent colour, `--black` to text and `--white` to background, and check the option names in `@sanity/themer`'s types once it's installed. The codemod doesn't know about this dependency: add `@sanity/themer` yourself in step 4. The legacy theme had no dark scheme: ask the user for dark colours, or say you used the defaults.
- **`createAuthStore(options)`:** pass `options` to the workspace's `auth` key directly, without `projectId` and `dataset`, which the workspace already sets.
- **`withRouter` / `WithRouter`:** use `const router = useRouter()` from `sanity/router` in a function component.
- **Legacy scheduled publishing exports** (`ScheduleAction`, `ScheduledBadge`, …): import them from `@sanity/scheduled-publishing`, and make sure the plugin is installed.
- **Key-value store** (`useKeyValueStore` and friends): there's no replacement. Ask the user what the stored values are for. Per-user UI preferences usually fit `localStorage`.
- **"Nothing outside Studio used it … There is no replacement":** remove the usage. If the code can't work without it, stop and ask rather than reimplement Studio internals.
- **A replacement on `sanity/_dangerously_use_private_internals_that_do_not_follow_semver/…`:** it works, but it's internal API that can change in any release. Use it only where the note allows (code that's loaded lazily, such as a tool, an input or a document view), and list it in the report.

## `unsupported`

The codemod found a module it changes but couldn't rewrite the use safely: `reason` says how it's reached (`require`, `dynamic-import`, `export-all`, or `namespace` for a namespace import used other than by reading a member), and `name` is the changed export, or `*` when it can't tell. It rewrites the members of namespace imports itself, so what's left needs a person.

Turn the use into a static named import (`import {useClient} from 'sanity'` instead of `require('sanity').useClient`), checking each name against the report's other findings and the installed v7 package. For `export * from 'sanity'`, list the names the package actually re-exports; ask if you can't tell which ones its users need.

## `config`

Grouped by the finding's `migration` id. Act on `action: "manual"` findings; `applied` ones are done.

### `scheduled-publishing`

The codemod added the plugin to the workspaces in the user's answer. A `manual` finding is a workspace it couldn't edit: it spreads in a value the codemod can't read, its `plugins` isn't a plain array, its name isn't a literal, or it inherits the plugin from a workspace that gets it. The message has the exact call to add, date format included. Add it without dropping spread-in plugins (`plugins: [...shared.plugins, scheduledPublishing({…})]`), and set `scheduledDrafts: {enabled: false}`.

A workspace that had no `scheduledPublishing` option in v6 had scheduled publishing on until now. If the user's answer leaves such a workspace out, list it in the report as a behaviour change editors will notice.

### `beta-comments`

Remove `beta.comments` either way. If it was `{v2: true}`, the Studio already used the Comments API, which is now the default: nothing else to do. Otherwise ask the user whether to keep the comments stored in the legacy add-on dataset (`comments: {legacy: true}` on the workspace) or move to the Comments API.

### `presentation-preview-url`

`previewUrl` no longer accepts a function. What replaces it depends on what the function did, so read it first:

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

### `graphql-source`

In `sanity.cli.*`, a GraphQL API that names a `source` now selects a whole workspace. Point `workspace` at the workspace that source became (see `workspace-sources`) and remove `source`.

## `moved` with `internal: true`

The codemod already moved the import to a `sanity/_dangerously_use_private_internals_that_do_not_follow_semver` entry. Don't refactor it. Check the note: entries ending in `/lazy` or `/structure` should only be imported from code that's loaded lazily. List these imports in the report as internal API the user depends on.

## Packages

- **Catalog entries** (`Update these in your package manager's catalog`): set the listed ranges in the catalog (`pnpm-workspace.yaml`, the root `package.json` for bun, `.yarnrc.yml` for yarn), then install.
- **No v7 to install:** the codemod warns `Could not look up the Studio v7 prerelease` and installs `^7`, which fails until v7 is released (npm: `ERESOLVE` with `Found: sanity@undefined`; others: `ETARGET`, `No matching version`). It names some plugin's peer range, but no plugin is at fault. Check the network, then install the packages it lists at one `next-major` version they all have (`npm view <package>@<version> version` for each).
- **Peer dependency conflicts** (`ERESOLVE` that names a real `sanity` version, unmet peer warnings): find the package whose peer range excludes `sanity@7` or the new React. Check its newer versions with `npm view <package> versions peerDependencies`. If one supports v7, use it. If none does, it blocks the migration: tell the user and ask whether to remove the plugin, wait for an update or replace it. Never install past it with `--force` or `--legacy-peer-deps` on your own.
