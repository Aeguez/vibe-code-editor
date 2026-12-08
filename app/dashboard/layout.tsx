import { Suspense } from "react";
import { SidebarProvider } from "@/components/ui/sidebar";
import { getAllPlaygroundForUser } from "@/modules/dashboard/actions";
import { DashboardSidebar } from "@/modules/dashboard/components/dashboard-sidebar";

const technologyIconMap = {
  REACT: "Zap",
  NEXTJS: "Lightbulb",
  EXPRESS: "Database",
  VUE: "Compass",
  HONO: "FlameIcon",
  ANGULAR: "Terminal",
};

async function PlaygroundSidebar() {
  const playgrounds = await getAllPlaygroundForUser();
  return (
    <DashboardSidebar
      initialPlaygroundData={playgrounds.map((item) => ({
        id: item.id,
        name: item.title,
        starred: item.Starmark[0]?.isMarked ?? false,
        icon: technologyIconMap[item.template],
      }))}
    />
  );
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full overflow-x-hidden">
        <Suspense>
          <PlaygroundSidebar />
        </Suspense>
        <main className="flex-1">{children}</main>
      </div>
    </SidebarProvider>
  );
}
