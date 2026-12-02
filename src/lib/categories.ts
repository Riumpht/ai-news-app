import "server-only";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { categories } from "@/db/schema";

export const FALLBACK_CATEGORY = "기타";
const DEFAULT_NAMES = ["LLM·모델", "투자·비즈니스", "정책·규제", "연구", "제품·서비스", FALLBACK_CATEGORY];

const listCategories = (userId: string) =>
  db
    .select({ id: categories.id, name: categories.name, isDefault: categories.isDefault })
    .from(categories)
    .where(eq(categories.userId, userId))
    // '기타'(isDefault)는 항상 맨 뒤에 둔다.
    .orderBy(asc(categories.isDefault), asc(categories.sortOrder), asc(categories.id));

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
