"use client";

import { useRef, useState, useTransition } from "react";
import { fetchNews } from "@/app/dashboard/actions";
import AppHeader from "./AppHeader";
import ArticleCard, { type ArticleCardData } from "./ArticleCard";
import CategoryBar from "./CategoryBar";
import Pagination from "./Pagination";
import { primaryButton, primaryButtonCompact, secondaryButton } from "./styles";
import { useFlip } from "./useFlip";

type Props = {
  categories: { id: number; name: string; isDefault: boolean }[];
  articles: ArticleCardData[];
};

type Notice = { success?: string; warnings: string[] };

const PAGE_SIZE = 9;

export default function Dashboard({ categories, articles }: Props) {
  const [selected, setSelected] = useState<number | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [pending, startTransition] = useTransition();
  const [page, setPage] = useState(1);
  const filtered = selected === null ? articles : articles.filter((a) => a.categoryId === selected);
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  // 기사가 줄어(카테고리 삭제 등) 현재 페이지가 사라지면 마지막 페이지를 보여준다.
  const currentPage = Math.min(page, totalPages);
  const visible = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  // 카테고리를 바꾸면 첫 페이지부터 보여준다.
  function selectCategory(id: number | null) {
    setSelected(id);
    setPage(1);
  }

  function changePage(next: number) {
    setPage(next);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
  }

  // 탭을 바꾸거나 새 기사가 들어오면, 남는 카드는 새 자리로 미끄러지고 새 카드는 아래에서 떠오른다.
  const gridRef = useRef<HTMLDivElement>(null);
  useFlip(gridRef, {
    enter: () => [
      { transform: "translateY(6px)", opacity: 0 },
      { transform: "none", opacity: 1 },
    ],
    enterDuration: 300,
  });

  function collect() {
    setNotice(null);
    startTransition(async () => {
      try {
        const result = await fetchNews();
        if ("error" in result) {
          setNotice({ warnings: [result.error] });
          return;
        }
        const warnings: string[] = [];
        if (result.failedSources.length) warnings.push(`${result.failedSources.join(", ")} 뉴스를 가져오지 못했습니다.`);
        // 새 기사는 최신순으로 앞에 오므로 첫 페이지로 돌아간다.
        if (result.added) setPage(1);
        setNotice({
          success: result.added ? `새 기사 ${result.added}개를 추가했습니다.` : "새 기사가 없습니다.",
          warnings,
        });
      } catch {
        setNotice({ warnings: ["뉴스를 가져오지 못했습니다."] });
      }
    });
  }

  return (
    <>
      <AppHeader>
        <FetchButton compact pending={pending} onClick={collect} />
      </AppHeader>
      <main className="mx-auto w-full max-w-6xl space-y-6 px-4 py-6 sm:px-6">
        <h1 className="sr-only">뉴스 대시보드</h1>
        {pending ? (
          <p
            role="status"
            className="flex items-center gap-2 rounded-lg border border-indigo-200 bg-indigo-50 px-4 py-3 text-sm text-indigo-800 dark:border-indigo-900 dark:bg-indigo-950 dark:text-indigo-200"
          >
            <span
              aria-hidden
              className="size-4 shrink-0 animate-spin rounded-full border-2 border-current border-t-transparent"
            />
            기사를 번역·요약하는 중입니다. 몇 분 걸릴 수 있습니다.
          </p>
        ) : (
          notice && (
            <div className="space-y-1 text-sm">
              {notice.success && (
                <p role="status" className="text-emerald-700 dark:text-emerald-400">
                  ✓ {notice.success}
                </p>
              )}
              {notice.warnings.map((warning) => (
                <p key={warning} role="alert" className="text-red-700 dark:text-red-400">
                  ⚠ {warning}
                </p>
              ))}
            </div>
          )
        )}
        <CategoryBar categories={categories} selected={selected} onSelect={selectCategory} />
        {visible.length > 0 ? (
          <>
            <div ref={gridRef} className="relative grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {visible.map((article) => (
                <ArticleCard key={article.id} article={article} />
              ))}
            </div>
            <Pagination page={currentPage} totalPages={totalPages} onChange={changePage} />
          </>
        ) : articles.length === 0 ? (
          // 처음 가져오는 동안에는 위의 진행 안내만 보여준다.
          !pending && (
            <EmptyState
              title="아직 수집한 뉴스가 없습니다."
              description="TechCrunch와 The Verge의 AI 뉴스를 가져와 한국어로 요약해 드립니다."
            >
              <FetchButton pending={pending} onClick={collect} />
            </EmptyState>
          )
        ) : (
          <EmptyState title="이 카테고리에는 뉴스가 없습니다.">
            <button type="button" onClick={() => selectCategory(null)} className={secondaryButton}>
              전체 보기
            </button>
          </EmptyState>
        )}
      </main>
    </>
  );
}

function FetchButton({
  pending,
  onClick,
  compact = false,
}: {
  pending: boolean;
  onClick: () => void;
  compact?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={pending}
      // 모바일 헤더에서는 '가져오기'만 보이지만, 화면 낭독기에는 전체 이름을 읽힌다.
      aria-label={compact && !pending ? "뉴스 가져오기" : undefined}
      className={`${compact ? primaryButtonCompact : primaryButton} inline-flex items-center gap-2 whitespace-nowrap`}
    >
      {pending && (
        <span aria-hidden className="size-3 animate-spin rounded-full border-2 border-white border-t-transparent" />
      )}
      {pending ? (
        "가져오는 중…"
      ) : compact ? (
        <>
          <span className="sm:hidden">가져오기</span>
          <span className="hidden sm:inline">뉴스 가져오기</span>
        </>
      ) : (
        "뉴스 가져오기"
      )}
    </button>
  );
}

function EmptyState({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-zinc-300 px-6 py-16 text-center dark:border-zinc-700">
      <svg
        aria-hidden
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
        className="size-10 text-zinc-400 dark:text-zinc-500"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M12 7.5h1.5m-1.5 3h1.5m-7.5 3h7.5m-7.5 3h7.5m3-9h3.375c.621 0 1.125.504 1.125 1.125V18a2.25 2.25 0 0 1-2.25 2.25M16.5 7.5V18a2.25 2.25 0 0 0 2.25 2.25M16.5 7.5V4.875c0-.621-.504-1.125-1.125-1.125H4.125C3.504 3.75 3 4.254 3 4.875V18a2.25 2.25 0 0 0 2.25 2.25h13.5M6 7.5h3v3H6v-3Z"
        />
      </svg>
      <p className="break-keep font-medium text-zinc-900 dark:text-zinc-50">{title}</p>
      {description && (
        <p className="max-w-sm break-keep text-sm text-zinc-500 dark:text-zinc-400">{description}</p>
      )}
      {children && <div className="mt-2">{children}</div>}
    </div>
  );
}
