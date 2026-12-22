import { useEffect, useRef } from "react";
import { toast } from "sonner";
import type { TemplateFolder } from "../lib/path-to-json";
import { readTabData, restoreTabs, writeTabData } from "../lib/tab-recovery";
import { useFileExplorer } from "./useFileExplorer";

export function useTabRecovery(id: string, folder: TemplateFolder | null) {
  const initialized = useRef<string | null>(null);
  useEffect(() => {
    if (!folder) return;
    const key = "vibe:tabs:" + id;
    if (initialized.current !== id) {
      initialized.current = id;
      const restored = restoreTabs(folder, readTabData(key));
      useFileExplorer.setState({
        playgroundId: id,
        templateData: folder,
        openFiles: [],
        activeFileId: null,
        editorContent: "",
        ...restored,
      });
      if (restored?.openFiles.some((file) => file.hasUnsavedChanges)) {
        toast.info("Recovered unsaved edits. Review them before saving.");
      }
    }

    // Keep the latest changes in memory between writes. Flush immediately on reload.
    let timer: number | undefined;
    function flush() {
      window.clearTimeout(timer);
      const { playgroundId, openFiles, activeFileId } =
        useFileExplorer.getState();
      if (playgroundId !== id) return;
      const tabs = openFiles.map((file) => ({
        id: file.id,
        draft: file.hasUnsavedChanges ? file.content : undefined,
      }));
      if (
        !writeTabData(key, tabs.length ? { tabs, active: activeFileId } : null)
      ) {
        toast.warning(
          "Tab recovery unavailable. Save your edits before reloading.",
          { id: key },
        );
      }
    }
    const unsubscribe = useFileExplorer.subscribe((state, previous) => {
      if (
        state.openFiles === previous.openFiles &&
        state.activeFileId === previous.activeFileId
      )
        return;
      window.clearTimeout(timer);
      if (!state.openFiles.length) flush();
      else timer = window.setTimeout(flush, 250);
    });
    window.addEventListener("pagehide", flush);
    return () => {
      unsubscribe();
      window.removeEventListener("pagehide", flush);
      flush();
    };
  }, [id, folder]);
}
