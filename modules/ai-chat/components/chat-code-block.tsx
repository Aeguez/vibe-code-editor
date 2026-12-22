import { Check, Copy } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { Components } from "react-markdown";
import { toast } from "sonner";

export const ChatCodeBlock: Components["pre"] = ({ children, node }) => {
  const block = useRef<HTMLPreElement>(null);
  const timer = useRef<number | undefined>(undefined);
  const [copied, setCopied] = useState(false);
  const code = node?.children[0];
  const classes = code?.type === "element" && code.properties.className;
  const language = Array.isArray(classes)
    ? classes
        .map(String)
        .find((name) => name.startsWith("language-"))
        ?.slice(9)
    : undefined;

  useEffect(() => () => window.clearTimeout(timer.current), []);

  async function copyCode() {
    if (!block.current) return;
    try {
      // Markdown adds one trailing newline to the rendered code.
      await navigator.clipboard.writeText(
        (block.current.textContent ?? "").replace(/\n$/, ""),
      );
      setCopied(true);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
      toast.error(
        "Clipboard unavailable. Select the code and copy it manually.",
      );
    }
  }

  return (
    <div className="my-4 overflow-hidden rounded-lg border border-zinc-700/60 bg-zinc-800">
      <div className="flex items-center justify-between gap-3 border-b border-zinc-700/60 bg-zinc-900/60 px-4 py-1.5 text-xs text-zinc-300">
        <span className="truncate font-mono">{language || "Code"}</span>
        <button
          type="button"
          onClick={copyCode}
          className="flex shrink-0 items-center gap-1.5 rounded px-2 py-1.5 hover:bg-zinc-700 hover:text-white focus-visible:outline-2 focus-visible:outline-zinc-300"
        >
          {copied ? (
            <Check aria-hidden className="size-3.5 text-emerald-400" />
          ) : (
            <Copy aria-hidden className="size-3.5" />
          )}
          <span aria-live="polite">{copied ? "Copied!" : "Copy code"}</span>
        </button>
      </div>
      <pre
        ref={block}
        className="m-0 overflow-x-auto bg-transparent p-4 text-sm text-zinc-100"
      >
        {children}
      </pre>
    </div>
  );
};
