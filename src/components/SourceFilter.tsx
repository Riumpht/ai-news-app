"use client";

import { useRef } from "react";
import type { ArticleSource } from "@/db/schema";
import { SOURCE_LABELS } from "@/lib/sources";
import { slidingTab, slidingTabIdle, slidingTabSelected, tabIndicator } from "./styles";
import { useTabIndicator } from "./useTabIndicator";

type Props = {
  source: ArticleSource | null;
  onSourceChange: (source: ArticleSource | null) => void;
};

// 카테고리 바 아래 출처 토글('전체 / TechCrunch / The Verge').
export default function SourceFilter({ source, onSourceChange }: Props) {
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
  );
}
