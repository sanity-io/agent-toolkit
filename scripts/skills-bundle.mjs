import { execFileSync } from "node:child_process";
import { parseFrontmatter, validateMetadata } from "skills-ref";

const rulePath = /^sanity-best-practices\/references\/[^./][^/]*\.md$/;

export function buildBundle(commit, entries) {
  const files = [];
  const skills = new Set();
  let rules = 0;
  for (const [path, bytes] of entries) {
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
    files.push({ _key: String(files.length), path, base64: bytes.toString("base64") });
  }
  for (const { path } of files) {
    if (!skills.has(path.split("/")[0])) throw new Error(`Missing SKILL.md for ${path}`);
  }
  if (files.length > 4096) throw new Error("Skills bundle exceeds 4096 files");
  if (!rules) throw new Error("Missing sanity-best-practices references");

  const bundle = { _id: "skills-bundle", _type: "skillsBundle", version: 1, commit, files };
  if (Buffer.byteLength(JSON.stringify(bundle)) > 3 * 1024 * 1024) {
    throw new Error("Skills bundle exceeds 3 MiB");
  }
  return bundle;
}

export function buildFromCheckout() {
  const git = (...args) => execFileSync("git", args, { encoding: "utf8" });
  const commit = git("rev-parse", "HEAD").trim();
  const paths = git("ls-tree", "-r", "-z", "HEAD:skills").split("\0").filter(Boolean);
  const entries = paths.map((entry) => {
    const path = entry.slice(entry.indexOf("\t") + 1);
    if (!entry.startsWith("100")) throw new Error(`Unsupported file: ${path}`);
    const bytes = execFileSync("git", ["cat-file", "blob", `${commit}:skills/${path}`], {
      maxBuffer: 3 * 1024 * 1024,
    });
    return [path, bytes];
  });
  return buildBundle(commit, entries);
}
