import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";
import { buildFromCheckout } from "./skills-bundle.mjs";

function mainCommit() {
  return execFileSync("git", ["ls-remote", "--exit-code", "origin", "refs/heads/main"], {
    encoding: "utf8",
  }).split("\t")[0];
}

export async function publishBundle(bundle, env, getMainCommit = mainCommit, send = fetch) {
  const { SANITY_PROJECT_ID: project, SANITY_DATASET: dataset, SANITY_WRITE_TOKEN: token } = env;
  if (!project && !dataset && !token) {
    console.log("Skills publishing is not configured");
    return;
  }
  if (!project || !/^[a-z0-9-]+$/.test(project) || !dataset || !/^[a-z0-9_-]+$/.test(dataset) || !token) {
    throw new Error("Check SANITY_PROJECT_ID, SANITY_DATASET and SANITY_WRITE_TOKEN");
  }

  if (getMainCommit() !== bundle.commit) {
    console.log("Skipping publication because main has moved");
    return;
  }

  const response = await send(
    `https://${project}.api.sanity.io/v2025-02-19/data/mutate/${dataset}?visibility=sync`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ mutations: [{ createOrReplace: bundle }] }),
      signal: AbortSignal.timeout(30000),
      redirect: "error",
    },
  );
  if (!response.ok) throw new Error(`Publish failed with HTTP ${response.status}`);
  console.log(`Published skills at ${bundle.commit}`);
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const bundle = buildFromCheckout();
  console.log(`Validated ${bundle.files.length} skill files at ${bundle.commit}`);
  if (process.argv.includes("--publish")) await publishBundle(bundle, process.env);
}
