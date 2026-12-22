"use client";

import { Button } from "@/components/ui/button";
// import { createPlayground } from "@/features/playground/actions";
import { SidebarGroupAction } from "@/components/ui/sidebar";
import { FolderPlus, Plus } from "lucide-react";
import Image from "next/image";
import { useState } from "react";
import { toast } from "sonner";
import TemplateSelectingModal from "./template-selecting-modal";
import { createPlayground } from "../actions";

const AddNewButton = ({ sidebar = false }: { sidebar?: boolean }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);

  const handleSubmit = async (data: {
    title: string;
    template: "REACT" | "NEXTJS" | "EXPRESS" | "VUE" | "HONO" | "ANGULAR";
    description?: string;
  }) => {
    try {
      const playground = await createPlayground(data);
      toast.success("Playground created successfully");
      setIsModalOpen(false);
      // A document navigation applies the playground's isolation headers.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign(`/playground/${playground.id}`);
    } catch {
      toast.error("Failed to create playground");
    }
  };

  return (
    <>
      {sidebar ? (
        <SidebarGroupAction
          title="Create new playground"
          aria-label="Create new playground"
          onClick={() => setIsModalOpen(true)}
        >
          <FolderPlus />
        </SidebarGroupAction>
      ) : (
        <div
          onClick={() => setIsModalOpen(true)}
          className="group px-6 py-6 flex flex-row justify-between items-center border rounded-lg bg-muted cursor-pointer
        transition-all duration-300 ease-in-out
        hover:bg-background hover:border-[#E93F3F] hover:scale-[1.02]
        shadow-[0_2px_10px_rgba(0,0,0,0.08)]
        hover:shadow-[0_10px_30px_rgba(233,63,63,0.15)]"
        >
          <div className="flex flex-row justify-center items-start gap-4">
            <Button
              variant={"outline"}
              className="flex justify-center items-center bg-white group-hover:bg-[#fff8f8] group-hover:border-[#E93F3F] group-hover:text-[#E93F3F] transition-colors duration-300"
              size={"icon"}
            >
              <Plus
                size={30}
                className="transition-transform duration-300 group-hover:rotate-90"
              />
            </Button>
            <div className="flex flex-col">
              <h1 className="text-xl font-bold text-[#e93f3f]">Add New</h1>
              <p className="text-sm text-muted-foreground max-w-[220px]">
                Create a new playground
              </p>
            </div>
          </div>

          <div className="relative overflow-hidden">
            <Image
              src={"/add-new.svg"}
              alt="Create new playground"
              width={150}
              height={150}
              className="transition-transform duration-300 group-hover:scale-110"
            />
          </div>
        </div>
      )}
      {isModalOpen && (
        <TemplateSelectingModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          onSubmit={handleSubmit}
        />
      )}
    </>
  );
};

export default AddNewButton;
