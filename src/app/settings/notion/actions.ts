"use server";

import { auth } from "@clerk/nextjs/server";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { notionConnections } from "@/db/schema";

async function requireUserId() {
  const { userId } = await auth();
  if (!userId) throw new Error("로그인이 필요합니다.");
  return userId;
}

export async function setParentPage(formData: FormData) {
  const userId = await requireUserId();
  // 페이지 URL 또는 ID에서 32자리 ID를 꺼낸다.
  const input = String(formData.get("parentPage") ?? "").trim().split(/[?#]/)[0];
  const id = input.replaceAll("-", "").match(/[0-9a-f]{32}(?=\/?$)/i)?.[0];
  if (!id) redirect("/settings/notion?error=page");

  await db.update(notionConnections).set({ parentPageId: id }).where(eq(notionConnections.userId, userId));
  revalidatePath("/settings/notion");
  redirect("/settings/notion");
}

export async function disconnectNotion() {
  const userId = await requireUserId();
  await db.delete(notionConnections).where(eq(notionConnections.userId, userId));
  revalidatePath("/settings/notion");
}
