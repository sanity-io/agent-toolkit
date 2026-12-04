# Report template

The report is your final message. Write it for someone who will review the diff and decide whether to merge, who may not have watched you work: plain language, file paths they can open, nothing they have to decode. Leave out sections with nothing in them.

```markdown
## Studio v7 migration

<One or two sentences: which Studio (path, workspaces), from which `sanity` version to which, and whether it now installs, type-checks and builds. During the preview period, say that it runs a v7 prerelease, which the user updates once v7 is released.>

### What the codemod changed
- <N> imports moved to their v7 paths (<M> of them renamed), across <K> files
- <N> removed exports replaced with their v7 equivalents
- Config: <one bullet per kind of change, such as "renamed `unstable_tasks` to `tasks`">
- Packages: `sanity` <old> → <new>, <other notable upgrades>

### What I changed after the codemod
- <file:line>: <what and why>, such as "replaced `useSource()` with `useWorkspace()`: same properties"
- <...>

### Decisions I made for you
- <Each judgement call, with the alternative you didn't take>, such as "kept legacy comments (`comments: {legacy: true}`) because the workspace didn't use the Comments API before. Remove it to switch."

### Still to do
- [ ] <Anything you couldn't finish or that needs a person, with the file and what to do>
- [ ] Run `npx sanity dev` and click through each workspace before merging
- [ ] <Settings outside the repository, such as the Node version in your hosting dashboard>

### Things to know
- <Internal APIs the code now depends on, which can change in any release>
- <Plugins whose peer dependencies don't list `sanity` 7 yet>
- <Behaviour changes editors will notice, such as recently used tools staying mounted>

### Checks
| Check | Result |
| --- | --- |
| Install | <passed, or what failed> |
| Type check | <N errors before the migration, M after; any new ones are listed in "Still to do"> |
| Build | <passed / failed / not run, and why> |
```

Rules for the content:

- **Lead with whether it works.** If the build fails or v7 couldn't be installed, say so in the first sentence, not in the table.
- **Count what you can count, name what you can't.** "Moved 59 imports" is useful; "updated many files" is not. The codemod's `summary` counts only its own changes: `files` is the files it changed, `moved`, `replaced` and `unusedRemoved` count imports, and `configChanges` counts config edits. Everything you did by hand comes from your own notes and `git diff --stat`, so don't add it to those numbers.
- **Every "still to do" item names a file and an action.** "Review comments config" is not an action.
- **Don't repeat the diff.** Describe changes by kind, and list individual lines only for what you did by hand.
