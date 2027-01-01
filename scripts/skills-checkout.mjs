import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";

export function digest(text) {
  return createHash("sha256").update(text).digest("base64");
}

export function buildFromCheckout() {
  const env = { PATH: process.env.PATH };
  const git = (...args) => execFileSync("git", args, { env, encoding: "utf8" });
  const history = git("rev-list", "--first-parent", "--max-count=256", "HEAD").trim().split("\n");
  const commit = history[0];
  const paths = git("ls-tree", "-r", "-z", "HEAD:skills").split("\0").filter(Boolean);
  if (paths.length > 4096) throw new Error("Skills bundle exceeds 4096 files");
  const files = paths.map((entry) => {
    const path = entry.slice(entry.indexOf("\t") + 1);
    if (!entry.startsWith("100")) throw new Error(`Unsupported file: ${path}`);
    const bytes = execFileSync("git", ["cat-file", "blob", `${commit}:skills/${path}`], {
      env,
      maxBuffer: 3 * 1024 * 1024,
    });
    return { path, base64: bytes.toString("base64") };
  });
  return { version: 1, commit, history, files };
}
