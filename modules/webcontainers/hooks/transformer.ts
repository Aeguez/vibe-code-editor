import type { FileSystemTree } from "@webcontainer/api";
import type { TemplateFolder } from "@/modules/playground/lib/path-to-json";

export function transformToWebContainerFormat(template: TemplateFolder): FileSystemTree {
  const files: FileSystemTree = {};

  for (const item of template.items) {
    if ("items" in item) {
      files[item.folderName] = { directory: transformToWebContainerFormat(item) };
    } else {
      const name = item.fileExtension ? `${item.filename}.${item.fileExtension}` : item.filename;
      files[name] = { file: { contents: item.content } };
    }
  }

  return files;
}
