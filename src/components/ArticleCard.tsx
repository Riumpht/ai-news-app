import type { ArticleSource } from "@/db/schema";
import { SOURCE_LABELS } from "@/lib/sources";
import ArticleImage from "./ArticleImage";
import DeleteArticleButton from "./DeleteArticleButton";
import NotionSaveButton from "./NotionSaveButton";
import { focusRing } from "./styles";
import { formatAbsolute, formatRelative } from "./useNow";

export type ArticleCardData = {
  id: number;
  categoryId: number;
  source: ArticleSource;
  url: string;
  originalTitle: string;
  summary: string | null;
  // Claude가 아직 처리하지 않았으면 null이고, 원문 제목·스니펫을 대신 보여준다.
  titleKo: string | null;
  summaryKo: string | null;
  categoryName: string;
  publishedAt: Date | null;
  createdAt: Date;
  // null(아직 안 찾음)이나 빈 문자열(없음)이면 대신 출처 이름을 보여준다.
  imageUrl: string | null;
  notionPageUrl: string | null;
};

type Props = {
  article: ArticleCardData;
  // 가장 최근 '뉴스 가져오기'로 들어온 기사인지
  isNew: boolean;
  // useNow()의 현재 시각. null이면 절대 날짜를 보여준다.
  now: number | null;
};

// 제목 링크의 ::after가 카드 전체를 덮어 어디를 눌러도 원문이 열린다.
// 노션 버튼·링크와 오른쪽 위 삭제 버튼은 z-10으로 그 위에 올려 따로 눌리게 한다.
export default function ArticleCard({ article, isNew, now }: Props) {
  return (
    <article
      data-flip={article.id}
      className="group relative flex flex-col rounded-xl border border-zinc-200 bg-white shadow-sm transition-shadow hover:shadow-md dark:border-zinc-800 dark:bg-zinc-900"
    >
      <ArticleImage src={article.imageUrl || null} sourceLabel={SOURCE_LABELS[article.source]} />
      <DeleteArticleButton
        articleId={article.id}
        title={article.titleKo ?? article.originalTitle}
        savedToNotion={article.notionPageUrl !== null}
      />
      <div className="flex flex-1 flex-col gap-3 p-5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-1.5">
            <span
              title={article.categoryName}
              className="min-w-0 truncate rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700 dark:bg-blue-950 dark:text-blue-300"
            >
              {article.categoryName}
            </span>
            {isNew && (
              <span className="shrink-0 rounded-md bg-emerald-50 px-1.5 py-0.5 text-xs font-semibold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                NEW
              </span>
            )}
          </div>
          <span className="shrink-0 text-xs text-zinc-500 dark:text-zinc-400">
            {SOURCE_LABELS[article.source]}
            {article.publishedAt && (
              <>
                {" · "}
                <time dateTime={article.publishedAt.toISOString()} title={formatAbsolute(article.publishedAt)}>
                  {formatRelative(article.publishedAt, now)}
                </time>
              </>
            )}
          </span>
        </div>
        <h2 className="line-clamp-2 break-keep text-lg font-semibold leading-snug text-zinc-900 group-hover:text-blue-700 dark:text-zinc-50 dark:group-hover:text-blue-300">
          <a
            href={article.url}
            target="_blank"
            rel="noopener noreferrer"
            // 키보드 포커스는 카드 전체를 덮는 ::after에 테두리로 보여준다.
            className="after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-blue-600"
          >
            {article.titleKo ?? article.originalTitle}
          </a>
        </h2>
        {/* 원문 스니펫은 길 수 있어 4줄까지만 보여준다. */}
        <p
          className={`break-keep text-sm leading-relaxed text-zinc-600 dark:text-zinc-300 ${article.summaryKo ? "" : "line-clamp-4"}`}
        >
          {article.summaryKo ?? article.summary}
        </p>
        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-zinc-200 pt-3 dark:border-zinc-800">
          {/* 카드 전체가 원문 링크이므로 여기는 안내 글자만 둔다. */}
          <span
            aria-hidden
            className="text-sm font-medium text-zinc-600 group-hover:text-blue-600 dark:text-zinc-300 dark:group-hover:text-blue-400"
          >
            원문 보기 ↗
          </span>
          {/* 좁아서 다음 줄로 내려가도 오른쪽에 붙어 있게 한다. */}
          <div className="relative z-10 ml-auto">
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
      </div>
    </article>
  );
}
