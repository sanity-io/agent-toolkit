# Packages the upgrade takes across a major version

The codemod upgrades every `@sanity/*` package and every package with `sanity` in its name to its latest version, except the project’s direct `@sanity/ui` and `@sanity/icons` dependencies. When that crosses a major version (or, below 1.0.0, a minor version), the release can break more than Studio v7 compatibility, so the codemod stops before changing anything. The dry run lists them in `prepare.majorUpgrades.packages`, each with `name`, `from` (the installed version), `to` (the latest) and `url` (its npm page). Packages in `prepare.majorUpgrades.unchecked` couldn't be looked up: check them the same way by hand with `npm view <name> version`.

Work through every package in the list before the real run, even when the user would rather upgrade everything and see what breaks. (At a terminal, the codemod offers that itself. Here, you go through each package with them, because that's how a broken upgrade gets caught before it ships.) For each one:

## 1. Gather what changed

Collect the release notes for every version after `from` up to and including `to`, from the first of these that has them:

1. Get the repository for the exact target version with `npm view <name>@<to> repository --json`. For a monorepo, use `repository.directory` to find the package’s own `CHANGELOG.md`. Convert GitHub SSH repository URLs to their HTTPS form. Open `https://github.com/<owner>/<repo>/blob/<tag>/<directory>/CHANGELOG.md`. Look for tags like `<name>@<to>` or `v<to>`. If the tag is missing, use the default branch and match the version headings. For packages in the Sanity plugins monorepo, use `https://raw.githubusercontent.com/sanity-io/plugins/main/plugins/<name>/CHANGELOG.md`.
2. Check the published changelog at `https://unpkg.com/<name>@<to>/CHANGELOG.md`. Some packages publish it only in the repository.
3. Check the repository’s GitHub releases at `https://github.com/<owner>/<repo>/releases`. In a monorepo, look for releases named for the package.

Keep the breaking changes: the "Major Changes" sections changesets writes, entries marked `BREAKING CHANGE` or `!`, and anything the notes call removed, renamed or no longer supported. If you can't find notes for some versions in the range, say which, and treat the package as needing a person (step 3).

## 2. Decide whether it's only Studio v7 compatibility

The upgrade is safe to make for the user only if every breaking change is one of these:

- It requires, or now supports, `sanity` 7, or drops support for Studio versions before 7.
- It raises the versions of React, `styled-components`, Node.js or other peers to the ones Studio v7 needs.
- It moves to ESM only, or changes the build output, without changing what the package exports.

Anything else needs a person: a removed or renamed export, changed options or props, a changed default, different behaviour, a data or schema migration, or notes too vague to tell. Search the project for what the package exports (`git grep -n "<name>"`) and note which of those changes touch code the project has.

## 3. Act on it

**Only Studio v7 compatibility:** upgrade it for the user.

- If the `to` version's `sanity` peer range accepts the installed `sanity` 6 (`npm view <name>@<to> peerDependencies`), install it now with the project's package manager (`<pm> add <name>@<to>`, `-D` if it's a dev dependency) and run the type check. The next dry run no longer lists it.
- If it needs `sanity` 7, it can't be installed first. Leave it, and add its name to `--option major-upgrades=<names>` on the real run, so the codemod installs it with v7.

**Anything else:** guide the user through it, one package at a time.

1. Tell them what changed between `from` and `to`, in plain language, with the link to each release note, and which files in the project each change affects. Say when a change touches nothing the project uses.
2. Propose the code changes, and make them when the user agrees. Ask before changing behaviour editors will notice, as for any other step. Never pass `--force` or `--legacy-peer-deps` to install it.
3. Install the new version as above if it accepts `sanity` 6, otherwise add it to `--option major-upgrades`.
4. If the user doesn't want to take the new major now, stop the migration and say why: Studio v7 needs the codemod's other upgrades, and the codemod upgrades this package with them. Don't edit `package.json` by hand to get around the stop.

## 4. Run the dry run again

After the last package, repeat the dry run with the same `--option major-upgrades`. `prepare.majorUpgrades.packages` should list only the packages that answer names. List each package in the report under "Packages upgraded across a major version": its versions, whether the changes were only Studio v7 compatibility, and what you or the user changed.
