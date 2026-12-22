import { toast } from "sonner";
import type { Monaco, OnMount } from "@monaco-editor/react";
import { useCallback, useEffect, useRef, useState } from "react";

type CodeEditor = Parameters<OnMount>[0];

interface AISuggestionsState {
  suggestion: string | null;
  isLoading: boolean;
  position: { line: number; column: number } | null;
  decoration: string[];
  isEnabled: boolean;
}

interface UseAISuggestionsReturn extends AISuggestionsState {
  toggleEnabled: () => void;
  fetchSuggestion: (type: string, editor: CodeEditor) => Promise<void>;
  acceptSuggestion: (editor: CodeEditor, monaco: Monaco) => void;
  rejectSuggestion: (editor: CodeEditor) => void;
  clearSuggestion: (editor: CodeEditor) => void;
}

export const useAISuggestions = (): UseAISuggestionsReturn => {
  const [state, setState] = useState<AISuggestionsState>({
    suggestion: null,
    isLoading: false,
    position: null,
    decoration: [],
    isEnabled: true,
  });
  const enabled = useRef(true);
  const request = useRef<AbortController | null>(null);

  const clearSuggestion = useCallback(() => {
    request.current?.abort();
    request.current = null;
    setState((previous) => ({
      ...previous,
      suggestion: null,
      position: null,
      decoration: [],
      isLoading: false,
    }));
  }, []);

  const toggleEnabled = useCallback(() => {
    const nextEnabled = !enabled.current;
    enabled.current = nextEnabled;
    if (!nextEnabled) clearSuggestion();
    setState((previous) => ({ ...previous, isEnabled: nextEnabled }));
  }, [clearSuggestion]);

  const fetchSuggestion = useCallback(async (_type: string, editor: CodeEditor) => {
    const model = editor.getModel();
    const cursor = editor.getPosition();
    if (!enabled.current || !model || !cursor) return;

    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    const version = model.getVersionId();
    setState((previous) => ({ ...previous, suggestion: null, position: null, isLoading: true }));

    try {
      const offset = model.getOffsetAt(cursor);
      const code = model.getValue();
      const response = await fetch("/api/code-completion", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          before: code.slice(Math.max(0, offset - 4000), offset),
          after: code.slice(offset, offset + 1500),
          language: model.getLanguageId(),
        }),
      });
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "AI completion unavailable.");
      }

      const data: { suggestion?: unknown } = await response.json();
      const suggestion = typeof data.suggestion === "string" ? data.suggestion : "";
      const currentCursor = editor.getPosition();
      if (
        controller.signal.aborted ||
        !suggestion ||
        editor.getModel() !== model ||
        model.getVersionId() !== version ||
        !currentCursor ||
        !cursor.equals(currentCursor)
      ) return;

      setState((previous) => ({
        ...previous,
        suggestion,
        position: { line: cursor.lineNumber, column: cursor.column },
      }));
    } catch (error) {
      if (!controller.signal.aborted) toast.error(error instanceof Error ? error.message : "AI completion unavailable.");
    } finally {
      if (request.current === controller) {
        request.current = null;
        setState((previous) => ({ ...previous, isLoading: false }));
      }
    }
  }, []);

  useEffect(() => () => {
    request.current?.abort();
    request.current = null;
  }, []);

  return {
    ...state,
    toggleEnabled,
    fetchSuggestion,
    // PlaygroundEditor inserts the completion before calling this callback.
    acceptSuggestion: clearSuggestion,
    rejectSuggestion: clearSuggestion,
    clearSuggestion,
  };
};
