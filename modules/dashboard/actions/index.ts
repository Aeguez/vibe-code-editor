"use server";

import { downloadSnapshot, ImportError } from "../lib/github";
import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { currentUser } from "@/modules/auth/actions";

async function requireUserId() {
  const user = await currentUser();
  if (!user?.id) throw new Error("Sign in to manage playgrounds.");
  return user.id;
}

export async function toggleStarMarked(playgroundId: string, isChecked: boolean) {
  const userId = await requireUserId();

  try {
    const project = await db.orm.Playground.where({ id: playgroundId, userId }).first();
    if (!project) throw new Error("Playground not found.");

    const star = db.orm.StarMark.where({ userId, playgroundId });
    if (isChecked) {
      await star.upsert({
        create: { id: randomUUID(), userId, playgroundId, isMarked: true },
        update: { isMarked: true },
      });
    } else {
      await star.deleteAndCount();
    }

    revalidatePath("/dashboard");
    return { success: true, isMarked: isChecked };
  } catch (error) {
    console.error("Failed to update favorite:", error);
    return { success: false, error: "Failed to update favorite" };
  }
}

export async function getAllPlaygroundForUser() {
  const user = await currentUser();
  if (!user?.id) return [];

  const userId = user.id;
  const [playgrounds, stars] = await Promise.all([
    db.orm.Playground.where({ userId }).all(),
    db.orm.StarMark.where({ userId }).select("playgroundId", "isMarked").all(),
  ]);
  const marks = new Map(stars.map((star) => [star.playgroundId, star.isMarked]));
  const owner = { name: user.name ?? null, image: user.image ?? null };

  return playgrounds.map((playground) => ({
    ...playground,
    user: owner,
    Starmark: marks.has(playground.id)
      ? [{ isMarked: marks.get(playground.id) === true }]
      : [],
  }));
}

export async function createPlayground(data: {
  title: string;
  template: "REACT" | "NEXTJS" | "EXPRESS" | "VUE" | "HONO" | "ANGULAR";
  description?: string;
}) {
  const userId = await requireUserId();
  const playground = await db.orm.Playground.create({
    ...data,
    id: randomUUID(),
    userId,
    description: data.description ?? null,
  });

  revalidatePath("/dashboard");
  return playground;
}

export async function deleteProjectById(id: string) {
  const userId = await requireUserId();
  const project = db.orm.Playground.where({ id, userId });
  if (!(await project.first())) throw new Error("Playground not found.");

  await Promise.all([
    db.orm.StarMark.where({ playgroundId: id }).deleteAndCount(),
    db.orm.TemplateFile.where({ playgroundId: id }).deleteAndCount(),
  ]);
  await project.delete();
  revalidatePath("/dashboard");
}

export async function editProjectById(id: string, data: { title: string; description: string }) {
  const userId = await requireUserId();
  const updated = await db.orm.Playground.where({ id, userId }).update({
    title: data.title,
    description: data.description,
  });
  if (!updated) throw new Error("Playground not found.");
  revalidatePath("/dashboard");
}

export async function duplicateProjectById(id: string) {
  const userId = await requireUserId();
  const original = await db.orm.Playground.where({ id, userId }).first();
  if (!original) throw new Error("Playground not found.");

  await db.orm.Playground.create({
    id: randomUUID(),
    title: `${original.title} (Copy)`,
    description: original.description ?? null,
    template: original.template,
    userId,
  });
  revalidatePath("/dashboard");
}

export async function importPublicRepository(url: string) {
  const userId = await requireUserId();
  const id = randomUUID();
  try {
    const { repository, content, template } = await downloadSnapshot(url);
    await db.orm.Playground.create({
      id, userId, template, title: repository.split("/")[1],
      description: "Imported from github.com/" + repository,
    });
    try {
      await db.orm.TemplateFile.create({ id: randomUUID(), playgroundId: id, content });
    } catch (error) {
      await db.orm.Playground.where({ id, userId }).delete();
      throw error;
    }
  } catch (error) {
    if (error instanceof ImportError) return { error: error.message };
    return { error: "Import failed. Check the public repository URL and try again." };
  }
  revalidatePath("/dashboard");
  return { id };
}
