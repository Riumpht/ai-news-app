import { auth } from "@clerk/nextjs/server";
import { and, desc, eq, sql } from "drizzle-orm";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import AppHeader from "@/components/AppHeader";
import Dashboard from "@/components/Dashboard";
import { db } from "@/db";
import { articles, categories } from "@/db/schema";
import { ensureCategories } from "@/lib/categories";

export const metadata: Metadata = {
  title: "대시보드 | AI 뉴스 수집기",
};

// 뉴스 가져오기는 RSS 응답을 기다리므로 시간이 걸릴 수 있다.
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
  // 배지에 보여줄 총 개수는 DB에서 이 사용자의 기사만 센다.
  const [totalCount, rows] = await Promise.all([
    db.$count(articles, eq(articles.userId, userId)),
    db
      .select({
        id: articles.id,
        source: articles.source,
        url: articles.url,
        originalTitle: articles.originalTitle,
        summary: articles.summary,
        titleKo: articles.titleKo,
        summaryKo: articles.summaryKo,
        publishedAt: articles.publishedAt,
        createdAt: articles.createdAt,
        imageUrl: articles.imageUrl,
        notionPageUrl: articles.notionPageUrl,
        categoryId: articles.categoryId,
        categoryName: categories.name,
      })
      .from(articles)
      .innerJoin(categories, and(eq(articles.categoryId, categories.id), eq(categories.userId, userId)))
      .where(eq(articles.userId, userId))
      // 발행일이 없는 기사는 뒤로 보낸다.
      .orderBy(sql`${articles.publishedAt} desc nulls last`, desc(articles.createdAt)),
  ]);

  return <Dashboard categories={userCategories} articles={rows} totalCount={totalCount} />;
}

const bone = "rounded bg-zinc-200 dark:bg-zinc-800";

// 실제 화면(헤더, 카테고리 바, 카드)과 같은 틀을 그려 데이터가 와도 화면이 밀리지 않게 한다.
function ArticleSkeleton() {
  return (
    <>
      <AppHeader>
        <span aria-hidden className={`h-8 w-20 animate-pulse rounded-lg sm:h-9 sm:w-28 ${bone}`} />
      </AppHeader>
      <main className="mx-auto w-full max-w-6xl space-y-6 px-4 py-6 sm:px-6">
        <p role="status" className="sr-only">
          뉴스를 불러오는 중…
        </p>
        <div className="space-y-3">
          {/* 툴바: 개수 · 검색칸 · 출처 세그먼트 */}
          <div aria-hidden className="flex animate-pulse flex-wrap items-center gap-3">
            <span className={`h-4 w-24 ${bone}`} />
            <span
              className={`order-last h-[38px] w-full rounded-lg sm:order-none sm:w-auto sm:max-w-md sm:flex-1 ${bone}`}
            />
            <span className={`ml-auto h-9 w-28 rounded-lg sm:w-60 ${bone}`} />
          </div>
          <div aria-hidden className="flex gap-2 overflow-hidden py-1">
            {[14, 20, 24, 20, 14, 16].map((width, i) => (
              <span
                key={i}
                style={{ width: `${width * 4}px` }}
                className={`h-8 shrink-0 animate-pulse rounded-lg ${bone}`}
              />
            ))}
          </div>
        </div>
        <div aria-hidden className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 9 }, (_, i) => (
            <div
              key={i}
              className="flex animate-pulse flex-col rounded-xl border border-zinc-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-900"
            >
              <span className="aspect-video w-full rounded-t-xl bg-zinc-200 dark:bg-zinc-800" />
              <div className="flex flex-col gap-3 p-5">
                <div className="flex items-center justify-between">
                  <span className={`h-5 w-16 rounded-full ${bone}`} />
                  <span className={`h-3 w-28 ${bone}`} />
                </div>
                <span className={`h-5 w-11/12 ${bone}`} />
                <span className={`h-5 w-2/3 ${bone}`} />
                <div className="space-y-2 pt-1">
                  <span className={`block h-3.5 w-full ${bone}`} />
                  <span className={`block h-3.5 w-full ${bone}`} />
                  <span className={`block h-3.5 w-full ${bone}`} />
                  <span className={`block h-3.5 w-4/5 ${bone}`} />
                </div>
                <div className="mt-2 flex items-center justify-between border-t border-zinc-200 pt-3 dark:border-zinc-800">
                  <span className={`h-4 w-20 ${bone}`} />
                  <span className={`h-8 w-24 rounded-lg ${bone}`} />
                </div>
              </div>
            </div>
          ))}
        </div>
      </main>
    </>
  );
}
