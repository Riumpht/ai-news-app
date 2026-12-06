"use client";

import { useRef } from "react";
import type { ArticleSource } from "@/db/schema";
import { SOURCE_LABELS } from "./ArticleCard";
import { focusRing, slidingTab, slidingTabIdle, slidingTabSelected, tabIndicator } from "./styles";
import { useTabIndicator } from "./useTabIndicator";

type Props = {
  query: string;
  onQueryChange: (query: string) => void;
  source: ArticleSource | null;
  onSourceChange: (source: ArticleSource | null) => void;
};

// 카테고리 바 아래 한 줄: 왼쪽 키워드 검색, 오른쪽 출처 필터. 모바일에서는 두 줄로 쌓인다.
export default function FilterBar({ query, onQueryChange, source, onSourceChange }: Props) {
  const options: { value: ArticleSource | null; label: string }[] = [
    { value: null, label: "전체" },
    // 스키마 값을 불러오면 drizzle이 브라우저 번들에 들어가므로 라벨 표에서 목록을 만든다.
    ...(Object.keys(SOURCE_LABELS) as ArticleSource[]).map((value) => ({ value, label: SOURCE_LABELS[value] })),
  ];
  const rowRef = useRef<HTMLDivElement>(null);
  const indicatorRef = useRef<HTMLSpanElement>(null);
  // 카테고리 탭처럼 파란 칸이 고른 출처로 미끄러진다.
  useTabIndicator(rowRef, indicatorRef, source ?? "all");

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="relative w-full sm:max-w-sm">
        <svg
          aria-hidden
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-zinc-400"
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-4.35-4.35M10.5 18a7.5 7.5 0 1 1 0-15 7.5 7.5 0 0 1 0 15Z" />
        </svg>
        <input
          type="search"
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          onKeyDown={(e) => e.key === "Escape" && onQueryChange("")}
          aria-label="뉴스 검색"
          placeholder="제목·요약 검색"
          className={`w-full rounded-lg border border-zinc-300 bg-white py-2 pl-9 pr-9 text-sm placeholder:text-zinc-400 dark:border-zinc-700 dark:bg-zinc-900 [&::-webkit-search-cancel-button]:hidden ${focusRing}`}
        />
        {query && (
          <button
            type="button"
            onClick={() => onQueryChange("")}
            aria-label="검색어 지우기"
            className={`absolute right-2 top-1/2 flex size-6 -translate-y-1/2 items-center justify-center rounded-full text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800 ${focusRing}`}
          >
            ×
          </button>
        )}
      </div>
      <div ref={rowRef} role="group" aria-label="출처" className="relative flex gap-2">
        <span ref={indicatorRef} aria-hidden className={tabIndicator} />
        {options.map((option) => (
          <button
            key={option.label}
            type="button"
            data-tab={option.value ?? "all"}
            aria-pressed={source === option.value}
            onClick={() => onSourceChange(option.value)}
            className={`${slidingTab} ${source === option.value ? slidingTabSelected : slidingTabIdle}`}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}
