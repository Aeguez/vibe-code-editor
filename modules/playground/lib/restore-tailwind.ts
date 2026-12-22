import type { TemplateFolder } from "./path-to-json";

// Terminal installs live only in the WebContainer. Older saved starters can
// contain the plugin import without its packages in the persisted manifest.
export function restoreTailwind(folder: TemplateFolder): TemplateFolder {
  const usesPlugin = folder.items.some(
    (item) =>
      "filename" in item &&
      /^vite\.config\.[cm]?[jt]s$/.test(
        [item.filename, item.fileExtension].filter(Boolean).join("."),
      ) &&
      /["']@tailwindcss\/vite["']/.test(item.content),
  );
  if (!usesPlugin) return folder;

  return {
    ...folder,
    items: folder.items.map((item) => {
      if (
        !("filename" in item) ||
        item.filename !== "package" ||
        item.fileExtension !== "json"
      ) {
        return item;
      }

      let manifest;
      try {
        manifest = JSON.parse(item.content);
      } catch {
        return item;
      }
      if (manifest?.name !== "react-ts-starter") return item;

      const dev = { ...manifest.devDependencies };
      let changed = false;
      for (const name of ["tailwindcss", "@tailwindcss/vite"]) {
        if (manifest.dependencies?.[name] || dev[name]) continue;
        dev[name] = "^4.1.0";
        changed = true;
      }
      if (!changed) return item;
      const content = JSON.stringify(
        { ...manifest, devDependencies: dev },
        null,
        2,
      );
      return { ...item, content: content + "\n" };
    }),
  };
}
