"use client";
import { useEffect, useState, useRef } from "react";

import { restoreTailwind } from "@/modules/playground/lib/restore-tailwind";
import { transformToWebContainerFormat } from "../hooks/transformer";
import { CheckCircle, Loader2, XCircle } from "lucide-react";
import { Progress } from "@/components/ui/progress";

import type { WebContainer, WebContainerProcess } from "@webcontainer/api";
import type { TemplateFolder } from "@/modules/playground/lib/path-to-json";
import TerminalComponent, { type TerminalRef } from "./terminal";

interface WebContainerPreviewProps {
  onInstalled?: (container: WebContainer) => void;
  showApiPath?: boolean;
  templateData: TemplateFolder;
  serverUrl: string;
  isLoading: boolean;
  error: string | null;
  instance: WebContainer | null;
  writeFileSync: (path: string, content: string) => Promise<void>;
  forceResetup?: boolean; // Optional prop to force re-setup
}
const WebContainerPreview = (props: WebContainerPreviewProps) => {
  const source = props.templateData.github;
  const [approved, setApproved] = useState<string>();
  if (source && approved !== source.repository) {
    return (
      <section className="m-auto max-w-md space-y-4 p-6 text-sm">
        <h2 className="break-all text-lg font-semibold">{source.repository}</h2>
        <p>Review package.json and the source before running. Installing dependencies and running npm run {source.script} can execute third-party code in your browser’s WebContainer. Only continue if you trust this project.</p>
        {source.skipped > 0 && <p className="text-muted-foreground">Skipped {source.skipped} files during import. Some assets or configuration may be missing.</p>}
        <button className="rounded-md bg-primary px-4 py-2 text-primary-foreground" onClick={() => setApproved(source.repository)}>Install and run preview</button>
      </section>
    );
  }
  return <PreviewSession key={String(Boolean(props.forceResetup))} {...props} />;
};

