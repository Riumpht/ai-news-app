"use client";

import { useRef } from "react";
import type { ArticleSource } from "@/db/schema";
import { SOURCE_LABELS } from "@/lib/sources";
import { segment, segmentIdle, segmentIndicator, segmentSelected, segmentTrack } from "./styles";
import { useTabIndicator } from "./useTabIndicator";

type Props = {
  source: ArticleSource | null;
  onSourceChange: (source: ArticleSource | null) => void;
};

// 좁은 화면에서 툴바 한 줄에 들어가도록 줄인 라벨. 화면 낭독기에는 전체 이름을 읽힌다.
const SHORT_LABELS: Partial<Record<ArticleSource, string>> = { techcrunch: "TC" };

// 툴바 오른쪽의 출처 세그먼트 버튼('전체 / TechCrunch / The Verge').
export default function SourceFilter({ source, onSourceChange }: Props) {
  const options: { value: ArticleSource | null; label: string; short?: string }[] = [
    { value: null, label: "전체" },
    // 스키마 값을 불러오면 drizzle이 브라우저 번들에 들어가므로 라벨 표에서 목록을 만든다.
    ...(Object.keys(SOURCE_LABELS) as ArticleSource[]).map((value) => ({
      value,
      label: SOURCE_LABELS[value],
      short: SHORT_LABELS[value],
    })),
  ];
  const rowRef = useRef<HTMLDivElement>(null);
  const indicatorRef = useRef<HTMLSpanElement>(null);
  // 흰 칸이 고른 출처로 미끄러진다(카테고리 탭과 같은 움직임).
  useTabIndicator(rowRef, indicatorRef, source ?? "all");

  return (
    <div ref={rowRef} role="group" aria-label="출처" className={segmentTrack}>
      <span ref={indicatorRef} aria-hidden className={segmentIndicator} />
      {options.map((option) => (
        <button
          key={option.label}
          type="button"
          data-tab={option.value ?? "all"}
          aria-pressed={source === option.value}
          aria-label={option.short ? option.label : undefined}
          onClick={() => onSourceChange(option.value)}
          className={`${segment} ${source === option.value ? segmentSelected : segmentIdle}`}
        >
          {option.short ? (
            <>
              <span className="sm:hidden">{option.short}</span>
              <span className="hidden sm:inline">{option.label}</span>
            </>
          ) : (
            option.label
          )}
        </button>
      ))}
    </div>
  );
}
