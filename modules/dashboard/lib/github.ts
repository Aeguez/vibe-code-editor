import { gunzip } from "node:zlib";
import { promisify } from "node:util";
import { entries } from "tar";
import type { TemplateFolder } from "@/modules/playground/lib/path-to-json";

export class ImportError extends Error {}

export function repositoryName(url: string) {
  const match =
    typeof url === "string" &&
    /^https:\/\/github\.com\/([a-z0-9-]{1,39})\/([a-z0-9_.-]{1,104})\/?$/i.exec(
      url.trim(),
    );
  const repo = match && match[2].replace(/\.git$/i, "");
  if (!match || !repo || /^\.+$/.test(repo) || repo.length > 100)
    throw new ImportError(
      "Enter a repository URL like https://github.com/owner/repository.",
    );
  return match[1] + "/" + repo;
}

const frameworks = [
  ["next", "NEXTJS"],
  ["@angular/core", "ANGULAR"],
  ["vue", "VUE"],
  ["react", "REACT"],
  ["hono", "HONO"],
  ["express", "EXPRESS"],
] as const;

export async function readSnapshot(repository: string, compressed: Buffer) {
  const archive = await promisify(gunzip)(compressed, {
    maxOutputLength: 12 * 1024 * 1024,
  }).catch(() => {
    throw new ImportError("Invalid archive or more than 12 MB unpacked.");
  });
  const root: TemplateFolder = {
    folderName: repository.split("/")[1],
    items: [],
  };
  const folders = new Map([["", root]]);
  let count = 0,
    skipped = 0,
    size = 0;
  for await (const file of entries(archive, { codecs: [], strict: true })) {
    if (file.type === "Directory") continue;
    if (file.type !== "File") {
      skipped++;
      continue;
    }
    const parts = file.path.split("/");
    if (
      parts.length < 2 ||
      parts.length > 24 ||
      file.path.length > 400 ||
      parts.some(
        (part) =>
          !part ||
          [".", "..", "__proto__", "prototype", "constructor"].includes(part) ||
          /[\\\x00-\x1f]/.test(part),
      )
    )
      throw new ImportError(
        "The repository contains an unsupported file path.",
      );
    parts.shift();
    if (
      parts.some((part) =>
        /^(node_modules|dist|coverage|\.git|\.next|\.npmrc|\.env(?:\..*)?)$/i.test(
          part,
        ),
      )
    ) {
      skipped++;
      continue;
    }
    const bytes = await file.bytes();
    if (bytes.includes(0)) {
      skipped++;
      continue;
    }
    let content: string;
    try {
      content = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    } catch {
      skipped++;
      continue;
    }
    if (++count > 500 || (size += bytes.length) > 800000)
      throw new ImportError(
        "Choose a smaller project with up to 500 files and 800 KB of text.",
      );
    const name = parts.pop()!;
    let folder = root,
      path = "";
    for (const part of parts) {
      path += "/" + part;
      let child = folders.get(path);
      if (!child) {
        child = { folderName: part, items: [] };
        folders.set(path, child);
        folder.items.push(child);
      }
      folder = child;
    }
    const dot = name.lastIndexOf(".");
    folder.items.push({
      filename: dot > 0 ? name.slice(0, dot) : name,
      fileExtension: dot > 0 ? name.slice(dot + 1) : "",
      content,
    });
  }
  const pkg = root.items.find(
    (item) =>
      "filename" in item &&
      item.filename === "package" &&
      item.fileExtension === "json",
  );
  if (!pkg || !("content" in pkg))
    throw new ImportError("A package.json at the repository root is required.");
  let manifest;
  try {
    manifest = JSON.parse(pkg.content);
  } catch {
    throw new ImportError("Invalid package.json.");
  }
  const deps = { ...manifest?.dependencies, ...manifest?.devDependencies };
  const template = frameworks.find(
    ([key]) => typeof deps[key] === "string",
  )?.[1];
  if (!template)
    throw new ImportError(
      "Choose a React, Next.js, Vue, Angular, Hono or Express project.",
    );
  const script = (["dev", "start"] as const).find(
    (key) =>
      typeof manifest.scripts?.[key] === "string" &&
      manifest.scripts[key].trim(),
  );
  if (!script)
    throw new ImportError(
      "The project needs a dev or start script in package.json.",
    );
  root.github = { repository, script, skipped };
  const content = JSON.stringify(root);
  if (Buffer.byteLength(content) > 900000)
    throw new ImportError("This project exceeds the editor save limit.");
  return { template, content };
}

export async function downloadSnapshot(url: string) {
  const repository = repositoryName(url);
  const response = await fetch(
    "https://codeload.github.com/" + repository + "/tar.gz/HEAD",
    {
      redirect: "error",
      cache: "no-store",
      signal: AbortSignal.timeout(20000),
    },
  );
  if (!response.ok || !response.body)
    throw new ImportError(
      response.status === 404
        ? "Repository unavailable. Check that it is public and has a default branch."
        : "GitHub could not provide this repository. Try again later.",
    );
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if ((total += value.length) > 5 * 1024 * 1024)
        throw new ImportError("Choose a repository under 5 MB compressed.");
      chunks.push(value);
    }
  } finally {
    await reader.cancel();
  }
  return {
    repository,
    ...(await readSnapshot(repository, Buffer.concat(chunks))),
  };
}
