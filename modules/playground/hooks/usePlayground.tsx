import { useState, useEffect, useCallback } from "react";
import { toast } from "sonner";

import { restoreTailwind } from "../lib/restore-tailwind";
import type { TemplateFolder } from "../lib/path-to-json";
import { getPlaygroundById, SaveUpdatedCode } from "../actions";

type PlaygroundData = NonNullable<Awaited<ReturnType<typeof getPlaygroundById>>>;

interface UsePlaygroundReturn {
  playgroundData: PlaygroundData | null;
  templateData: TemplateFolder | null;
  isLoading: boolean;
  error: string | null;
  loadPlayground: () => Promise<void>;
  saveTemplateData: (data: TemplateFolder) => Promise<void>;
}

export const usePlayground = (id: string): UsePlaygroundReturn => {
  const [playgroundData, setPlaygroundData] = useState<PlaygroundData | null>(
    null
  );
  const [templateData, setTemplateData] = useState<TemplateFolder | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadPlayground = useCallback(async (signal?: AbortSignal) => {
    if (!id || signal?.aborted) return;

    try {
      setIsLoading(true);
      setError(null);

      const data = await getPlaygroundById(id);

      if (signal?.aborted) return;
      if (!data) throw new Error("Playground not found.");
      setPlaygroundData(data);
      const rawContent = data.templateFiles[0]?.content;

      if (typeof rawContent === "string") {
        const parsedContent = JSON.parse(rawContent);
        setTemplateData(data.template === "REACT" ? restoreTailwind(parsedContent) : parsedContent);
        toast.success("playground loaded successfully");
        return;
      }

      //   load template from api if not in saved content

      const res = await fetch(`/api/template/${id}`, { signal });

      if (!res.ok) {
        const body: { error?: string } | null = await res.json().catch(() => null);
        throw new Error(body?.error || `Failed to load template: ${res.status}`);
      }

      const templateRes = await res.json();
      if (signal?.aborted) return;

      if (templateRes.templateJson && Array.isArray(templateRes.templateJson)) {
        setTemplateData({
          folderName: "Root",
          items: templateRes.templateJson,
        });
      } else {
        setTemplateData(
          templateRes.templateJson || {
            folderName: "Root",
            items: [],
          }
        );
      }
      toast.success("Template loaded successfully");
    } catch (error) {
      if (signal?.aborted) return;
      console.error("Error loading playground:", error);
      setError(error instanceof Error ? error.message : "Failed to load playground data");
      toast.error("Failed to load playground data");
    } finally {
      if (!signal?.aborted) setIsLoading(false);
    }
  }, [id]);



  const saveTemplateData = useCallback(async(data:TemplateFolder)=>{
    try {
          await SaveUpdatedCode(id, data);
      setTemplateData(data);
      toast.success("Changes saved successfully");
    } catch (error) {
         console.error("Error saving template data:", error);
      toast.error("Failed to save changes");
      throw error;
    }
  },[id])


  useEffect(() => {
    const controller = new AbortController();
    queueMicrotask(() => void loadPlayground(controller.signal));
    return () => controller.abort();
  }, [loadPlayground]);

    return {
    playgroundData,
    templateData,
    isLoading,
    error,
    loadPlayground,
    saveTemplateData,
  };
};
