"use client";

import { useState, useTransition } from "react";
import { fetchNews } from "@/app/dashboard/actions";
import AppHeader from "./AppHeader";
import ArticleCard, { type ArticleCardData } from "./ArticleCard";
import CategoryBar from "./CategoryBar";
import { primaryButton } from "./styles";

type Props = {
  categories: { id: number; name: string; isDefault: boolean }[];
  articles: ArticleCardData[];
};

export default function Dashboard({ categories, articles }: Props) {
  const [selected, setSelected] = useState<number | null>(null);
  const [notice, setNotice] = useState<{ message: string; warning: boolean } | null>(null);
  const [pending, startTransition] = useTransition();
  const visible = selected === null ? articles : articles.filter((a) => a.categoryId === selected);

  function collect() {
    setNotice(null);
    startTransition(async () => {
      try {
        const result = await fetchNews();
        if ("error" in result) {
          setNotice({ message: result.error, warning: true });
          return;
        }
        const parts = [result.added ? `새 기사 ${result.added}개를 추가했습니다.` : "새 기사가 없습니다."];
        if (result.failedSources.length) parts.push(`${result.failedSources.join(", ")} 뉴스를 가져오지 못했습니다.`);
        if (result.failedArticles) parts.push(`기사 ${result.failedArticles}개는 처리하지 못했습니다.`);
        setNotice({ message: parts.join(" "), warning: parts.length > 1 });
      } catch {
        setNotice({ message: "뉴스를 가져오지 못했습니다.", warning: true });
      }
    });
  }

  const fetchButton = (
    <button
      type="button"
      onClick={collect}
      disabled={pending}
      className={`${primaryButton} inline-flex items-center gap-2`}
    >
      {pending && (
        <span aria-hidden className="size-3 animate-spin rounded-full border-2 border-white border-t-transparent" />
      )}
      {pending ? "가져오는 중…" : "뉴스 가져오기"}
    </button>
  );

  return (
    <>
      <AppHeader>{fetchButton}</AppHeader>
      <main className="mx-auto w-full max-w-6xl space-y-6 px-4 py-6 sm:px-6">
        <h1 className="sr-only">뉴스 대시보드</h1>
        {notice && (
          <p
            role={notice.warning ? "alert" : "status"}
            className={`text-sm ${notice.warning ? "text-red-700 dark:text-red-400" : "text-emerald-700 dark:text-emerald-400"}`}
          >
            {notice.message}
          </p>
        )}
        <CategoryBar categories={categories} selected={selected} onSelect={setSelected} />
        {visible.length > 0 ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {visible.map((article) => (
              <ArticleCard key={article.id} article={article} />
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center gap-4 py-20 text-center text-zinc-500 dark:text-zinc-400">
            <p>{articles.length ? "이 카테고리에는 뉴스가 없습니다." : "아직 수집한 뉴스가 없습니다."}</p>
            {articles.length === 0 && fetchButton}
          </div>
        )}
      </main>
    </>
  );
}
