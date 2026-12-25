"use client";

import { focusRing, secondaryButton } from "./styles";

type Props = {
  // 검색칸에 입력 중인 글자. 검색은 '검색' 버튼이나 Enter로 제출할 때만 한다(onSearch).
  // 단, 입력칸이 비면 바로 검색을 푼다.
  draft: string;
  onDraftChange: (draft: string) => void;
  onSearch: (query: string) => void;
  // 폼 너비는 놓이는 자리(툴바)에서 정한다.
  className?: string;
};

// 툴바 가운데의 키워드 검색: 검색칸과 '검색' 보조 버튼(Enter로도 검색).
export default function SearchBar({ draft, onDraftChange, onSearch, className = "" }: Props) {
  return (
    <form
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        // 한글 조합 중에 Enter를 치면 마지막 글자가 상태에 늦게 들어올 수 있어 입력칸 값을 직접 읽는다.
        const value = new FormData(e.currentTarget).get("q");
        onSearch(typeof value === "string" ? value : draft);
      }}
      className={`flex gap-2 ${className}`}
    >
      <div className="relative min-w-0 flex-1">
        <svg
          aria-hidden
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-zinc-400"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="m21 21-4.35-4.35M10.5 18a7.5 7.5 0 1 1 0-15 7.5 7.5 0 0 1 0 15Z"
          />
        </svg>
        <input
          type="search"
          name="q"
          value={draft}
          // 입력칸을 직접 다 지우면 '×' 버튼도 사라지므로, 그때는 검색 결과도 함께 지운다.
          onChange={(e) => (e.target.value === "" ? onSearch("") : onDraftChange(e.target.value))}
          // Esc는 검색어와 검색 결과를 함께 지운다. 한글 조합을 취소하는 Esc는 그대로 둔다.
          onKeyDown={(e) => e.key === "Escape" && !e.nativeEvent.isComposing && onSearch("")}
          aria-label="뉴스 검색"
          placeholder="제목·요약 키워드 검색"
          className={`w-full rounded-lg border border-zinc-300 bg-white py-2 pl-9 pr-9 text-sm placeholder:text-zinc-400 dark:border-zinc-700 dark:bg-zinc-900 [&::-webkit-search-cancel-button]:hidden ${focusRing}`}
        />
        {draft && (
          <button
            type="button"
            onClick={() => onSearch("")}
            aria-label="검색어 지우기"
            className={`absolute right-2 top-1/2 flex size-6 -translate-y-1/2 items-center justify-center rounded-full text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800 ${focusRing}`}
          >
            ×
          </button>
        )}
      </div>
      <button type="submit" className={`${secondaryButton} shrink-0 bg-white dark:bg-zinc-900`}>
        검색
      </button>
    </form>
  );
}
