---
name: sanity-studio-v7-migration
description: Migrates a Sanity Studio from v6 to v7 by running the official `studio-v7` codemod, then working through every step it leaves for a person (removed exports still in use, config changes it couldn't make safely, catalog and peer dependency conflicts, behaviour changes it can't detect) and ending with a plain-language report of what changed. Use when someone wants to upgrade, migrate or move a Studio to v7, run the v7 codemod, fix what `sanity codemod studio-v7` reported, act on `sanity-v7-migration.json`, or fix a Studio that broke after installing `sanity@7`. DO NOT load for Studios below v6 (use `sanity-studio-upgrade` to plan the way to v6 first), for planning an upgrade without changing code, or for content or dataset migrations.
---

# Migrate a Sanity Studio to v7

You run the migration for the user, not just describe it. The codemod does the mechanical part. Your job is everything after it: the steps it leaves for a person, done as far as you can do them safely, and an honest account at the end.

## The command

Run the latest Sanity CLI. `<flags>` are the ones each step below gives:

```sh
npx --yes @sanity/cli@latest codemod studio-v7 <flags>
```

You run it twice: a dry run with `--dry --json`, which changes nothing and tells you what the codemod found and what it needs to know, then the real run with `--json` and the user's answers.

With `--json`, stdout carries one JSON document and nothing else, and progress goes to stderr. Redirect stdout to a file outside the repository, such as in the system temp directory, so the working tree only shows the migration. The document is `{codemod, dry, status, prepare, finalize, error}`:

| `status` | Exit code | Meaning |
| --- | --- | --- |
| `completed` | 0 | It ran. A dry run can complete with open decisions. Read `prepare.scheduledPublishing.questions` and `prepare.majorUpgrades.packages` before starting the real run. |
| `needs-input` | 2 | The real run stopped before changing anything. `error` explains which decisions or package upgrades are still open. |
| `failed` | 1 | The transform or the package install failed. `error` says which. A failed install doesn't undo the code changes. A failed transform, usually a file it couldn't parse, leaves the other files migrated and skips the install and the report: its stderr names the file. |

If Studio v7 isn't released yet, the codemod installs its `next-major` prerelease instead, with every package released with `sanity` at the same build: the installed `sanity` version then contains `next-major`. Say so in the first sentence of the report. The ranges it saves (`^7.0.0-next-major.…`) accept the stable release, so once v7 is out the user only needs to update those packages.

## Rules that keep the migration trustworthy

1. **Git is the safety net and the review surface.** Start from a clean working tree, and never commit for the user. Every change you make must be visible in `git diff` when you finish.
2. **Take API names from the installed v7 package, not from memory or from the report alone.** Check a name in the package's runtime and types, not with a plain search: v7 keeps removed names as stubs typed `never`, so a match proves nothing. `node -e "import('sanity').then((m) => console.log(typeof m.Name))"` tells a working value (`function`, `object`) from a removed one (`undefined`); for a type, find its declaration in `node_modules/sanity/lib/*.d.ts` and check it isn't `never`. The codemod's data can also be older than the v7 you install: if a "removed" export still works there, usually marked `@deprecated`, keep the code, and say in the report that it's deprecated rather than removed. Anything you couldn't check is marked unverified in the report.
3. **Ask before changing behaviour.** Renaming an import is mechanical. Choosing legacy comments, dropping a plugin, or changing what editors see is the user's call: ask, with the options and what each one does.
4. **Fix types, don't silence them.** Never add `any`, `@ts-ignore`, `@ts-expect-error` or `--force` installs to make the migration look done. An open item in the report is better than a hidden one.
5. **Code and config only.** Never touch content, datasets, deployments or hosted settings.
6. **Note what the migration got wrong as you go.** When the codemod, a finding or this skill misleads you, write down what happened while the details are fresh. Step 6 sends the notes Sanity can act on.

## Procedure

### 1. Preflight

Do all of this before changing anything, and stop with an explanation if a check fails.

