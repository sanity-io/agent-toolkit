import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import test from "node:test";
import { publishBundle } from "./publish-skills-bundle.mjs";
import { buildBundle, buildFromCheckout } from "./skills-bundle.mjs";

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
  const paths = execFileSync("git", ["ls-files", "-z", "skills"], { encoding: "utf8" })
    .split("\0").filter(Boolean);
  assert.deepEqual(bundle.files.map(({ path }) => `skills/${path}`), paths);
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

test("publishes one complete document only for the current commit", async () => {
  const bundle = buildBundle("current", [manifest, rule]);
  const env = { SANITY_PROJECT_ID: "example", SANITY_DATASET: "public", SANITY_WRITE_TOKEN: "test" };
  const requests = [];
  const send = async (url, options) => {
    requests.push({ url, options });
    return new Response();
  };
  await publishBundle(bundle, env, () => "newer", send);
  assert.equal(requests.length, 0);
  await publishBundle(bundle, env, () => "current", send);
  assert.equal(requests.length, 1);
  const { url, options } = requests[0];
  assert.equal(new URL(url).hostname, "example.api.sanity.io");
  assert.equal(options.method, "POST");
  assert.deepEqual(JSON.parse(options.body), { mutations: [{ createOrReplace: bundle }] });
  await assert.rejects(
    publishBundle(bundle, env, () => "current", async () => new Response(null, { status: 403 })),
    /HTTP 403/,
  );
});
