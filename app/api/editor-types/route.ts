import { readFile } from "node:fs/promises";
import { join } from "node:path";

// Fixed allowlist only. The editor never supplies filesystem paths.
const nextDeclarations = [
  "next/index.d.ts",
  "next/types.d.ts",
  "next/dist/types.d.ts",
  ...[
    "alternative-urls-types",
    "extra-types",
    "manifest-types",
    "metadata-interface",
    "metadata-types",
    "opengraph-types",
    "twitter-types",
  ].map((name) => `next/dist/lib/metadata/types/${name}.d.ts`),
];

export async function GET(request: Request) {
  const root = join(process.cwd(), "node_modules");
  const nextFiles =
    new URL(request.url).searchParams.get("template") === "NEXTJS"
      ? await Promise.all(
          nextDeclarations.map(
            async (path) =>
              [path, await readFile(join(root, path), "utf8")] as const,
          ),
        )
      : [];
  return Response.json(
    {
      ...Object.fromEntries(nextFiles),
      "@types/react/index.d.ts": await readFile(
        join(root, "@types/react/index.d.ts"),
        "utf8",
      ),
      "@types/react/global.d.ts": await readFile(
        join(root, "@types/react/global.d.ts"),
        "utf8",
      ),
      "@types/react/jsx-runtime.d.ts": await readFile(
        join(root, "@types/react/jsx-runtime.d.ts"),
        "utf8",
      ),
      "@types/react-dom/client.d.ts": await readFile(
        join(root, "@types/react-dom/client.d.ts"),
        "utf8",
      ),
      "@types/react-dom/index.d.ts": await readFile(
        join(root, "@types/react-dom/index.d.ts"),
        "utf8",
      ),
      "csstype/index.d.ts": await readFile(
        join(root, "csstype/index.d.ts"),
        "utf8",
      ),
    },
    { headers: { "Cache-Control": "private, max-age=3600" } },
  );
}
