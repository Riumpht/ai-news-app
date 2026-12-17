"use server";

import { auth } from "@clerk/nextjs/server";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { articles, categories, deletedArticles } from "@/db/schema";
import { resetCategories } from "@/lib/categories";
import { collectNews, type CollectResult } from "@/lib/collect";
import { saveToNotion, type SaveResult } from "@/lib/notion";

async function requireUserId() {
  const { userId } = await auth();
  if (!userId) throw new Error("로그인이 필요합니다.");
  return userId;
}

export async function addCategory(name: string): Promise<{ error?: string }> {
  const userId = await requireUserId();
  const trimmed = String(name).normalize("NFC").trim().replace(/\s+/g, " ");
  if (!trimmed) return { error: "이름을 입력해 주세요." };
  if (trimmed.length > 30) return { error: "30자 이내로 입력해 주세요." };

  // 대소문자와 띄어쓰기만 다른 이름도 중복으로 본다. '전체'는 필터 탭 이름이라 쓸 수 없다.
  const key = (value: string) => value.normalize("NFC").replace(/\s/g, "").toLowerCase();
  const existing = await db
    .select({ name: categories.name, sortOrder: categories.sortOrder })
    .from(categories)
    .where(eq(categories.userId, userId));
  if (["전체", ...existing.map((c) => c.name)].some((other) => key(other) === key(trimmed))) {
    return { error: "이미 있는 카테고리입니다." };
  }
  const last = Math.max(0, ...existing.map((c) => c.sortOrder));
  const inserted = await db
    .insert(categories)
    .values({ userId, name: trimmed, sortOrder: last + 1 })
    .onConflictDoNothing()
    .returning({ id: categories.id });
  if (inserted.length === 0) return { error: "이미 있는 카테고리입니다." };

  revalidatePath("/dashboard");
  return {};
}

export async function deleteCategory(categoryId: number): Promise<{ error?: string }> {
  const userId = await requireUserId();
  const mine = await db
    .select({ id: categories.id, isDefault: categories.isDefault })
    .from(categories)
    .where(eq(categories.userId, userId));
  const target = mine.find((c) => c.id === Number(categoryId));
  const fallback = mine.find((c) => c.isDefault);
  if (!target) return { error: "카테고리를 찾을 수 없습니다." };
  if (target.isDefault || !fallback) return { error: "'기타'는 삭제할 수 없습니다." };

  // 기사를 '기타'로 옮기고 삭제하는 일은 한 트랜잭션으로 처리한다.
  await db.batch([
    db
      .update(articles)
      .set({ categoryId: fallback.id })
      .where(and(eq(articles.userId, userId), eq(articles.categoryId, target.id))),
    db.delete(categories).where(and(eq(categories.userId, userId), eq(categories.id, target.id))),
  ]);

  revalidatePath("/dashboard");
  return {};
}

export async function resetCategoryList(): Promise<{ error?: string }> {
  const userId = await requireUserId();
  try {
    await resetCategories(userId);
  } catch (error) {
    console.error(error);
    return { error: "카테고리를 초기화하지 못했습니다." };
  }
  revalidatePath("/dashboard");
  return {};
}

export async function fetchNews(): Promise<CollectResult | { error: string }> {
  const userId = await requireUserId();
  try {
    const result = await collectNews(userId);
    revalidatePath("/dashboard");
    return result;
  } catch (error) {
    console.error(error);
    return { error: "뉴스를 가져오지 못했습니다." };
  }
}

export async function deleteArticle(articleId: number): Promise<{ error?: string }> {
  const userId = await requireUserId();
  try {
    const mine = and(eq(articles.userId, userId), eq(articles.id, Number(articleId)));
    const [target] = await db.select({ url: articles.url }).from(articles).where(mine);
    if (!target) return { error: "뉴스를 찾을 수 없습니다." };

    // URL을 남기고 기사를 지우는 일은 한 트랜잭션으로 처리한다. 남긴 URL은 다시 가져오지 않는다.
    await db.batch([
      db.insert(deletedArticles).values({ userId, url: target.url }).onConflictDoNothing(),
      db.delete(articles).where(mine),
    ]);
  } catch (error) {
    console.error(error);
    return { error: "삭제하지 못했습니다." };
  }
  revalidatePath("/dashboard");
  return {};
}

export async function saveArticle(articleId: number): Promise<SaveResult> {
  const userId = await requireUserId();
  try {
    const result = await saveToNotion(userId, Number(articleId));
    if (result.url) revalidatePath("/dashboard");
    return result;
  } catch (error) {
    console.error(error);
    return { error: "노션 저장에 실패했습니다. 다시 시도해 주세요." };
  }
}
