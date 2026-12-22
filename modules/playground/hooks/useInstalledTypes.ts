import { useMonaco } from "@monaco-editor/react";
import type { WebContainer } from "@webcontainer/api";
import { useEffect, useState } from "react";
import { editorTypeScript } from "../lib/editor-config";

// Read the installed versions inside the playground, independent of the host app.
const angularDirectories = [
  "@angular/core",
  "@angular/core/primitives/di",
  "@angular/core/primitives/signals",
  "@angular/common",
  "@angular/common/http",
  "@angular/compiler",
  "@angular/platform-browser",
];
const honoDirectories = [
  "hono/dist/types",
  "hono/dist/types/utils",
  "hono/dist/types/request",
  "hono/dist/types/client",
  "@hono/node-server/dist",
];

export async function readInstalledTypes(
  fs: WebContainer["fs"],
  template: "ANGULAR" | "HONO",
) {
  const directories =
    template === "ANGULAR" ? angularDirectories : honoDirectories;
  const declarations: Record<string, string> =
    template === "ANGULAR"
      ? {}
      : {
          "hono/index.d.ts": 'export * from "./dist/types/index";',
          "@hono/node-server/index.d.ts": 'export * from "./dist/index";',
        };
  const paths =
    template === "ANGULAR"
      ? []
      : ["@types/node/globals.d.ts", "@types/node/process.d.ts"];
  for (const dir of directories) {
    const names = await fs.readdir("node_modules/" + dir);
    for (const name of names) {
      if (name.endsWith(".d.ts")) paths.push(dir + "/" + name);
    }
  }
  await Promise.all(
    paths.map(async (path) => {
      declarations[path] = await fs.readFile("node_modules/" + path, "utf-8");
    }),
  );
  return declarations;
}

export function useInstalledTypes(template?: string) {
  const enabled = template === "ANGULAR" || template === "HONO";
  const monaco = useMonaco();
  const [installed, setInstalled] = useState<WebContainer | null>(null);

  useEffect(() => {
    if (!enabled || !monaco || !installed) return;
    const defaults = editorTypeScript(monaco).typescriptDefaults;
    const registrations: { dispose(): void }[] = [];
    let cancelled = false;
    readInstalledTypes(installed.fs, template)
      .then((files) => {
        if (cancelled) return;
        for (const [path, content] of Object.entries(files)) {
          registrations.push(
            defaults.addExtraLib(content, "file:///node_modules/" + path),
          );
        }
      })
      .catch((error) => {
        if (!cancelled) console.error("Unable to load playground types", error);
      });
    return () => {
      cancelled = true;
      registrations.forEach((lib) => lib.dispose());
    };
  }, [enabled, installed, monaco, template]);

  return enabled ? setInstalled : undefined;
}
