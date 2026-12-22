import { editorTypeScript } from "../lib/editor-config";
import { useEffect } from "react";
import { useMonaco } from "@monaco-editor/react";
import type { TemplateFolder } from "../lib/path-to-json";

export function modelPath(path: string) {
  return "file:///" + path.split("/").map(encodeURIComponent).join("/");
}

export function useEditorTypes(folder: TemplateFolder, template?: string) {
  const monaco = useMonaco();

  useEffect(() => {
    if (!monaco || (template !== "REACT" && template !== "NEXTJS")) return;
    const controller = new AbortController();
    const defaults = editorTypeScript(monaco).typescriptDefaults;
    const registrations: { dispose(): void }[] = [];

    async function load() {
      const res = await fetch(`/api/editor-types?template=${template}`, {
        signal: controller.signal,
      });
      if (!res.ok) throw new Error("Unable to load editor declarations");
      const files: Record<string, string> = await res.json();
      if (controller.signal.aborted) return;
      for (const [path, content] of Object.entries(files)) {
        registrations.push(
          defaults.addExtraLib(content, "file:///node_modules/" + path),
        );
      }
    }

    void load().catch((error) => {
      if (!controller.signal.aborted)
        console.error("Editor types unavailable", error);
    });
    return () => {
      controller.abort();
      registrations.forEach((lib) => lib.dispose());
    };
  }, [monaco, template]);

  useEffect(() => {
    if (!monaco) return;
    const defaults = editorTypeScript(monaco).typescriptDefaults;
    const registrations: { dispose(): void }[] = [];
    // Live Monaco models take precedence over saved files in the worker.
    function visit(dir: TemplateFolder, prefix: string) {
      for (const file of dir.items) {
        if ("items" in file) {
          if (file.folderName !== "node_modules")
            visit(file, prefix + file.folderName + "/");
        } else if (/^(tsx?|jsx?)$/.test(file.fileExtension)) {
          const path = modelPath(
            prefix + file.filename + "." + file.fileExtension,
          );
          registrations.push(defaults.addExtraLib(file.content, path));
        }
      }
    }
    visit(folder, "");
    return () => registrations.forEach((lib) => lib.dispose());
  }, [monaco, folder]);
}
