import assert from "node:assert/strict";
import test from "node:test";
import { create } from "tar";
import { mkdtemp, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import {
  readSnapshot,
  repositoryName,
} from "../modules/dashboard/lib/github.ts";

async function archive(cwd, name) {
  const chunks = [];
  for await (const chunk of create({ cwd, gzip: true }, [name]))
    chunks.push(chunk);
  return Buffer.concat(chunks);
}

test("only accepts GitHub repository URLs", () => {
  assert.equal(
    repositoryName("https://github.com/example/demo.git/"),
    "example/demo",
  );
  for (const url of [
    "https://github.com.example.org/me/repo",
    "https://github.com/user/..",
    "https://github.com/org/repo/tree/main",
    "file:///tmp/test",
  ])
    assert.throws(() => repositoryName(url));
});

for (const [name, template] of Object.entries({
  angular: "ANGULAR",
  "express-simple": "EXPRESS",
  "hono-nodejs-starter": "HONO",
  "nextjs-new": "NEXTJS",
  "react-ts": "REACT",
  vue: "VUE",
})) {
  test("imports " + template, async () => {
    const data = await readSnapshot(
      "example/demo",
      await archive("vibecode-starters", name),
    );
    assert.equal(data.template, template);
    const root = JSON.parse(data.content);
    assert.equal(root.github.script, "start");
    assert.ok(root.items.some((item) => item.filename === "package"));
  });
}

test("skips private and binary files, prefers dev, rejects oversized projects", async (t) => {
  const cwd = await mkdtemp(join(tmpdir(), "import-test-"));
  t.after(() => rm(cwd, { recursive: true, force: true }));
  const snapshot = async () =>
    readSnapshot("example/demo", await archive(dirname(cwd), basename(cwd)));
  await writeFile(
    join(cwd, "package.json"),
    JSON.stringify({
      scripts: { dev: "vite", start: "vite preview" },
      dependencies: { react: "19" },
    }),
  );
  await writeFile(join(cwd, ".env.local"), "private");
  await writeFile(join(cwd, "test.png"), Buffer.alloc(100));
  const root = JSON.parse((await snapshot()).content);
  assert.equal(root.items.length, 1);
  assert.equal(root.github.script, "dev");
  await writeFile(join(cwd, "large.txt"), "a".repeat(800001));
  await assert.rejects(snapshot, /800 KB/);
});
