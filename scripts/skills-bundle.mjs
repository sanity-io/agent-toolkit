import { appendFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { buildFromCheckout, digest } from "./skills-checkout.mjs";
import { parseFrontmatter, validateMetadata } from "skills-ref";

const rulePath = /^sanity-best-practices\/references\/[^./][^/]*\.md$/;

export function validateBundle(bundle) {
  const { files } = bundle;
  const skills = new Set();
  let rules = 0;
  for (const { path, base64 } of files) {
    const bytes = Buffer.from(base64, "base64");
    const [skill, ...parts] = path.split("/");
    if (!parts.length) throw new Error(`Expected a skill directory under skills/, found ${path}`);
    if (parts.length > 1 && parts.at(-1) === "SKILL.md") {
      throw new Error(`Nested skill manifest: ${path}`);
    }
    if (path.includes("\\") || path.length > 1024) throw new Error(`Invalid skill path: ${path}`);
    if (path === `${skill}/SKILL.md`) {
      const [metadata] = parseFrontmatter(bytes.toString());
      const errors = validateMetadata(metadata, skill);
      if (errors.length) throw new Error(`${path}: ${errors.join(", ")}`);
      skills.add(skill);
    }
    if (rulePath.test(path)) {
      const [{ description }, body] = parseFrontmatter(bytes.toString());
      if (typeof description !== "string" || !description.trim() || !body) {
        throw new Error(`${path} requires a description and content`);
      }
      rules++;
    }
  }
  for (const { path } of files) {
    if (!skills.has(path.split("/")[0])) throw new Error(`Missing SKILL.md for ${path}`);
  }
  if (files.length > 4096) throw new Error("Skills bundle exceeds 4096 files");
  if (!rules) throw new Error("Missing sanity-best-practices references");

  if (Buffer.byteLength(JSON.stringify(bundle)) > 3 * 1024 * 1024) {
    throw new Error("Skills bundle exceeds 3 MiB");
  }
  return bundle;
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const bundle = validateBundle(buildFromCheckout());
  console.log(`Validated ${bundle.files.length} skill files at ${bundle.commit}`);
  if (process.env.GITHUB_OUTPUT) {
    appendFileSync(process.env.GITHUB_OUTPUT, `digest=${digest(JSON.stringify(bundle))}\n`);
  }
}
