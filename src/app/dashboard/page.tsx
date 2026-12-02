import { auth } from "@clerk/nextjs/server";
import { and, desc, eq, sql } from "drizzle-orm";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import Dashboard from "@/components/Dashboard";
import { db } from "@/db";
import { articles, categories } from "@/db/schema";
import { ensureCategories } from "@/lib/categories";

export const metadata: Metadata = {
  title: "대시보드 | AI 뉴스 수집기",
};

// 뉴스 가져오기는 기사마다 Claude를 호출하므로 오래 걸릴 수 있다.
export const maxDuration = 300;

export default function DashboardPage() {
  return (
    <Suspense fallback={<ArticleSkeleton />}>
      <DashboardData />
    </Suspense>
  );
}

async function DashboardData() {
  const { userId } = await auth();
  if (!userId) redirect("/");

  const userCategories = await ensureCategories(userId);
  const rows = await db
    .select({
      id: articles.id,
      source: articles.source,
      url: articles.url,
      titleKo: articles.titleKo,
      summaryKo: articles.summaryKo,
      publishedAt: articles.publishedAt,
      notionPageUrl: articles.notionPageUrl,
      categoryId: articles.categoryId,
      categoryName: categories.name,
    })
    .from(articles)
    .innerJoin(
      categories,
      and(eq(articles.categoryId, categories.id), eq(categories.userId, userId)),
    )
    .where(eq(articles.userId, userId))
    // 발행일이 없는 기사는 뒤로 보낸다.
    .orderBy(sql`${articles.publishedAt} desc nulls last`, desc(articles.createdAt));

  return <Dashboard categories={userCategories} articles={rows} />;
}

function ArticleSkeleton() {
  return (
    <div
      className="mx-auto grid w-full max-w-6xl gap-5 px-4 py-6 sm:grid-cols-2 sm:px-6 lg:grid-cols-3"
      role="status" aria-label="뉴스를 불러오는 중">
      {Array.from({ length: 6 }, (_, i) => (
        <div
          key={i}
          className="h-64 animate-pulse rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900"
        />
      ))}
    </div>
  );
}
