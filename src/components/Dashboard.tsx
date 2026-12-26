"use client";

import { useRef, useState, useTransition } from "react";
import { flushSync } from "react-dom";
import { fetchNews } from "@/app/dashboard/actions";
import type { ArticleSource } from "@/db/schema";
import AppHeader from "./AppHeader";
import ArticleCard, { type ArticleCardData } from "./ArticleCard";
import ArticleSkeletonGrid from "./ArticleSkeletonGrid";
import CategoryBar from "./CategoryBar";
import NewsCount from "./NewsCount";
import Pagination from "./Pagination";
import SearchBar from "./SearchBar";
import SourceFilter from "./SourceFilter";
import { primaryButton, primaryButtonCompact, secondaryButton } from "./styles";
import { MOTION_EASING, useFlip } from "./useFlip";
import { useNow } from "./useNow";

type Props = {
  categories: { id: number; name: string; isDefault: boolean }[];
  articles: ArticleCardData[];
  // DB에서 센 이 사용자의 뉴스 총 개수
  totalCount: number;
};

type Notice = { success?: string; warnings: string[] };

const PAGE_SIZE = 9;
const NEW_WINDOW_MS = 24 * 60 * 60 * 1000;
const FADE_OUT_MS = 150;
const FADE_IN_MS = 250;

// 카드 영역이 보여주는 조건. query는 '검색' 버튼이나 Enter로 제출한 검색어(앞뒤 공백 제외)다.
type View = { selected: number | null; source: ArticleSource | null; query: string; page: number };
const INITIAL_VIEW: View = { selected: null, source: null, query: "", page: 1 };

const prefersReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function matches(article: ArticleCardData, query: string) {
  return [article.titleKo, article.originalTitle, article.summaryKo, article.summary].some((text) =>
    text?.toLowerCase().includes(query),
  );
}

