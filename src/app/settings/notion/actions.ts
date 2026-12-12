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

export async function setDatabase(formData: FormData) {
  const userId = await requireUserId();
  // 데이터베이스 URL 또는 ID에서 32자리 ID를 꺼낸다(URL의 ?v= 보기 ID는 버린다).
  const input = String(formData.get("database") ?? "").trim().split(/[?#]/)[0];
  const id = input.replaceAll("-", "").match(/[0-9a-f]{32}(?=\/?$)/i)?.[0];
  if (!id) redirect("/settings/notion?error=database");

  await db.update(notionConnections).set({ databaseId: id }).where(eq(notionConnections.userId, userId));
  revalidatePath("/settings/notion");
  redirect("/settings/notion?saved=database");
}

export async function disconnectNotion() {
  const userId = await requireUserId();
  await db.delete(notionConnections).where(eq(notionConnections.userId, userId));
  revalidatePath("/settings/notion");
}
