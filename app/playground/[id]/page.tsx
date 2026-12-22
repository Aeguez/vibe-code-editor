"use client";
import Link from "next/link";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable";
import { Separator } from "@/components/ui/separator";
import { SidebarInset, SidebarTrigger } from "@/components/ui/sidebar";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import LoadingStep from "@/modules/playground/components/loader";
import { PlaygroundEditor } from "@/modules/playground/components/playground-editor";
import { TemplateFileTree } from "@/modules/playground/components/playground-explorer";
import { usePanelRef } from "react-resizable-panels";
import { useIsMobile } from "@/hooks/use-mobile";
import { AIChatSidePanel } from "@/modules/ai-chat/components/ai-chat-sidebarpanel";
import ToggleAI from "@/modules/playground/components/toggle-ai";
import { useAISuggestions } from "@/modules/playground/hooks/useAISuggestion";
import { useFileExplorer } from "@/modules/playground/hooks/useFileExplorer";
import { useTabRecovery } from "@/modules/playground/hooks/useTabRecovery";
import { usePlayground } from "@/modules/playground/hooks/usePlayground";
import { findFilePath } from "@/modules/playground/lib";
import type {
  TemplateFile,
  TemplateFolder,
} from "@/modules/playground/lib/path-to-json";
import WebContainerPreview from "@/modules/webcontainers/components/webcontainer-preview";
import { angularSetupFix } from "@/modules/playground/lib/angular-setup";
import { useInstalledTypes } from "@/modules/playground/hooks/useInstalledTypes";
import { useWebContainer } from "@/modules/webcontainers/hooks/useWebContainer";
import {
  AlertCircle,
  FileText,
  FolderOpen,
  House,
  Save,
  Settings,
  X,
} from "lucide-react";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