export default function Dashboard({ categories, articles, totalCount }: Props) {
  // 탭·버튼(controls)은 누르는 즉시 바뀌고, 카드 영역(view)은 잠깐 흐려진 뒤 새 조건으로 바뀐다.
  const [controls, setControls] = useState<View>(INITIAL_VIEW);
  const [view, setView] = useState<View>(INITIAL_VIEW);
  const latestRef = useRef<View>(INITIAL_VIEW);
  const fadeRef = useRef<Animation | null>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [pending, startTransition] = useTransition();
  // 검색칸에 입력 중인 글자. 제출하기 전에는 카드를 걸러내지 않는다.
  const [draft, setDraft] = useState("");
  const keyword = view.query.toLowerCase();
  const filtering = view.source !== null || keyword !== "";
  const filtered = articles.filter(
    (a) =>
      (view.selected === null || a.categoryId === view.selected) &&
      (view.source === null || a.source === view.source) &&
      (keyword === "" || matches(a, keyword)),
  );
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  // 기사가 줄어(카테고리 삭제 등) 현재 페이지가 사라지면 마지막 페이지를 보여준다.
  const currentPage = Math.min(view.page, totalPages);
  const visible = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  // 한 번의 '뉴스 가져오기'는 한 INSERT라 createdAt이 같다. 가장 최근 묶음(24시간 안)에 NEW를 붙인다.
  const now = useNow();
  const latestBatch = Math.max(0, ...articles.map((a) => a.createdAt.getTime()));
  const showNew = now === null || now - latestBatch < NEW_WINDOW_MS;

  // 조건을 바꾼다. 카드 영역을 흐리게 한 뒤(150ms) 새 카드로 바꾸고 다시 밝힌다(250ms).
  // 흐려지는 중에 또 누르면 끝날 때 마지막 조건 하나만 반영한다.
  function show(patch: Partial<View>, animate = true) {
    const next = { ...latestRef.current, ...patch };
    latestRef.current = next;
    setControls(next);

    const content = contentRef.current;
    if (!animate || !content || prefersReducedMotion()) {
      fadeRef.current?.cancel();
      fadeRef.current = null;
      setView(next);
      return;
    }
    if (fadeRef.current) return;

    const fadeOut = content.animate([{ opacity: 1 }, { opacity: 0, transform: "translateY(4px)" }], {
      duration: FADE_OUT_MS,
      easing: MOTION_EASING,
      fill: "forwards",
    });
    fadeRef.current = fadeOut;
    fadeOut.onfinish = () => {
      if (fadeRef.current !== fadeOut) return;
      fadeRef.current = null;
      // 새 카드를 같은 프레임 안에 그려야 흐린 상태를 풀 때 옛 카드가 번쩍이지 않는다.
      flushSync(() => setView(latestRef.current));
      fadeOut.cancel();
      content.animate([{ opacity: 0 }, { opacity: 1 }], { duration: FADE_IN_MS, easing: MOTION_EASING });
    };
  }

  // 필터를 바꾸면 첫 페이지부터 보여준다.
  function selectCategory(id: number | null) {
    show({ selected: id, page: 1 });
  }

  function selectSource(next: ArticleSource | null) {
    show({ source: next, page: 1 });
  }

  // 제출한 검색어로 걸러낸다. 지우기(×, Esc)는 빈 검색어를 제출한 것과 같다.
  function search(next: string) {
    const query = next.trim();
    setDraft(query);
    // 같은 검색어를 다시 제출하면 카드 영역을 흐리지 않는다.
    if (query === latestRef.current.query) return;
    show({ query, page: 1 });
  }

  function resetFilters() {
    setDraft("");
    show({ selected: null, source: null, query: "", page: 1 });
  }

  function changePage(next: number) {
    show({ page: next });
    window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? "auto" : "smooth" });
  }

  // 탭을 바꾸거나 새 기사가 들어오면, 남는 카드는 새 자리로 미끄러지고 새 카드는 아래에서 떠오른다.
  // 처음 번역된 카드가 나타날 때(빈 화면 → 카드)도 같은 방식으로 등장한다.
  const gridRef = useRef<HTMLDivElement>(null);
  useFlip(gridRef, {
    enter: () => [
      { transform: "translateY(12px)", opacity: 0 },
      { transform: "none", opacity: 1 },
    ],
    enterDuration: 400,
    // 1행 → 2행 → 3행 순서로, 같은 줄의 카드는 함께 떠오른다.
    enterStagger: 120,
    staggerBy: "row",
    animateOnMount: true,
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
        if (result.failedSources.length)
          warnings.push(`${result.failedSources.join(", ")} 뉴스를 가져오지 못했습니다.`);
        if (result.pending)
          warnings.push(
            `기사 ${result.pending}개는 번역하지 못해 원문으로 보여 줍니다. 다음에 가져올 때 다시 시도합니다.`,
          );
        // 새 기사는 최신순으로 앞에 오므로 첫 페이지로 돌아간다.
        if (result.added) show({ page: 1 }, false);
        const success = result.added ? `새 기사 ${result.added}개를 추가했습니다.` : "새 기사가 없습니다.";
        // 지난번에 번역하지 못한 기사를 이번에 처리했으면 함께 알린다.
        const retried = result.processed - result.added;
        setNotice({
          success: retried > 0 ? `${success} 이전 기사 ${retried}개도 번역했습니다.` : success,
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
            className="flex items-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-800 dark:border-blue-900 dark:bg-blue-950 dark:text-blue-200"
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
        <div className="space-y-3">
          {/* 툴바(개수 · 검색 · 출처) → 카테고리 탭. 기사가 하나도 없으면 빈 화면 안내가 대신하므로 툴바를 숨긴다.
              모바일에서는 검색칸이 다음 줄 전체를 쓴다. */}
          {articles.length > 0 && (
            <div className="flex flex-wrap items-center gap-3">
              <NewsCount total={totalCount} query={view.query} matched={filtered.length} />
              <SearchBar
                draft={draft}
                onDraftChange={setDraft}
                onSearch={search}
                className="order-last w-full sm:order-none sm:w-auto sm:max-w-md sm:flex-1"
              />
              <div className="ml-auto">
                <SourceFilter source={controls.source} onSourceChange={selectSource} />
              </div>
            </div>
          )}
          <CategoryBar categories={categories} selected={controls.selected} onSelect={selectCategory} />
        </div>
        {/* 조건을 바꿀 때 이 영역 전체가 흐려졌다 밝아진다(show). */}
        <div ref={contentRef} className="space-y-6">
          {visible.length > 0 ? (
            <>
              <div ref={gridRef} className="relative grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {visible.map((article) => (
                  <ArticleCard
                    key={article.id}
                    article={article}
                    now={now}
                    isNew={showNew && article.createdAt.getTime() === latestBatch}
                  />
                ))}
              </div>
              <Pagination page={currentPage} totalPages={totalPages} onChange={changePage} />
            </>
          ) : articles.length === 0 ? (
            // 처음 가져오는 동안에는 카드가 들어올 자리에 스켈레톤을 보여준다(진행 문구는 위의 안내가 알린다).
            pending ? (
              <ArticleSkeletonGrid />
            ) : (
              <EmptyState
                title="아직 수집한 뉴스가 없습니다."
                description="TechCrunch와 The Verge의 AI 뉴스를 가져와 한국어로 요약해 드립니다."
              >
                <FetchButton pending={pending} onClick={collect} />
              </EmptyState>
            )
          ) : filtering ? (
            <EmptyState title="조건에 맞는 뉴스가 없습니다." description="검색어나 출처를 바꿔 보세요.">
              <button type="button" onClick={resetFilters} className={secondaryButton}>
                필터 초기화
              </button>
            </EmptyState>
          ) : (
            <EmptyState title="이 카테고리에는 뉴스가 없습니다.">
              <button type="button" onClick={() => selectCategory(null)} className={secondaryButton}>
                전체 보기
              </button>
            </EmptyState>
          )}
        </div>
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
      {description && <p className="max-w-sm break-keep text-sm text-zinc-500 dark:text-zinc-400">{description}</p>}
      {children && <div className="mt-2">{children}</div>}
    </div>
  );
}
