---
name: sanity-studio-v7-migration
description: Migrates a Sanity Studio from v6 to v7 by running the official `studio-v7` codemod, then working through every step it leaves for a person (removed exports still in use, config changes it couldn't make safely, catalog and peer dependency conflicts, behaviour changes it can't detect) and ending with a plain-language report of what changed. Use when someone wants to upgrade, migrate or move a Studio to v7, run the v7 codemod, fix what `sanity codemod studio-v7` reported, act on `sanity-v7-migration.json`, or fix a Studio that broke after installing `sanity@7`. DO NOT load for Studios below v6 (use `sanity-studio-upgrade` to plan the way to v6 first), for planning an upgrade without changing code, or for content or dataset migrations.
---

# Migrate a Sanity Studio to v7

You run the migration for the user, not just describe it. The codemod does the mechanical part. Your job is everything after it: the steps it leaves for a person, done as far as you can do them safely, and an honest account at the end.

## The command, and the preview period

```sh
npx --yes https://pkg.pr.new/sanity-io/cli/@sanity/cli@ca18f05 codemod studio-v7 --option scheduled-publishing=<answer>
```

`<answer>` is the user's answer from preflight: `all`, `none`, or the names of the workspaces that use scheduled publishing, comma separated (`main,blog`). The codemod adds the plugin to exactly those workspaces, keeps each one's date format, and reports any it can't edit.

This is a preview build of the Sanity CLI, and Studio v7 is not released yet. Until it is, the codemod installs v7's `next-major` prerelease (`Studio v7 isn't released yet, so this installs its next-major prerelease, …`), with every package released with `sanity` at the same build. Say in the first sentence of the report that the Studio now runs a v7 **prerelease**. The ranges it saves (`^7.0.0-next-major.…`) accept the stable release, so once v7 is out the user only needs to update those packages.

Once `studio-v7` ships in a CLI release, the command is `npx sanity@latest codemod studio-v7 --option scheduled-publishing=<answer>`, it installs `^7`, and this paragraph no longer applies.

## Rules that keep the migration trustworthy

1. **Git is the safety net and the review surface.** Start from a clean working tree, and never commit for the user. Every change you make must be visible in `git diff` when you finish.
2. **Take API names from the installed v7 package, not from memory or from the report alone.** Check a name in the package's runtime and types, not with a plain search: v7 keeps removed names as stubs typed `never`, so a match proves nothing. `node -e "import('sanity').then((m) => console.log(typeof m.Name))"` tells a working value (`function`, `object`) from a removed one (`undefined`); for a type, find its declaration in `node_modules/sanity/lib/*.d.ts` and check it isn't `never`. The codemod's data can also be older than the v7 you install: if a "removed" export still works there, usually marked `@deprecated`, keep the code, and say in the report that it's deprecated rather than removed. Anything you couldn't check is marked unverified in the report.
3. **Ask before changing behaviour.** Renaming an import is mechanical. Choosing legacy comments, dropping a plugin, or changing what editors see is the user's call: ask, with the options and what each one does.
4. **Fix types, don't silence them.** Never add `any`, `@ts-ignore`, `@ts-expect-error` or `--force` installs to make the migration look done. An open item in the report is better than a hidden one.
5. **Code and config only.** Never touch content, datasets, deployments or hosted settings.

## Procedure

### 1. Preflight

Do all of this before changing anything, and stop with an explanation if a check fails.

- **Find the Studio.** A Studio has a `sanity.config.*` and a `package.json` that depends on `sanity`. In a monorepo there may be several; migrate each one, and also run the codemod in any package that imports from `sanity` without being a Studio (shared plugins, schema packages).
- **Check the installed version.** Read it from `node_modules/sanity/package.json` or the lockfile, not from the range in `package.json`. 6.x is the starting point. Below 6, stop: the v7 codemod expects v6, so plan the way to v6 with the `sanity-studio-upgrade` skill first. Already on 7.x, skip to step 3 with the type checker as your guide.
- **Check Node.** Studio v7 needs Node.js 24.11 or later (`node --version`). If it's older, tell the user before going further: they need it locally, in CI and wherever the Studio builds.
- **Check git.** `git status --porcelain` must be empty. If it isn't, ask the user to commit or stash.
- **Record the baseline.** Run the type check (`npx tsc --noEmit`, or the project's own script) and keep the error count: the report compares against it.
- **Ask what only the user knows,** in one message:
  - Confirm they want you to migrate the Studio: it edits source and config and upgrades dependencies.
  - Which workspaces use scheduled publishing (scheduling documents to publish later)? Name the workspaces from the config. In v7 it's the `@sanity/scheduled-publishing` plugin, added per workspace.

### 2. Run the codemod

Run the command in the Studio's directory, with the user's scheduled publishing answer. Without `--option`, a non-interactive shell makes the codemod guess (`Assuming…`), so always pass it.

The codemod then upgrades packages: `sanity` and the packages released with it to v7, the other Sanity packages and plugins to their latest versions, and React and styled-components to the ranges v7 needs. **An install failure doesn't undo the code changes**: the codemod still prints its report and writes `sanity-v7-migration.json`, then exits with an error. Note the error and carry on: you resolve it in step 4.

### 3. Work through the report

Read `sanity-v7-migration.json` in the Studio directory and `references/findings.md`, which says how to resolve each kind of finding. In short:

| Finding | What you do |
| --- | --- |
| `removed-in-use` | Replace the usage as its `note` says. Ask when the note leaves a choice. |
| `unsupported` | Rewrite the `require()`, `import()` or `export *` by hand. |
| `config`, `action: "manual"` | Apply the recipe for its `migration` id. |
| `moved` with `internal: true` | Leave the import; check it's loaded lazily and list it in the report. |
| `keptName: true` | Leave it. Rename only if the user asks. |

Then read `references/undetected-changes.md` and check each item: these are v7 changes the codemod can't see, such as a custom `_document` component or behaviour changes in listener hooks.

### 4. Install and verify

1. **Install.** Add anything your own changes import that isn't a dependency yet (such as `@sanity/themer` for a rebuilt theme). If the codemod's install failed, resolve the cause as `references/findings.md` describes, then install what its failed command lists. Update catalog entries the codemod listed. Never pass `--force` or `--legacy-peer-deps` to get past a conflict you haven't explained.
2. **Type-check** and compare with the baseline. Every new error is yours to fix or to report.
3. **Build** with `npx sanity build`. It catches what types don't. It needs a `sanity.cli.*` with the project ID and dataset; if the Studio has none, ask the user whether to add one, or skip the build and say why.
4. **Format.** Run the project's formatter on the changed files if it has one configured: the codemod matches the file's import style but reprints the objects it edits, and the package manager may reformat `package.json`. Without a configured formatter, leave the codemod's output as it is rather than run one with its defaults, which rewrites lines nobody asked you to touch.

You can't open the Studio in a browser, so say so: the user should run `npx sanity dev` and click through the workspaces before merging.

### 5. Report

Write the report as your final message, following `references/report-template.md`. Then delete `sanity-v7-migration.json` if nothing in it is left open; if something is, keep it and say so.
