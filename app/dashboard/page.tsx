import { Suspense } from "react";
import {
  deleteProjectById,
  duplicateProjectById,
  editProjectById,
  getAllPlaygroundForUser,
} from "@/modules/dashboard/actions";
import AddNewButton from "@/modules/dashboard/components/add-new";
import AddRepo from "@/modules/dashboard/components/add-repo";
import EmptyState from "@/modules/dashboard/components/empty-state";
import ProjectTable from "@/modules/dashboard/components/project-table";

async function Playgrounds() {
  const playgrounds = await getAllPlaygroundForUser();
  if (playgrounds.length === 0) return <EmptyState />;

  return (
    <ProjectTable
      projects={playgrounds}
      onDeleteProject={deleteProjectById}
      onUpdateProject={editProjectById}
      onDuplicateProject={duplicateProjectById}
    />
  );
}

export default function DashboardPage() {
  return (
    <div className="mx-auto flex min-h-screen max-w-7xl flex-col items-center justify-start px-4 py-10">
      <div className="grid w-full grid-cols-1 gap-6 md:grid-cols-2">
        <AddNewButton />
        <AddRepo />
      </div>

      <div className="mt-10 flex w-full flex-col items-center justify-center">
        <Suspense fallback={<p>Loading playgrounds…</p>}>
          <Playgrounds />
        </Suspense>
      </div>
    </div>
  );
}
