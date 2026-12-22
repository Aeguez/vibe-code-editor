import type { TemplateFolder } from "@/modules/playground/lib/path-to-json";

function shareable(path: unknown): path is string {
  return (
    typeof path === "string" &&
    path.length > 0 &&
    path.length <= 200 &&
    !/[\r\n\\]/.test(path) &&
    !path
      .split("/")
      .some(
        (part) =>
          !part ||
          part.startsWith(".") ||
          ["node_modules", "dist", "build", "coverage"].includes(part),
      )
  );
}

export function collectProjectPaths(
  folder: TemplateFolder,
  activeFile?: string,
) {
  const paths: string[] = [];
  let remaining = 1800;
  let truncated = false;

  function visit(dir: TemplateFolder, prefix: string) {
    for (const entry of dir.items) {
      if (truncated) break;
      const isDir = "folderName" in entry;
      const name = isDir
        ? entry.folderName
        : entry.filename +
          (entry.fileExtension ? "." + entry.fileExtension : "");
      const path = prefix + name;
      if (!shareable(path)) continue;
      if (isDir) {
        visit(entry, path + "/");
      } else {
        remaining -= path.length + 3;
        if (remaining < 0 || paths.length >= 60) truncated = true;
        else paths.push(path);
      }
    }
  }
  visit(folder, "");
  return {
    paths,
    truncated,
    activeFile: shareable(activeFile) ? activeFile : undefined,
  };
}

// Rebuild the context from allowed fields at the API boundary.
export function projectContext(value: unknown) {
  if (!value || typeof value !== "object") return null;
  const { paths, activeFile, truncated } = value as Record<string, unknown>;
  if (!Array.isArray(paths) || paths.length > 60 || !paths.every(shareable))
    return null;
  const context = JSON.stringify({
    paths,
    activeFile: shareable(activeFile) ? activeFile : null,
    truncated: truncated === true,
  });
  return context.length <= 2400 ? context : null;
}
