"use server";

import { randomUUID } from "node:crypto";
import { db } from "@/lib/db";
import { currentUser } from "@/modules/auth/actions";
import type { TemplateFolder } from "../lib/path-to-json";

async function findOwnedPlayground(id: string) {
  const user = await currentUser();
  if (!user?.id) return null;
  return db.orm.Playground.where({ id, userId: user.id }).select("id", "title", "template").first();
}

export async function getPlaygroundById(id: string) {
  const playground = await findOwnedPlayground(id);
  if (!playground) return null;

  const templateFiles = await db.orm.TemplateFile.where({ playgroundId: id }).select("content").all();
  return { ...playground, templateFiles };
}

export async function SaveUpdatedCode(playgroundId: string, data: TemplateFolder) {
  if (!(await findOwnedPlayground(playgroundId))) throw new Error("Playground not found.");

  const content = JSON.stringify(data);
  return db.orm.TemplateFile.where({ playgroundId }).upsert({
    create: { id: randomUUID(), playgroundId, content },
    update: { content },
  });
}
