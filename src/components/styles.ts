export const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600";

const primaryBase = `rounded-lg bg-indigo-600 text-sm font-medium text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-indigo-500 ${focusRing}`;

export const primaryButton = `${primaryBase} px-4 py-2`;

// 모바일 헤더처럼 자리가 좁은 곳에서 쓰는 주요 버튼
export const primaryButtonCompact = `${primaryBase} px-3 py-1.5 sm:px-4 sm:py-2`;

export const secondaryButton = `rounded-lg border border-zinc-300 px-3 py-1.5 text-sm font-medium hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-zinc-700 dark:hover:bg-zinc-800 ${focusRing}`;

// 카테고리 탭과 출처 필터처럼 하나를 고르는 토글 버튼
export const tabBase = `shrink-0 whitespace-nowrap rounded-lg border px-4 py-1.5 text-sm font-medium transition-colors ${focusRing}`;
export const tabSelected = "border-indigo-600 bg-indigo-600 text-white";
export const tabIdle =
  "border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800";
