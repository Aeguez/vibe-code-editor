import { stat } from "node:fs/promises";
import { join } from "node:path";
import { db } from "@/lib/db";
import { templatePaths } from "@/lib/template";
import { currentUser } from "@/modules/auth/actions";
import { scanTemplateDirectory } from "@/modules/playground/lib/path-to-json";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!id) {
    return Response.json({ error: "Missing playground ID" }, { status: 400 });
  }

  try {
    const user = await currentUser();
    if (!user?.id) {
      return Response.json({ error: "Sign in to load a playground" }, { status: 401 });
    }

    const playground = await db.orm.Playground.where({ id, userId: user.id })
      .select("template")
      .first();
    if (!playground) {
      return Response.json({ error: "Playground not found" }, { status: 404 });
    }

    const templatePath = Object.hasOwn(templatePaths, playground.template)
      ? templatePaths[playground.template as keyof typeof templatePaths]
      : undefined;
    if (!templatePath) {
      return Response.json({ error: "Invalid template" }, { status: 404 });
    }

    const directory = join(process.cwd(), templatePath);
    const starter = await stat(directory).catch((error: NodeJS.ErrnoException) => {
      if (error.code === "ENOENT") return null;
      throw error;
    });
    if (!starter?.isDirectory()) {
      return Response.json(
        { error: `The ${playground.template} starter files are unavailable.` },
        { status: 404 },
      );
    }

    const templateJson = await scanTemplateDirectory(directory);
    return Response.json({ success: true, templateJson });
  } catch (error) {
    console.error("Error loading playground template:", error);
    return Response.json({ error: "Failed to load template" }, { status: 500 });
  }
}
