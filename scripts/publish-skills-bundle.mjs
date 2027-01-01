import { pathToFileURL } from "node:url";
import { buildFromCheckout, digest } from "./skills-checkout.mjs";

const keyVersion =
  /^projects\/[a-z0-9-]+\/locations\/[a-z0-9-]+\/keyRings\/[\w-]+\/cryptoKeys\/[\w-]+\/cryptoKeyVersions\/[1-9]\d*$/;

export async function publishBundle(bundle, env, send = fetch) {
  const { SKILLS_BUCKET: bucket, SKILLS_SIGNING_KEY: key, GOOGLE_TOKEN: token } = env;
  const run = Number(env.GITHUB_RUN_NUMBER);
  if (
    !bucket ||
    !/^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/.test(bucket) ||
    !keyVersion.test(key) ||
    !token ||
    !env.GITHUB_TOKEN ||
    !env.GITHUB_REPOSITORY ||
    !Number.isSafeInteger(run) ||
    run < 1
  ) {
    throw new Error("Invalid skills publishing configuration");
  }
  if (digest(JSON.stringify(bundle)) !== env.SKILLS_DIGEST || bundle.commit !== env.GITHUB_SHA) {
    throw new Error("Checkout does not match the validated bundle");
  }

  const head = await send(`https://api.github.com/repos/${env.GITHUB_REPOSITORY}/commits/main`, {
    headers: { Authorization: `Bearer ${env.GITHUB_TOKEN}`, Accept: "application/vnd.github.sha" },
    redirect: "error",
    signal: AbortSignal.timeout(10000),
  });
  if (!head.ok) throw new Error(`Main branch check failed with HTTP ${head.status}`);
  if ((await head.text()).trim() !== bundle.commit) {
    throw new Error("Main has moved. Check that the latest commit published successfully.");
  }

  const payload = JSON.stringify({ bucket, run, ...bundle });
  const headers = { "Content-Type": "application/json", Authorization: `Bearer ${token}` };
  const signed = await send(`https://cloudkms.googleapis.com/v1/${key}:asymmetricSign`, {
    method: "POST",
    headers,
    redirect: "error",
    signal: AbortSignal.timeout(30000),
    body: JSON.stringify({ digest: { sha256: digest(payload) } }),
  });
  if (!signed.ok) throw new Error(`Signing failed with HTTP ${signed.status}`);
  const { signature } = await signed.json();
  if (!signature) throw new Error("Missing signature");

  const response = await send(`https://storage.googleapis.com/${bucket}/skills.json`, {
    method: "PUT",
    headers,
    redirect: "error",
    signal: AbortSignal.timeout(30000),
    body: JSON.stringify({ payload, signature }),
  });
  if (!response.ok) throw new Error(`Upload failed with HTTP ${response.status}`);
  console.log(`Published skills at ${bundle.commit}`);
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  await publishBundle(buildFromCheckout(), process.env);
}