const MainPlaygroundPage = () => {
  const { id } = useParams<{ id: string }>();
  const chatPanel = usePanelRef();
  const isMobile = useIsMobile();
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [isPreviewVisible, setIsPreviewVisible] = useState(true);
  const saveInProgress = useRef(false);

  const { playgroundData, templateData, isLoading, error, saveTemplateData } =
    usePlayground(id);

  const onInstalled = useInstalledTypes(playgroundData?.template);
  const aiSuggestions = useAISuggestions();

  const {
    setTemplateData,
    setActiveFileId,
    setOpenFiles,
    activeFileId,
    closeAllFiles,
    closeFile,
    openFile,
    openFiles,

    handleAddFile,
    handleAddFolder,
    handleDeleteFile,
    handleDeleteFolder,
    handleRenameFile,
    handleRenameFolder,
    updateFileContent,
  } = useFileExplorer();

  const {
    serverUrl,
    isLoading: containerLoading,
    error: containerError,
    instance,
    writeFileSync,
  } = useWebContainer();

  useTabRecovery(id, playgroundData?.id === id ? templateData : null);

  // Create wrapper functions that pass saveTemplateData
  const wrappedHandleAddFile = useCallback(
    (newFile: TemplateFile, parentPath: string) => {
      return handleAddFile(
        newFile,
        parentPath,
        writeFileSync,
        instance,
        saveTemplateData
      );
    },
    [handleAddFile, writeFileSync, instance, saveTemplateData]
  );

  const wrappedHandleAddFolder = useCallback(
    (newFolder: TemplateFolder, parentPath: string) => {
      return handleAddFolder(newFolder, parentPath, instance, saveTemplateData);
    },
    [handleAddFolder, instance, saveTemplateData]
  );

  const wrappedHandleDeleteFile = useCallback(
    (file: TemplateFile, parentPath: string) => {
      return handleDeleteFile(file, parentPath, saveTemplateData);
    },
    [handleDeleteFile, saveTemplateData]
  );

  const wrappedHandleDeleteFolder = useCallback(
    (folder: TemplateFolder, parentPath: string) => {
      return handleDeleteFolder(folder, parentPath, saveTemplateData);
    },
    [handleDeleteFolder, saveTemplateData]
  );

  const wrappedHandleRenameFile = useCallback(
    (
      file: TemplateFile,
      newFilename: string,
      newExtension: string,
      parentPath: string
    ) => {
      return handleRenameFile(
        file,
        newFilename,
        newExtension,
        parentPath,
        saveTemplateData
      );
    },
    [handleRenameFile, saveTemplateData]
  );

  const wrappedHandleRenameFolder = useCallback(
    (folder: TemplateFolder, newFolderName: string, parentPath: string) => {
      return handleRenameFolder(
        folder,
        newFolderName,
        parentPath,
        saveTemplateData
      );
    },
    [handleRenameFolder, saveTemplateData]
  );

  const activeFile = openFiles.find((file) => file.id === activeFileId);
  const angularFix = playgroundData?.template === "ANGULAR" && activeFile?.id === "src/main.ts"
    ? angularSetupFix(activeFile.content) : null;
  const hasUnsavedChanges = openFiles.some((file) => file.hasUnsavedChanges);

  const handleFileSelect = (file: TemplateFile) => {
    openFile(file);
  };

  const saveFiles = useCallback(
    async (fileIds: string[]) => {
      const { openFiles, templateData } = useFileExplorer.getState();
      if (saveInProgress.current || !templateData || fileIds.length === 0) return;

      const files = openFiles.filter((file) => fileIds.includes(file.id));
      if (files.length === 0) return;

      saveInProgress.current = true;
      try {
        const contentByPath = new Map<string, string>();
        for (const file of files) {
          const path = findFilePath(file, templateData);
          if (!path) throw new Error(`Could not find file: ${file.filename}`);
          contentByPath.set(path, file.content);
        }

        function updateFolder(folder: TemplateFolder, prefix = ""): TemplateFolder {
          return {
            ...folder,
            items: folder.items.map((item) => {
              if ("folderName" in item) {
                return updateFolder(item, `${prefix}${item.folderName}/`);
              }
              const extension = item.fileExtension ? `.${item.fileExtension}` : "";
              const content = contentByPath.get(`${prefix}${item.filename}${extension}`);
              return content === undefined ? item : { ...item, content };
            }),
          };
        }

        const updatedTemplateData = updateFolder(templateData);
        if (instance) {
          for (const [path, content] of contentByPath) {
            await writeFileSync(path, content);
          }
        }

        await saveTemplateData(updatedTemplateData);
        setTemplateData(updatedTemplateData);

        const savedContent = new Map(files.map((file) => [file.id, file.content]));
        setOpenFiles(
          useFileExplorer.getState().openFiles.map((file) => {
            const content = savedContent.get(file.id);
            return content === undefined
              ? file
              : {
                  ...file,
                  originalContent: content,
                  hasUnsavedChanges: file.content !== content,
                };
          }),
        );
      } catch (error) {
        console.error("Error saving playground files:", error);
        toast.error(files.length === 1 ? "Failed to save file" : "Failed to save files");
      } finally {
        saveInProgress.current = false;
      }
    },
    [instance, saveTemplateData, setOpenFiles, setTemplateData, writeFileSync],
  );

  const handleSave = useCallback(() => {
    if (activeFileId) void saveFiles([activeFileId]);
  }, [activeFileId, saveFiles]);

  const handleSaveAll = useCallback(() => {
    const unsavedFiles = useFileExplorer.getState().openFiles.filter(
      (file) => file.hasUnsavedChanges,
    );
    if (unsavedFiles.length === 0) {
      toast.info("No unsaved changes");
      return;
    }
    void saveFiles(unsavedFiles.map((file) => file.id));
  }, [saveFiles]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== "s") return;
      event.preventDefault();
      if (event.shiftKey) {
        handleSaveAll();
      } else {
        handleSave();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleSave, handleSaveAll]);

  const homeLink = (
    <Link
      href="/dashboard"
      aria-label="Home — back to your playgrounds"
      title="Back to your playgrounds"
      className={buttonVariants({ variant: "ghost", size: "sm" })}
      onNavigate={(event) => {
        if (hasUnsavedChanges && !window.confirm("Leave without saving your changes?")) {
          event.preventDefault();
          return;
        }
        closeAllFiles();
      }}
    >
      <House aria-hidden="true" className="size-4" />
      <span className="hidden sm:inline">Home</span>
    </Link>
  );

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-[calc(100vh-4rem)] p-4">
        <AlertCircle className="h-12 w-12 text-red-500 mb-4" />
        <h2 className="text-xl font-semibold text-red-600 mb-2">
          Something went wrong
        </h2>
        <p className="text-gray-600 mb-4">{error}</p>
        <Button onClick={() => window.location.reload()} variant="destructive">
          Try Again
        </Button>
        {homeLink}
      </div>
    );
  }

  // Loading state
  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center h-[calc(100vh-4rem)] p-4">
        <div className="w-full max-w-md p-6 rounded-lg shadow-sm border">
          <h2 className="text-xl font-semibold mb-6 text-center">
            Loading Playground
          </h2>
          <div className="mb-8">
            <LoadingStep
              currentStep={1}
              step={1}
              label="Loading playground data"
            />
            <LoadingStep
              currentStep={2}
              step={2}
              label="Setting up environment"
            />
            <LoadingStep currentStep={3} step={3} label="Ready to code" />
          </div>
        </div>
      </div>
    );
  }

  // No template data
  if (!templateData) {
    return (
      <div className="flex flex-col items-center justify-center h-[calc(100vh-4rem)] p-4">
        <FolderOpen className="h-12 w-12 text-amber-500 mb-4" />
        <h2 className="text-xl font-semibold text-amber-600 mb-2">
          No template data available
        </h2>
        <Button onClick={() => window.location.reload()} variant="outline">
          Reload Template
        </Button>
        {homeLink}
      </div>
    );
  }

  return (
    <TooltipProvider>
      <>
        <TemplateFileTree
          data={templateData}
          onFileSelect={handleFileSelect}
          selectedFile={activeFile}
          title="File Explorer"
          onAddFile={wrappedHandleAddFile}
          onAddFolder={wrappedHandleAddFolder}
          onDeleteFile={wrappedHandleDeleteFile}
          onDeleteFolder={wrappedHandleDeleteFolder}
          onRenameFile={wrappedHandleRenameFile}
          onRenameFolder={wrappedHandleRenameFolder}
        />
        <SidebarInset className="min-w-0">
          <header className="flex h-16 shrink-0 items-center gap-2 border-b px-4">
            <SidebarTrigger className="-ml-1" />
            {homeLink}
            <Separator orientation="vertical" className="mr-2 h-4" />

            <div className="flex min-w-0 flex-1 items-center gap-2">
              <div className="flex min-w-0 flex-col flex-1">
                <h1 className="truncate text-sm font-medium">
                  {playgroundData?.title || "Code Playground"}
                </h1>
                <p className="truncate text-xs text-muted-foreground">
                  {openFiles.length} File(s) Open
                  {hasUnsavedChanges && " • Unsaved changes"}
                </p>
              </div>

              <div className="flex items-center gap-1">
                <Tooltip>
                  <TooltipTrigger
                    render={
                      <Button
                        size="sm"
                        variant="outline"
                        aria-label="Save file"
                        onClick={handleSave}
                        disabled={!activeFile?.hasUnsavedChanges}
                      >
                        <Save className="h-4 w-4" />
                      </Button>
                    }
                  />
                  <TooltipContent>Save (Ctrl+S)</TooltipContent>
                </Tooltip>

                <Tooltip>
                  <TooltipTrigger
                    render={
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={handleSaveAll}
                        disabled={!hasUnsavedChanges}
                      >
                        <Save className="h-4 w-4" /> All
                      </Button>
                    }
                  />
                  <TooltipContent>Save All (Ctrl+Shift+S)</TooltipContent>
                </Tooltip>

               <ToggleAI
                onOpenChat={() => chatPanel.current?.expand()}
                isEnabled={aiSuggestions.isEnabled}
                onToggle={aiSuggestions.toggleEnabled}
                suggestionLoading={aiSuggestions.isLoading}
               />

                <DropdownMenu>
                  <DropdownMenuTrigger
                    render={
                      <Button size="sm" variant="outline" aria-label="Playground settings">
                        <Settings className="h-4 w-4" />
                      </Button>
                    }
                  />
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem
                      onClick={() => setIsPreviewVisible(!isPreviewVisible)}
                    >
                      {isPreviewVisible ? "Hide" : "Show"} Preview
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={closeAllFiles}>
                      Close All Files
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>
          </header>

          <div className="h-[calc(100dvh-4rem)] min-w-0">
            <ResizablePanelGroup orientation={isMobile ? "vertical" : "horizontal"}>
              <ResizablePanel id="workspace" defaultSize="100%" minSize="40%">
                {openFiles.length > 0 ? (
                  <div className="h-full flex flex-col">
                    <div className="shrink-0 overflow-x-auto border-b bg-muted/30">
                      <Tabs
                        value={activeFileId || ""}
                        onValueChange={setActiveFileId}
                      >
                        <div className="flex items-center justify-between px-4 py-2">
                          <TabsList className="h-8 bg-transparent p-0">
                            {openFiles.map((file) => (
                              <TabsTrigger
                                key={file.id}
                                value={file.id}
                                className="relative h-8 px-3 data-[state=active]:bg-background data-[state=active]:shadow-sm group"
                              >
                                <div className="flex items-center gap-2">
                                  <FileText className="h-3 w-3" />
                                  <span>
                                    {file.filename}.{file.fileExtension}
                                  </span>
                                  {file.hasUnsavedChanges && (
                                    <span className="h-2 w-2 rounded-full bg-orange-500" />
                                  )}
                                  <span
                                    className="ml-2 h-4 w-4 hover:bg-destructive hover:text-destructive-foreground rounded-sm flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      closeFile(file.id);
                                    }}
                                  >
                                    <X className="h-3 w-3" />
                                  </span>
                                </div>
                              </TabsTrigger>
                            ))}
                          </TabsList>

                          {openFiles.length > 1 && (
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={closeAllFiles}
                              className="h-6 px-2 text-xs"
                            >
                              Close All
                            </Button>
                          )}
                        </div>
                      </Tabs>
                    </div>
                    <div className="min-h-0 flex-1">
                      <ResizablePanelGroup
                        orientation="horizontal"
                        className="h-full"
                      >
                        <ResizablePanel defaultSize={isPreviewVisible ? "50%" : "100%"}>
                          <div className="flex h-full min-h-0 flex-col">
                            {angularFix && activeFile && (
                              <div className="flex flex-wrap items-center gap-2 border-b bg-muted p-2 text-xs">
                                <span className="flex-1">Angular startup setup is missing. Review the fix before saving.</span>
                                <Button size="sm" onClick={() => updateFileContent(activeFile.id, angularFix)}>
                                  Fix Angular setup
                                </Button>
                              </div>
                            )}
                            <div className="min-h-0 flex-1">
                              <PlaygroundEditor
                                folder={templateData}
                                template={playgroundData?.template}
                                activeFile={activeFile}
                                content={activeFile?.content || ""}
                                onContentChange={(value) =>
                                  activeFileId && updateFileContent(activeFileId , value)
                                }
                                suggestion={aiSuggestions.suggestion}
                                suggestionLoading={aiSuggestions.isLoading}
                                suggestionPosition={aiSuggestions.position}
                                onAcceptSuggestion={(editor , monaco)=>aiSuggestions.acceptSuggestion(editor , monaco)}

                                  onRejectSuggestion={(editor) =>
                                  aiSuggestions.rejectSuggestion(editor)
                                }
                                onTriggerSuggestion={(type, editor) =>
                                  aiSuggestions.fetchSuggestion(type, editor)
                                }
                              />
                            </div>
                          </div>
                        </ResizablePanel>

                        {isPreviewVisible && (
                          <>
                            <ResizableHandle />
                            <ResizablePanel defaultSize="50%">
                              <WebContainerPreview
                                onInstalled={onInstalled}
                                showApiPath={playgroundData?.template === "HONO" || playgroundData?.template === "EXPRESS"}
                                templateData={templateData}
                                instance={instance}
                                writeFileSync={writeFileSync}
                                isLoading={containerLoading}
                                error={containerError}
                                serverUrl={serverUrl ?? ""}
                              />
                            </ResizablePanel>
                          </>
                        )}
                      </ResizablePanelGroup>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col h-full items-center justify-center text-muted-foreground gap-4">
                    <FileText className="h-16 w-16 text-gray-300" />
                    <div className="text-center">
                      <p className="text-lg font-medium">No files open</p>
                      <p className="text-sm text-gray-500">
                        Select a file from the sidebar to start editing
                      </p>
                    </div>
                  </div>
                )}
              </ResizablePanel>
              <ResizableHandle withHandle={isChatOpen} className={isChatOpen ? undefined : "hidden"} />
              <ResizablePanel
                id="ai-chat"
                panelRef={chatPanel}
                collapsible
                defaultSize="0%"
                collapsedSize="0%"
                minSize={isMobile ? "50%" : "32%"}
                maxSize="60%"
                onResize={({ asPercentage }) => setIsChatOpen(asPercentage > 0)}
              >
                <AIChatSidePanel
                  key={id}
                  playgroundId={id}
                  folder={templateData}
                  activeFile={activeFile?.id}
                  template={playgroundData?.template}
                  isOpen={isChatOpen}
                  onClose={() => chatPanel.current?.collapse()}
                />
              </ResizablePanel>
            </ResizablePanelGroup>
          </div>
        </SidebarInset>
      </>
    </TooltipProvider>
  );
};

export default MainPlaygroundPage;
