import type { TemplateFile, TemplateFolder } from "./path-to-json";

export function readTabData(key: string): unknown {
  try {
    return JSON.parse(sessionStorage.getItem(key) ?? "null");
  } catch {
    return null;
  }
}

export function writeTabData(key: string, value: unknown) {
  try {
    if (value === null) sessionStorage.removeItem(key);
    else sessionStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function restoreTabs(folder: TemplateFolder, value: unknown) {
  const files = new Map<string, TemplateFile>();
  function visit(dir: TemplateFolder, prefix: string) {
    for (const file of dir.items) {
      if ("items" in file) visit(file, prefix + file.folderName + "/");
      else
        files.set(
          prefix +
            file.filename +
            (file.fileExtension ? "." + file.fileExtension : ""),
          file,
        );
    }
  }

  const { tabs, active } = (value ?? {}) as {
    tabs?: unknown;
    active?: unknown;
  };
  if (!Array.isArray(tabs)) return null;
  visit(folder, "");
  const openFiles = tabs.flatMap((tab) => {
    const file = files.get(tab?.id);
    if (!file) return [];
    const content = typeof tab.draft === "string" ? tab.draft : file.content;
    return [
      {
        ...file,
        id: tab.id as string,
        content,
        originalContent: file.content,
        hasUnsavedChanges: content !== file.content,
      },
    ];
  });
  const current = openFiles.find((file) => file.id === active) ?? openFiles[0];
  return current
    ? { openFiles, activeFileId: current.id, editorContent: current.content }
    : null;
}
