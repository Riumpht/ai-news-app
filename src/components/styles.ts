export const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600";

const primaryBase = `rounded-lg bg-blue-600 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-blue-500 ${focusRing}`;

export const primaryButton = `${primaryBase} px-4 py-2`;

// 모바일 헤더처럼 자리가 좁은 곳에서 쓰는 주요 버튼
export const primaryButtonCompact = `${primaryBase} px-3 py-1.5 sm:px-4 sm:py-2`;

export const secondaryButton = `rounded-lg border border-zinc-300 px-3 py-1.5 text-sm font-medium hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-zinc-700 dark:hover:bg-zinc-800 ${focusRing}`;

// 카테고리 탭과 출처 필터처럼 하나를 고르는 토글 버튼
export const tabBase = `shrink-0 whitespace-nowrap rounded-lg border px-4 py-1.5 text-sm font-medium transition-colors ${focusRing}`;
export const tabSelected = "border-blue-600 bg-blue-600 text-white";

// 파란 선택 칸이 미끄러지는 탭 줄(useTabIndicator)용. 지나가는 칸이 비쳐 보이도록 배경을 투명하게 두고,
// 글자색은 칸이 도착하는 시간에 맞춰 천천히 바꾼다.
export const slidingTab = `${tabBase} relative duration-300`;
// 칸이 자리를 잡기 전(서버 렌더링 포함)에는 스스로 파랗게 칠하고, 줄에 data-indicator가 붙으면 배경을 칸에 넘긴다.
export const slidingTabSelected = `${tabSelected} in-data-[indicator]:border-transparent in-data-[indicator]:bg-transparent`;
export const slidingTabIdle =
  "border-zinc-200 text-zinc-600 hover:bg-zinc-100 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-800";
export const tabIndicator = "pointer-events-none absolute left-0 top-0 hidden rounded-lg bg-blue-600";
