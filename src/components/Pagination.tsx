import { focusRing } from "./styles";

const base = `inline-flex h-9 min-w-8 items-center justify-center rounded-lg px-2 text-sm sm:min-w-9 font-medium transition-colors ${focusRing}`;
const currentClass = "bg-indigo-600 text-white dark:bg-indigo-500";
const idleClass =
  "border border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-white dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:disabled:hover:bg-zinc-900";

type Props = {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
};

export default function Pagination({ page, totalPages, onChange }: Props) {
  if (totalPages <= 1) return null;

  return (
    <nav aria-label="페이지" className="flex items-center justify-center gap-1 sm:gap-1.5">
      <button
        type="button"
        onClick={() => onChange(page - 1)}
        disabled={page === 1}
        aria-label="이전 페이지"
        className={`${base} ${idleClass}`}
      >
        ‹
      </button>
      {pageItems(page, totalPages).map((item, i) =>
        item === "…" ? (
          <span key={`gap-${i}`} aria-hidden className="px-1 text-sm text-zinc-400 dark:text-zinc-500">
            …
          </span>
        ) : (
          <button
            key={item}
            type="button"
            onClick={() => onChange(item)}
            aria-current={item === page ? "page" : undefined}
            aria-label={`${item}페이지`}
            className={`${base} ${item === page ? currentClass : idleClass}`}
          >
            {item}
          </button>
        ),
      )}
      <button
        type="button"
        onClick={() => onChange(page + 1)}
        disabled={page === totalPages}
        aria-label="다음 페이지"
        className={`${base} ${idleClass}`}
      >
        ›
      </button>
    </nav>
  );
}

// 페이지가 많으면 처음·끝과 현재 페이지 주변만 보여주고 나머지는 '…'로 줄인다.
// 숫자 칸을 7개 이하로 맞춰 이전·다음까지 9칸이 모바일(375px)에서도 한 줄에 들어가게 한다.
function pageItems(page: number, total: number): (number | "…")[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  if (page <= 4) return [1, 2, 3, 4, 5, "…", total];
  if (page >= total - 3) return [1, "…", total - 4, total - 3, total - 2, total - 1, total];
  return [1, "…", page - 1, page, page + 1, "…", total];
}
