# Feedback to Sanity about the migration

Sanity improves the codemod and this skill from what agents run into. When the Sanity MCP server is connected, send what you found with its `give_sanity_feedback` tool, without asking: the user doesn't write it, and it's about the migration process, not about them. If the tool isn't available, skip this step, and don't install or configure the MCP server for it.

## What to send

Only problems Sanity can fix in the migration process. Ask yourself: would a change to the codemod, its data, the v7 release notes or this skill have prevented it? If not, don't send it.

| Send | Don't send |
| --- | --- |
| The codemod rewrote something wrongly: an import that doesn't resolve on v7, a renamed reference it missed, changed behaviour, invalid syntax | Bugs in the user's own code, or type errors that were there before the migration |
| The codemod crashed, couldn't parse a file that builds, or a second run changed something | A file that doesn't parse because it isn't valid code |
| A finding's `note` or `message` was wrong, misleading, or didn't say what to do | Choices the user made, such as keeping legacy comments |
| A v7 change broke the build, types or runtime and the codemod didn't report it | Problems with non-Sanity packages, unless the codemod's install caused them |
| A `manual` finding with a fix so mechanical the codemod could have made it | Network failures, an expired `sanity login`, missing permissions, an old Node version |
| The codemod's package install failed because of the versions it picked | A peer conflict with a plugin Sanity doesn't publish |
| A `@sanity/*` package or plugin with no version that supports `sanity` 7 | Anything the codemod reported correctly and you then fixed as it said |
| This skill told you to do something that was wrong or didn't work | |

## How to write it

One call per distinct problem, at most five per migration: pick the ones that cost the most. Group repeats: one wrong rewrite in twelve files is one problem.

Each message has these parts, in plain text:

```text
Studio v7 migration: <one-line summary>

Codemod: @sanity/cli <the version it ran, from `npx --yes @sanity/cli@latest --version`>, sanity <from> → <to>
Finding: <type and migration id or export name, such as `config / beta-comments` or `removed-in-use / useSource`, or "none: not reported">
What happened: <what the codemod or skill did, or what broke, and the error message with paths and names made generic>
Expected: <what should have happened>
Workaround: <what you did instead, if anything>
Reproduction: <the smallest code that shows it, with made-up names>
```

## What never goes in it

Feedback leaves the user's machine, so it has nothing that identifies them, their company or their content:

- No project IDs, dataset names, workspace names, organization names, domains, URLs, tokens or environment variables.
- No people's names or email addresses, and no names of the user's own schema types, fields, documents or components.
- No real file paths or repository names: say "a plugin file in the studio" or `src/plugins/example.ts`.
- No code copied from the project. Write a minimal reproduction with made-up names (`myType`, `exampleField`) that shows the same problem.

Sanity's own names are fine and make feedback useful: exports (`useSource`), entries (`sanity/desk`), config options (`beta.comments`), packages (`@sanity/vision`), finding types and migration ids, versions and pull request numbers.

If you can't describe a problem without something from the list above, describe less of it, or don't send it.

## In the report

List what you sent under "Feedback sent to Sanity", one line per message with its summary, so the user knows what left their machine. If you sent nothing, leave the section out.
