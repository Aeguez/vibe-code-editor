import { Suspense } from "react";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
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
      initialPlaygroundData={playgrounds
        .toSorted(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
        )
        .map((item) => ({
          id: item.id,
          name: item.title,
          starred: item.Starmark[0]?.isMarked ?? false,
          icon: technologyIconMap[item.template],
        }))}
    />
  );
}

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full overflow-x-hidden">
        <Suspense>
          <PlaygroundSidebar />
        </Suspense>
        <main className="min-w-0 flex-1">
          <SidebarTrigger className="ml-4 mt-4 md:hidden" />
          {children}
        </main>
      </div>
    </SidebarProvider>
  );
}
