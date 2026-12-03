import type { ArticleSource } from "@/db/schema";
import NotionSaveButton from "./NotionSaveButton";
import { focusRing } from "./styles";

const SOURCE_LABELS: Record<ArticleSource, string> = {
  techcrunch: "TechCrunch",
  theverge: "The Verge",
};

const dateFormat = new Intl.DateTimeFormat("ko-KR", {
  dateStyle: "medium",
  timeZone: "Asia/Seoul",
});

export type ArticleCardData = {
  id: number;
  categoryId: number;
  source: ArticleSource;
  url: string;
  titleKo: string;
  summaryKo: string;
  categoryName: string;
  publishedAt: Date | null;
  notionPageUrl: string | null;
};

export default function ArticleCard({ article }: { article: ArticleCardData }) {
  return (
    <article
      data-flip={article.id}
      className="flex flex-col gap-3 rounded-xl border border-zinc-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-md dark:border-zinc-800 dark:bg-zinc-900">
      <div className="flex items-center justify-between gap-2">
        <span
          title={article.categoryName}
          className="min-w-0 truncate rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300"
        >
          {article.categoryName}
        </span>
        <span className="shrink-0 text-xs text-zinc-500 dark:text-zinc-400">
          {SOURCE_LABELS[article.source]}
          {article.publishedAt && ` · ${dateFormat.format(article.publishedAt)}`}
        </span>
      </div>
      <h2 className="line-clamp-2 break-keep text-lg font-semibold leading-snug text-zinc-900 dark:text-zinc-50">
        {article.titleKo}
      </h2>
      <p className="break-keep text-sm leading-relaxed text-zinc-600 dark:text-zinc-300">
        {article.summaryKo}
      </p>
      <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-zinc-200 pt-3 dark:border-zinc-800">
        <a
          href={article.url}
          target="_blank"
          rel="noopener noreferrer"
          className={`text-sm font-medium text-zinc-600 hover:text-indigo-600 dark:text-zinc-300 ${focusRing}`}
        >
          원문 보기 ↗
        </a>
        {/* 좁아서 다음 줄로 내려가도 오른쪽에 붙어 있게 한다. */}
        <div className="ml-auto">
          {article.notionPageUrl ? (
            <a
              href={article.notionPageUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={`text-sm font-medium text-emerald-700 hover:underline dark:text-emerald-400 ${focusRing}`}
            >
              저장됨 ✓ Notion 열기
            </a>
          ) : (
            <NotionSaveButton articleId={article.id} />
          )}
        </div>
      </div>
    </article>
  );
}
