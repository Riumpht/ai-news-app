import "server-only";
import { and, asc, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { articles, categories } from "@/db/schema";

export const FALLBACK_CATEGORY = "기타";
const DEFAULT_NAMES = ["LLM·모델", "투자·비즈니스", "정책·규제", "연구", "제품·서비스", FALLBACK_CATEGORY];

const listCategories = (userId: string) =>
  db
    .select({ id: categories.id, name: categories.name, isDefault: categories.isDefault })
    .from(categories)
    .where(eq(categories.userId, userId))
    // '기타'(isDefault)는 항상 맨 뒤에 둔다.
    .orderBy(asc(categories.isDefault), asc(categories.sortOrder), asc(categories.id));

// 카테고리를 기본 목록으로 되돌린다. 사용자가 추가한 카테고리는 지우고 그 기사는 '기타'로 옮기며,
// 지웠던 기본 카테고리는 다시 만든다. 기사 재분류는 하지 않는다(이후 분류부터 반영).
export async function resetCategories(userId: string) {
  const existing = await ensureCategories(userId);
  const fallback = existing.find((c) => c.isDefault);
  if (!fallback) throw new Error("'기타' 카테고리가 없습니다.");
  const customIds = existing.filter((c) => !DEFAULT_NAMES.includes(c.name)).map((c) => c.id);

  await db.batch([
    db
      .update(articles)
      .set({ categoryId: fallback.id })
      .where(and(eq(articles.userId, userId), inArray(articles.categoryId, customIds.length ? customIds : [-1]))),
    db
      .delete(categories)
      .where(and(eq(categories.userId, userId), inArray(categories.id, customIds.length ? customIds : [-1]))),
    db
      .insert(categories)
      .values(
        DEFAULT_NAMES.map((name, i) => ({ userId, name, isDefault: name === FALLBACK_CATEGORY, sortOrder: i + 1 })),
      )
      // 남아 있던 기본 카테고리는 원래 순서로 되돌린다.
      .onConflictDoUpdate({
        target: [categories.userId, categories.name],
        set: { sortOrder: sql`excluded."sortOrder"` },
      }),
  ]);
}

// 처음 접속한 사용자에게 기본 카테고리를 만든다.
export async function ensureCategories(userId: string) {
  const existing = await listCategories(userId);
  if (existing.length > 0) return existing;

  await db
    .insert(categories)
    .values(
      DEFAULT_NAMES.map((name, i) => ({
        userId,
        name,
        isDefault: name === FALLBACK_CATEGORY,
        sortOrder: i + 1,
      })),
    )
    .onConflictDoNothing();

  return listCategories(userId);
}