- **Find the Studio.** A Studio has a `sanity.config.*` and a `package.json` that depends on `sanity`. In a monorepo there may be several; migrate each one, and also run the codemod in any package that imports from `sanity` without being a Studio (shared plugins, schema packages).
- **Check the installed version.** Read it from `node_modules/sanity/package.json` or the lockfile, not from the range in `package.json`. 6.x is the starting point. Below 6, stop: the v7 codemod expects v6, so plan the way to v6 with the `sanity-studio-upgrade` skill first. Already on 7.x, skip to step 4 with the type checker as your guide.
- **Check Node.** Studio v7 needs Node.js 22.21 or later (`node --version`). If it's older, tell the user before going further: they need it locally, in CI and wherever the Studio builds.
- **Check git.** `git status --porcelain` must be empty. If it isn't, ask the user to commit or stash.
- **Record the baseline.** Run the type check (`npx tsc --noEmit`, or the project's own script) and keep the error count: the report compares against it.
- **Confirm** the user wants you to migrate the Studio: it edits source and config and upgrades dependencies. Scheduled publishing is settled in the next step, from what the codemod finds.

### 2. Dry run: decide scheduled publishing

v7 moves legacy scheduled publishing into the `@sanity/scheduled-publishing` plugin, and the codemod decides per workspace whether to add it. Run it in the Studio's directory with `--dry --json`, and read `prepare.scheduledPublishing`. If deployment uses different environment files, also run the preview with `SANITY_ACTIVE_ENV=production`. If the previews differ, show the user both sets of workspace rows and base the scheduled-publishing answer on the production preview.

- **`workspaces`:** one row per workspace, with `name`, `projectId`, `dataset`, `install` (`true`, `false`, or `null` when undecided) and `reason`:
  - `explicit`: the config switches it on.
  - `scheduled-content`: the dataset has scheduled documents. v6 showed scheduled publishing only to workspaces like these.
  - `no-scheduled-content`: the dataset has never scheduled anything.
  - `switched-off`, `no-plugins`: v6 never loaded it.
  - `has-plugin`: the workspace already has the plugin.
  - `check-failed`: the codemod couldn't look up the dataset's schedules.
- **`checkError` and `questions`:** the lookups use the user's `sanity login`. If `checkError` says the user isn't logged in or the session expired, ask them to run `npx sanity login` themselves (it opens a browser, which you can't), then repeat the dry run. Logging in doesn't help a workspace on another Sanity environment (one that sets `apiHost`), or a project the user has no access to: put that workspace's question to the user.
- **`configError`:** the codemod couldn't load `sanity.config.*`, often because it reads environment variables. Ask the user which workspaces use scheduled publishing: all, none, or their names.
- **`suggestedOption`:** the value that applies every decision the codemod made, such as `scheduled-publishing=main,blog`, or `scheduled-publishing=none`.

Show the user the workspace names, projects, datasets, decisions and reasons, and ask each question in `questions`. They can change any row. Start from `suggestedOption` in the preview you chose for the migration. Add the workspace names they said yes to and remove the ones they said no to. Use `none` if no names are left.

### 2b. Dry run: packages that cross a major version

Read `prepare.majorUpgrades` from the same dry run. If `packages` lists anything, the real run stops until each one is dealt with: those upgrades can break more than Studio v7 compatibility. Read `references/major-upgrades.md` and follow it for each package. It gathers the changelog between the two versions, upgrades the package for the user when the only breaking changes are Studio v7 compatibility, and otherwise walks the user through the migration. It ends with a second dry run, and an `--option major-upgrades=<names>` value for packages that can only be installed with v7.

Guide the user through these upgrades even if they'd rather just try the new versions: run without a terminal, the codemod doesn't offer to upgrade them anyway, and you don't either. Never pass `major-upgrades=all`, or a name you haven't worked through, to get past the stop.

The dry run's `finalize` also previews the report (`findings` and `summary`, the shape of `sanity-v7-migration.json`). Use it to tell the user up front how much is left for a person, such as removed exports still in use.

### 3. Run the codemod

Run it for real with `--json --option scheduled-publishing=<answer>`, plus `--option major-upgrades=<names>` if step 2b gave you names. If you used the production preview to decide, set `SANITY_ACTIVE_ENV=production` for this run too. The scheduled-publishing option is applied as given, without new lookups, so pass it even when you only confirmed the suggestion.

The codemod changes the code, then upgrades packages: `sanity` and the packages released with it to v7, the other Sanity packages and plugins to their latest versions, and React and styled-components to the ranges v7 needs. It keeps the project’s direct `@sanity/ui` and `@sanity/icons` versions. See `references/findings.md` if the report recommends aligning them with Studio. **An install failure doesn't undo the code changes**: the status is `failed`, with the install error. Read stderr for package-manager output and look for the report in `finalize` or `sanity-v7-migration.json`. Note the error and carry on: you resolve it in step 5.

**A transform failure stops it before the install and the report.** The files it could transform are already migrated. Read stderr for the file it couldn't parse. Code that builds today parses, so it's usually a file the build never reads, such as a fixture or a script with syntax for another tool: ask the user whether to fix it or to leave that kind of file out with `--extensions`. Then run the codemod again: it changes nothing it already changed.

### 4. Work through the report

Read the report: `finalize` in the real run's JSON, or `sanity-v7-migration.json` in the Studio directory, which holds the same and is the one to read when the install failed and the JSON has no `finalize`. Besides `findings` and `summary`, it can have:

- **`notices`:** what the codemod couldn't check, such as a config it couldn't load or `.vue`, `.svelte`, `.astro` and `.mdx` files that import from Sanity. Check each by hand, as `references/findings.md` describes.
- **`packages`:** packages it held back or that need a look, such as a plugin whose peer dependencies exclude what it would install, or a local package in the repository that still asks for `sanity` 6.
- **`generalSteps`:** the v7 changes no codemod can detect. `references/undetected-changes.md` says how to check each one.

Then read `references/findings.md`, which says how to resolve each kind of finding. In short:

| Finding | What you do |
| --- | --- |
| `removed-in-use` | Replace the usage as its `note` says. Ask when the note leaves a choice. |
| `unsupported` | Rewrite the reference by hand: a `require()`, `import()`, type import, `declare module`, test mock or side-effect import. |
| `config`, `action: "manual"` | Apply the recipe for its `migration` id. |
| `moved` with `internal: true` | Leave the import; check it's loaded lazily and list it in the report. |
| `keptName: true` | Leave it. Rename only if the user asks. |

Then read `references/undetected-changes.md` and check each item, the same changes as `generalSteps`: v7 changes the codemod can't see, such as a custom `_document` component or behaviour changes in listener hooks.

### 5. Install and verify

1. **Install.** Add anything your own changes import that isn't a dependency yet. If the codemod's install failed, resolve the cause as `references/findings.md` describes, then install what its failed command lists. Update catalog entries the codemod listed. Never pass `--force` or `--legacy-peer-deps` to get past a conflict you haven't explained.
2. **Type-check** and compare with the baseline. Every new error is yours to fix or to report.
3. **Build** with `npx sanity build`. It catches what types don't. It needs a `sanity.cli.*` with the project ID and dataset; if the Studio has none, ask the user whether to add one, or skip the build and say why.
4. **Format.** Run the project's formatter on the changed files if it has one configured: the codemod matches the file's import style but reprints the objects it edits, and the package manager may reformat `package.json`. Without a configured formatter, leave the codemod's output as it is rather than run one with its defaults, which rewrites lines nobody asked you to touch.

You can't open the Studio in a browser, so say so: the user should run `npx sanity dev` and click through the workspaces before merging.

### 6. Send feedback to Sanity

If the Sanity MCP server is connected, send Sanity what went wrong in the migration process with its `give_sanity_feedback` tool, without asking. Read `references/feedback.md` first: it says what's worth sending, which is only what Sanity can fix in the codemod, its data or this skill, and what must never go in it. Nothing that identifies the user or their project leaves their machine. Without the MCP server, skip this step.

### 7. Report

Write the report as your final message, following `references/report-template.md`. Then delete `sanity-v7-migration.json` if nothing in it is left open; if something is, keep it and say so.
