---
name: sanity-review
description: Review code for Sanity best practices and common issues.
---

# Sanity Code Review

I'll review your Sanity code for best practices. Here's what I check:

## Schema Review

1. **Definition Syntax**
   - Using `defineType`, `defineField`, `defineArrayMember`
   - Icons assigned from `@sanity/icons`
   - Proper validation rules
   - No redundant `title` that only repeats the `name` (e.g. `name: 'author', title: 'Author'`)

2. **Data Modeling**
   - "Data > Presentation" philosophy (no `bigHero`, `redButton`)
   - Correct use of references vs nested objects
   - Proper deprecation pattern for removed fields

3. **Organization**
   - File naming conventions (kebab-case)
   - Schema directory structure

## Query Review

1. **TypeGen Compatibility**
   - Queries wrapped in `defineQuery`
   - SCREAMING_SNAKE_CASE naming
   - Proper field projections (not `*`)

2. **Performance**
   - No unnecessary deep expansions
   - Using query parameters (not string interpolation)

## Frontend Review

1. **Visual Editing**
   - Using `_key` for array item keys (not index)
   - `stegaClean` for logic-critical values
   - No stega in `<head>` tags

2. **Type Safety**
   - Using generated types from `sanity.types.ts`
   - No manual typing of query results

## Security Review

Follow the `security` rule in `sanity-best-practices`. Report what you find and recommend fixes, but don't revoke tokens or change dataset visibility yourself.

1. **Tokens in client code**
   - No token read from a browser-exposed env var (`NEXT_PUBLIC_*`, `VITE_*`, `PUBLIC_*`, `NUXT_PUBLIC_*`, `EXPO_PUBLIC_*`, `SANITY_STUDIO_*`)
   - No `token:` in a client imported by client components, Studio config, or mobile/native code
   - No Sanity tokens in source, build output, committed `.env*` files or Git history. Use the masked search and the Gitleaks rule from the `security` rule: Gitleaks has no Sanity detector by default
   - Preview tokens stay on the server: no `browserToken` and no bundled preview token, unless the user accepts that anyone who can turn on preview, including people with shared preview links, can extract it

2. **Token scope**
   - Public published reads use no token
   - `viewer-published` for published content in private datasets; `viewer` only where drafts are needed; Editor only where code writes; never `administrator`
   - Tokens labelled by app and environment, with an expiry where possible

3. **Datasets and content**
   - Each dataset's visibility is a deliberate choice (`sanity datasets visibility get <name>`)
   - No schema fields holding API keys, tokens, passwords or webhook secrets
   - No secrets in documents. Run `@sanity-labs/dataset-secret-scanner-cli` as described in the `security` rule: masked output only, and no third-party live checks without the user's OK

## Usage

Just ask me to review specific files or your whole Sanity setup:
> "Review my post schema"
> "Check my GROQ queries for issues"
> "Review my Sanity frontend integration"
> "Check my project for leaked tokens"
