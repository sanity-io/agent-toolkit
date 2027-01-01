import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import test from "node:test";
import { publishBundle } from "./publish-skills-bundle.mjs";
import { validateBundle } from "./skills-bundle.mjs";
import { buildFromCheckout, digest } from "./skills-checkout.mjs";

function buildBundle(commit, entries) {
  const files = entries.map(([path, bytes]) => ({ path, base64: bytes.toString("base64") }));
  return validateBundle({ version: 1, commit, files });
}

const manifest = [
  "sanity-best-practices/SKILL.md",
  Buffer.from("---\nname: sanity-best-practices\ndescription: Test\n---\nGuide"),
];
const rule = [
  "sanity-best-practices/references/example.md",
  Buffer.from("---\ndescription: Example\n---\nBody"),
];

test("ships every tracked skill file with its original bytes", () => {
  const bundle = buildFromCheckout();
  assert.equal(
    bundle.history[0],
    execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim(),
  );
  assert.equal(bundle.commit, bundle.history[0]);
  assert.ok(bundle.history.length <= 256);
  const paths = execFileSync("git", ["ls-files", "-z", "skills"], { encoding: "utf8" })
    .split("\0")
    .filter(Boolean);
  assert.deepEqual(
    bundle.files.map(({ path }) => `skills/${path}`),
    paths,
  );
  for (const { path, base64 } of bundle.files) {
    assert.deepEqual(Buffer.from(base64, "base64"), readFileSync(`skills/${path}`));
  }
});

test("preserves nested paths and non-text files", () => {
  const bytes = Buffer.from([0, 128, 255]);
  const path = "sanity-best-practices/assets/nested/example.bin";
  const { files } = buildBundle("test", [manifest, rule, [path, bytes]]);
  assert.equal(files[2].path, path);
  assert.deepEqual(Buffer.from(files[2].base64, "base64"), bytes);
});

test("rejects missing or invalid manifests and rules", () => {
  assert.throws(() => buildBundle("test", [["README.md", rule[1]]]), /skill directory/);
  assert.throws(() => buildBundle("test", [["other/nested/SKILL.md", rule[1]]]), /Nested/);
  assert.throws(() => buildBundle("test", [rule]), /Missing SKILL.md/);
  assert.throws(() => buildBundle("test", [manifest]), /Missing sanity-best-practices/);
  assert.throws(() => buildBundle("test", [["other/SKILL.md", manifest[1]], rule]), /must match/);
  const invalid = Buffer.from("---\ntitle: Example\n---\nBody");
  assert.throws(() => buildBundle("test", [manifest, [rule[0], invalid]]), /description/);
});

const bundle = buildBundle("current", [manifest, rule]);
const env = {
  SKILLS_BUCKET: "skills-test",
  SKILLS_SIGNING_KEY:
    "projects/test/locations/global/keyRings/test/cryptoKeys/skills/cryptoKeyVersions/1",
  SKILLS_DIGEST: digest(JSON.stringify(bundle)),
  GOOGLE_TOKEN: "test",
  GITHUB_RUN_NUMBER: "42",
  GITHUB_SHA: "current",
  GITHUB_TOKEN: "read-only",
  GITHUB_REPOSITORY: "example/skills",
};

test("signs the validated release and uploads exactly that payload", async () => {
  const requests = [];
  await publishBundle(bundle, env, async (url, options) => {
    requests.push({ url, options });
    if (requests.length === 1) return new Response("current");
    if (requests.length === 2) return Response.json({ signature: "signed" });
    return new Response();
  });
  assert.equal(requests.length, 3);
  const [head, sign, upload] = requests;
  assert.equal(head.options.headers.Authorization, "Bearer read-only");
  assert.equal(head.url, "https://api.github.com/repos/example/skills/commits/main");
  assert.equal(
    sign.url,
    `https://cloudkms.googleapis.com/v1/${env.SKILLS_SIGNING_KEY}:asymmetricSign`,
  );
  assert.equal(upload.url, "https://storage.googleapis.com/skills-test/skills.json");
  assert.equal(upload.options.method, "PUT");
  for (const { options } of [sign, upload]) {
    assert.equal(options.redirect, "error");
    assert.equal(options.headers.Authorization, "Bearer test");
  }
  const { payload, signature } = JSON.parse(upload.options.body);
  assert.equal(signature, "signed");
  assert.deepEqual(JSON.parse(sign.options.body), { digest: { sha256: digest(payload) } });
  assert.deepEqual(JSON.parse(payload), { bucket: env.SKILLS_BUCKET, run: 42, ...bundle });
});

test("rejects mismatched builds, invalid targets and stale commits before signing", async () => {
  let requests = 0;
  const send = async () => {
    requests++;
    return new Response("newer");
  };
  for (const overrides of [
    { SKILLS_DIGEST: "changed" },
    { GITHUB_SHA: "wrong" },
    { SKILLS_BUCKET: "../other" },
    { SKILLS_SIGNING_KEY: "https://example.org" },
    { GITHUB_RUN_NUMBER: "" },
    { GOOGLE_TOKEN: "" },
  ]) {
    await assert.rejects(publishBundle(bundle, { ...env, ...overrides }, send));
  }
  assert.equal(requests, 0);
  await assert.rejects(publishBundle(bundle, env, send), /Main has moved/);
  assert.equal(requests, 1);
});

test("stops on a failed branch check, signing request or upload", async () => {
  for (const failAt of [1, 2, 3]) {
    let requests = 0;
    await assert.rejects(
      publishBundle(bundle, env, async () => {
        requests++;
        if (requests === failAt) return new Response(null, { status: 403 });
        if (requests === 1) return new Response("current");
        return Response.json({ signature: "signed" });
      }),
      /HTTP 403/,
    );
    assert.equal(requests, failAt);
  }
});