function PreviewSession({
  onInstalled,
  showApiPath,
  templateData,
  error,
  instance,
  isLoading,
  serverUrl,
  forceResetup = false,
}: WebContainerPreviewProps) {
  const [apiPath, setApiPath] = useState("/");
  const [previewUrl, setPreviewUrl] = useState("");
  const [currentStep, setCurrentStep] = useState(0);
  const [setupError, setSetupError] = useState<string | null>(null);
  const terminalRef = useRef<TerminalRef>(null);
  const existingUrl = forceResetup ? "" : serverUrl;
  const totalSteps = 4;

  useEffect(() => {
    if (!instance) return;
    return instance.on("preview-message", (event) => {
      const message = "message" in event ? event.message : event.args.map(String).join(" ");
      const text = message.slice(0, 2000).replace(/\u001b/g, "");
      terminalRef.current?.writeToTerminal("\r\n[Preview] " + text + "\r\n");
    });
  }, [instance]);

  useEffect(() => {
    if (!instance || isLoading || error || existingUrl) return;

    const controller = new AbortController();
    const { signal } = controller;
    let process: WebContainerProcess | undefined;
    let unsubscribe: (() => void) | undefined;

    const write = (data: string) => terminalRef.current?.writeToTerminal(data);
    const streamOutput = (runningProcess: WebContainerProcess) => {
      let tail = "";
      const done = runningProcess.output.pipeTo(new WritableStream<string>({
        write(chunk) {
          tail = (tail + chunk).slice(-3000);
          write(chunk);
        },
      }), { signal }).catch((err: unknown) => {
        if (!signal.aborted) console.error("Failed to stream preview output:", err);
      });
      return async () => {
        await done;
        return tail.replace(/\u001b\[[0-9;?]*[a-zA-Z]/g, "").trim();
      };
    };

    async function setup(container: WebContainer) {
      try {
        // Let effect cleanup cancel setup before starting work.
        await Promise.resolve();
        if (signal.aborted) return;

        setSetupError(null);
        setPreviewUrl("");
        setCurrentStep(1);
        write("🔄 Transforming template data...\r\n");
        const files = transformToWebContainerFormat(restoreTailwind(templateData));

        setCurrentStep(2);
        write("📁 Mounting files to WebContainer...\r\n");
        await container.mount(files);
        if (signal.aborted) return;

        setCurrentStep(3);
        write("📦 Installing dependencies...\r\n");
        const install = await container.spawn("npm", ["install", "--include=dev"]);
        if (signal.aborted) {
          install.kill();
          return;
        }
        process = install;
        const installLog = streamOutput(install);

        const installExitCode = await install.exit;
        process = undefined;
        if (signal.aborted) return;
        if (installExitCode !== 0) {
          throw new Error(`Failed to install dependencies. Exit code: ${installExitCode}\n${await installLog()}`);
        }

        onInstalled?.(container);
        setCurrentStep(4);
        write("🚀 Starting development server...\r\n");
        let serverReady = false;
        unsubscribe = container.on("server-ready", (_port, url) => {
          if (signal.aborted) return;
          serverReady = true;
          write(`🌐 Server ready at ${url}\r\n`);
          setPreviewUrl(url);
        });
        const server = await container.spawn("npm", ["run", templateData.github?.script ?? "start"]);
        if (signal.aborted) {
          server.kill();
          return;
        }
        process = server;
        const serverLog = streamOutput(server);

        const exitCode = await server.exit;
        process = undefined;
        if (!signal.aborted && !serverReady) {
          throw new Error(`Development server exited before it was ready. Exit code: ${exitCode}\n${await serverLog()}`);
        }
      } catch (err) {
        if (signal.aborted) return;
        const message = err instanceof Error ? err.message : String(err);
        write(`❌ Error: ${message}\r\n`);
        setSetupError(message);
      }
    }

    void setup(instance);

    return () => {
      controller.abort();
      unsubscribe?.();
      process?.kill();
    };
  }, [instance, templateData, isLoading, error, existingUrl, onInstalled]);

  const url = existingUrl || previewUrl;

  if (isLoading) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="text-center space-y-4 max-w-md p-6 rounded-lg bg-gray-50 dark:bg-gray-900">
          <Loader2 className="h-10 w-10 animate-spin text-primary mx-auto" />
          <h3 className="text-lg font-medium">Initializing WebContainer</h3>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Setting up the environment for your project...
          </p>
        </div>
      </div>
    );
  }

  if (error || (!existingUrl && setupError)) {
    return (
      <div className="h-full overflow-auto">
        <div className="bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 p-6 rounded-lg max-w-md min-w-0 max-h-full overflow-auto">
          <div className="flex items-center gap-2 mb-3">
            <XCircle className="h-5 w-5" />
            <h3 className="font-semibold">Error</h3>
          </div>
          <p className="whitespace-pre-wrap break-words text-sm">{error || setupError}</p>
        </div>
      </div>
    );
  }
  const getStepIcon = (stepIndex: number) => {
    if (stepIndex < currentStep) {
      return <CheckCircle className="h-5 w-5 text-green-500" />;
    } else if (stepIndex === currentStep) {
      return <Loader2 className="h-5 w-5 animate-spin text-blue-500" />;
    } else {
      return <div className="h-5 w-5 rounded-full border-2 border-gray-300" />;
    }
  };

  const getStepText = (stepIndex: number, label: string) => {
    const isActive = stepIndex === currentStep;
    const isComplete = stepIndex < currentStep;

    return (
      <span
        className={`text-sm font-medium ${
          isComplete
            ? "text-green-600"
            : isActive
            ? "text-blue-600"
            : "text-gray-500"
        }`}
      >
        {label}
      </span>
    );
  };

  return (
    <div className="h-full w-full flex flex-col">
      {!url ? (
        <div className="h-full flex flex-col">
          <div className="w-full max-w-md p-6 m-5 rounded-lg bg-white dark:bg-zinc-800 shadow-sm mx-auto">
            <Progress
              value={(currentStep / totalSteps) * 100}
              className="h-2 mb-6"
            />

            <div className="space-y-4 mb-6">
              <div className="flex items-center gap-3">
                {getStepIcon(1)}
                {getStepText(1, "Transforming template data")}
              </div>
              <div className="flex items-center gap-3">
                {getStepIcon(2)}
                {getStepText(2, "Mounting files")}
              </div>
              <div className="flex items-center gap-3">
                {getStepIcon(3)}
                {getStepText(3, "Installing dependencies")}
              </div>
              <div className="flex items-center gap-3">
                {getStepIcon(4)}
                {getStepText(4, "Starting development server")}
              </div>
            </div>
          </div>

          {/* Terminal */}
          <div className="flex-1 p-4">
            <TerminalComponent
              ref={terminalRef}
              webContainerInstance={instance}
              theme="dark"
              className="h-full"
            />
          </div>
        </div>
      ) : (
        <div className="h-full flex flex-col">
          {showApiPath && (
            <form
              className="flex items-center gap-2 border-b px-3 py-2 text-sm"
              onSubmit={(event) => {
                event.preventDefault();
                const value = String(new FormData(event.currentTarget).get("path") ?? "").trim();
                setApiPath("/" + value.replace(/^\/+/, ""));
              }}
            >
              <span className="font-mono text-emerald-500">GET</span>
              <input
                name="path"
                aria-label="API endpoint path"
                defaultValue={apiPath}
                placeholder="/health"
                className="min-w-0 flex-1 rounded border bg-background px-2 py-1 font-mono"
              />
              <button type="submit" className="rounded bg-primary px-3 py-1 text-primary-foreground">Go</button>
            </form>
          )}
          <div className="min-h-0 flex-1">
            <iframe
              src={showApiPath ? new URL(url).origin + apiPath : url}
              className="w-full h-full border-none"
              title="WebContainer Preview"
            />
          </div>

          <div className="h-64 border-t">
            <TerminalComponent
              ref={terminalRef}
              webContainerInstance={instance}
              theme="dark"
              className="h-full"
            />
          </div>
        </div>
      )}
    </div>
  );
}

export default WebContainerPreview;
