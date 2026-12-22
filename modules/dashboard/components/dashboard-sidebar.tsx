"use client";

import { useState } from "react";
import { useTheme } from "next-themes";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { MarkedToggleButton } from "./marked-toggle";
import AddNewButton from "./add-new";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Code2,
  Compass,
  ChevronDown,
  History,
  Home,
  LayoutDashboard,
  Lightbulb,
  type LucideIcon,
  Plus,
  Settings,
  Star,
  Terminal,
  Zap,
  Database,
  FlameIcon,
} from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarGroupAction,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  useSidebar,
} from "@/components/ui/sidebar";
import Image from "next/image";

// Define the interface for a single playground item, icon is now a string
interface PlaygroundData {
  id: string;
  name: string;
  icon: string; // Changed to string
  starred: boolean;
}

// Map icon names (strings) to their corresponding LucideIcon components
const lucideIconMap: Record<string, LucideIcon> = {
  Zap: Zap,
  Lightbulb: Lightbulb,
  Database: Database,
  Compass: Compass,
  FlameIcon: FlameIcon,
  Terminal: Terminal,
  Code2: Code2, // Include the default icon
  // Add any other icons you might use dynamically
};

export function DashboardSidebar({
  initialPlaygroundData,
}: {
  initialPlaygroundData: PlaygroundData[];
}) {
  const [panel, setPanel] = useState<"settings" | "stars" | null>(null);
  const [expanded, setExpanded] = useState(true);
  const { theme, setTheme } = useTheme();
  const { setOpenMobile } = useSidebar();
  const pathname = usePathname();
  const starredPlaygrounds = initialPlaygroundData.filter(
    (playground) => playground.starred,
  );
  const recentPlaygrounds = initialPlaygroundData.slice(0, 8);

  return (
    <Sidebar variant="inset" collapsible="icon" className="border-1 border-r">
      <SidebarHeader>
        <div className="flex items-center gap-2 px-4 py-3 justify-center">
          <Image src={"/logo.svg"} alt="logo" height={60} width={60} />
        </div>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton
                render={
                  <Link href="/">
                    <Home className="h-4 w-4" />
                    <span>Home</span>
                  </Link>
                }
                isActive={pathname === "/"}
                tooltip="Home"
              />
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton
                render={
                  <Link href="/dashboard">
                    <LayoutDashboard className="h-4 w-4" />
                    <span>Dashboard</span>
                  </Link>
                }
                isActive={pathname === "/dashboard"}
                tooltip="Dashboard"
              />
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel
            render={<button type="button" />}
            className="cursor-pointer hover:text-foreground mr-9"
            aria-expanded={expanded}
            onClick={() => setExpanded(!expanded)}
          >
            <Star className="mr-2" /> Starred
            <ChevronDown className={expanded ? "ml-2" : "ml-2 -rotate-90"} />
          </SidebarGroupLabel>
          <SidebarGroupAction
            title="Manage starred playgrounds"
            aria-label="Manage starred playgrounds"
            onClick={() => setPanel("stars")}
          >
            <Plus />
          </SidebarGroupAction>
          {expanded &&
            (starredPlaygrounds.length ? (
              <ProjectLinks projects={starredPlaygrounds} />
            ) : (
              <button
                className="px-3 py-2 text-left text-sm text-muted-foreground hover:text-foreground group-data-[collapsible=icon]:hidden"
                onClick={() => setPanel("stars")}
              >
                Choose playgrounds to star
              </button>
            ))}
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel>
            <History className="mr-2" /> Recent
          </SidebarGroupLabel>
          <AddNewButton sidebar />
          <ProjectLinks projects={recentPlaygrounds} />
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton
                tooltip="View all playgrounds"
                render={
                  <a href="#playgrounds" onClick={() => setOpenMobile(false)}>
                    <span className="text-sm text-muted-foreground">
                      View all playgrounds
                    </span>
                  </a>
                }
              />
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              onClick={() => setPanel("settings")}
              tooltip="Settings"
            >
              <Settings />
              <span>Settings</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
      <Dialog
        open={panel !== null}
        onOpenChange={(open) => {
          if (!open) setPanel(null);
        }}
      >
        <DialogContent>
          {panel === "settings" ? (
            <>
              <DialogTitle>Settings</DialogTitle>
              <DialogDescription>
                Choose the appearance for this browser.
              </DialogDescription>
              <label className="flex items-center justify-between">
                Theme
                <select
                  className="rounded border bg-background p-2"
                  value={theme ?? "system"}
                  onChange={(event) => setTheme(event.target.value)}
                >
                  <option value="system">System</option>
                  <option value="light">Light</option>
                  <option value="dark">Dark</option>
                </select>
              </label>
            </>
          ) : (
            <>
              <DialogTitle>Starred playgrounds</DialogTitle>
              <DialogDescription>
                {initialPlaygroundData.length
                  ? "Select a playground to add or remove its star."
                  : "Create a playground first using Add New."}
              </DialogDescription>
              <div className="max-h-[55vh] overflow-y-auto">
                {initialPlaygroundData.map((project) => (
                  <MarkedToggleButton
                    key={project.id}
                    id={project.id}
                    markedForRevision={project.starred}
                  >
                    <span className="truncate">{project.name}</span>
                  </MarkedToggleButton>
                ))}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
      <SidebarRail />
    </Sidebar>
  );
}

function ProjectLinks({ projects }: { projects: PlaygroundData[] }) {
  return (
    <SidebarGroupContent>
      <SidebarMenu>
        {projects.map((project) => {
          const Icon = lucideIconMap[project.icon] || Code2;
          return (
            <SidebarMenuItem key={project.id}>
              <SidebarMenuButton
                tooltip={project.name}
                render={
                  <a href={`/playground/${project.id}`}>
                    <Icon />
                    <span>{project.name}</span>
                  </a>
                }
              />
            </SidebarMenuItem>
          );
        })}
      </SidebarMenu>
    </SidebarGroupContent>
  );
}
