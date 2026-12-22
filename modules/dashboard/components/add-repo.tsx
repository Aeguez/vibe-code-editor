"use client";
import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { importPublicRepository } from "../actions";
import { Download } from "lucide-react";
import Image from "next/image";

const AddRepo = () => {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return (
    <>
      <button
        type="button"
        onClick={() => {
          setError("");
          setOpen(true);
        }}
        className="group text-left px-6 py-6 flex flex-row justify-between items-center border rounded-lg bg-muted cursor-pointer
      transition-all duration-300 ease-in-out
      hover:bg-background hover:border-[#E93F3F] hover:scale-[1.02]
      shadow-[0_2px_10px_rgba(0,0,0,0.08)]
      hover:shadow-[0_10px_30px_rgba(233,63,63,0.15)]"
      >
        <span className="flex flex-row justify-center items-start gap-4">
          <span className="flex justify-center items-center size-9 rounded-lg border group-hover:bg-[#fff8f8] group-hover:border-[#E93F3F] group-hover:text-[#E93F3F] transition-colors duration-300">
            <Download
              size={30}
              className="transition-transform duration-300 group-hover:translate-y-1"
            />
          </span>
          <span className="flex flex-col">
            <span className="text-xl font-bold text-[#e93f3f]">
              Import GitHub Repository
            </span>
            <span className="text-sm text-muted-foreground max-w-[220px]">
              Create a playground from a public repository
            </span>
          </span>
        </span>

        <span className="relative overflow-hidden">
          <Image
            src={"/github.svg"}
            alt=""
            width={150}
            height={150}
            className="transition-transform duration-300 group-hover:scale-110"
          />
        </span>
      </button>
      <Dialog
        open={open}
        onOpenChange={(value) => {
          if (!busy) setOpen(value);
        }}
      >
        <DialogContent>
          <DialogTitle>Import GitHub repository</DialogTitle>
          <DialogDescription>
            Copy the default branch into a new playground. Changes stay here.
            Only import projects you trust.
          </DialogDescription>
          <form
            className="space-y-4"
            onSubmit={async (event) => {
              event.preventDefault();
              if (busy) return;
              const url = String(new FormData(event.currentTarget).get("url"));
              setBusy(true);
              setError("");
              try {
                const result = await importPublicRepository(url);
                if (!result.id) {
                  setError(result.error);
                  setBusy(false);
                  return;
                }
                // A full navigation applies the WebContainer isolation headers.
                // eslint-disable-next-line @next/next/no-location-assign-relative-destination
                window.location.assign(`/playground/${result.id}`);
              } catch {
                setError("Could not reach the importer. Try again.");
                setBusy(false);
              }
            }}
          >
            <label className="block text-sm font-medium">
              Public repository URL
              <input
                className="mt-2 w-full rounded-md border bg-background p-3"
                type="url"
                name="url"
                placeholder="https://github.com/owner/repository"
                required
                disabled={busy}
              />
            </label>
            <p className="text-sm text-muted-foreground">
              React, Next.js, Vue, Angular, Hono or Express with a root
              package.json and a dev or start script. Up to 500 files and 800 KB
              of text. Binary files, environment files and build output are
              skipped.
            </p>
            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}
            <Button type="submit" disabled={busy}>
              {busy ? "Importing…" : "Import playground"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default AddRepo;
