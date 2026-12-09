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

  const fetchSuggestion = useCallback(async (type: string, editor: CodeEditor) => {
    const model = editor.getModel();
    const cursor = editor.getPosition();
    if (!enabled.current || !model || !cursor) return;

    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    const version = model.getVersionId();
    setState((previous) => ({ ...previous, suggestion: null, position: null, isLoading: true }));

    try {
      const response = await fetch("/api/code-completion", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          fileContent: model.getValue(),
          cursorLine: cursor.lineNumber - 1,
          cursorColumn: cursor.column - 1,
          suggestionType: type,
        }),
      });
      if (!response.ok) throw new Error(`API responded with status ${response.status}`);

      const data: { suggestion?: unknown } = await response.json();
      const suggestion = typeof data.suggestion === "string" ? data.suggestion.trim() : "";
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
      if (!controller.signal.aborted) console.error("Error fetching code suggestion:", error);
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
