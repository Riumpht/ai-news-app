export const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600";

const primaryBase = `rounded-lg bg-blue-600 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-blue-500 ${focusRing}`;

export const primaryButton = `${primaryBase} px-4 py-2`;

// 모바일 헤더처럼 자리가 좁은 곳에서 쓰는 주요 버튼
export const primaryButtonCompact = `${primaryBase} px-3 py-1.5 sm:px-4 sm:py-2`;

export const secondaryButton = `rounded-lg border border-zinc-300 px-3 py-1.5 text-sm font-medium hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-zinc-700 dark:hover:bg-zinc-800 ${focusRing}`;

// 카테고리 탭과 출처 필터처럼 하나를 고르는 토글 버튼
const tabBase = `shrink-0 whitespace-nowrap rounded-lg border px-4 py-1.5 text-sm font-medium transition-colors ${focusRing}`;
export const tabSelected = "border-blue-600 bg-blue-600 text-white";

// 파란 선택 칸이 미끄러지는 탭 줄(useTabIndicator)용. 지나가는 칸이 비쳐 보이도록 배경을 투명하게 두고,
// 글자색은 칸이 도착하는 시간에 맞춰 천천히 바꾼다.
export const slidingTab = `${tabBase} relative duration-300`;
// 칸이 자리를 잡기 전(서버 렌더링 포함)에는 스스로 파랗게 칠하고, 줄에 data-indicator가 붙으면 배경을 칸에 넘긴다.
export const slidingTabSelected = `${tabSelected} in-data-[indicator]:border-transparent in-data-[indicator]:bg-transparent`;
export const slidingTabIdle =
  "border-zinc-200 text-zinc-600 hover:bg-zinc-100 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-800";
export const tabIndicator = "pointer-events-none absolute left-0 top-0 hidden rounded-lg bg-blue-600";

// 출처 필터처럼 덜 중요한 선택지에 쓰는 세그먼트 버튼. 회색 트랙 안에서 고른 칸만 흰색으로 떠 보인다.
// 파란색은 '뉴스 가져오기'와 선택한 카테고리에만 남겨 두기 위해 중립색으로 그린다(ui.md §2).
export const segmentTrack = "relative inline-flex shrink-0 rounded-lg bg-zinc-100 p-1 dark:bg-zinc-800";
export const segment = `relative whitespace-nowrap rounded-md px-3 py-1 text-sm font-medium transition-colors duration-300 ${focusRing}`;
// 칸이 자리를 잡기 전(서버 렌더링 포함)에는 스스로 흰 배경을 칠하고, 트랙에 data-indicator가 붙으면 칸에 넘긴다.
export const segmentSelected =
  "bg-white text-zinc-900 shadow-sm in-data-[indicator]:bg-transparent in-data-[indicator]:shadow-none dark:bg-zinc-700 dark:in-data-[indicator]:bg-transparent dark:text-zinc-50";
export const segmentIdle = "text-zinc-600 hover:text-zinc-900 dark:text-zinc-300 dark:hover:text-zinc-50";
export const segmentIndicator =
  "pointer-events-none absolute left-0 top-0 hidden rounded-md bg-white shadow-sm dark:bg-zinc-700";

// 로딩 중 글자·버튼 자리를 대신하는 회색 막대
export const skeletonBone = "rounded bg-zinc-200 dark:bg-zinc-800";
