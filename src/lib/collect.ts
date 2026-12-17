import "server-only";
import { and, desc, eq, inArray, isNull } from "drizzle-orm";
import Parser from "rss-parser";
import { db } from "@/db";
import { articles, deletedArticles, type ArticleSource } from "@/db/schema";
import { ensureCategories, FALLBACK_CATEGORY } from "./categories";
import { enrichPending } from "./enrich";

const FEEDS: { source: ArticleSource; label: string; url: string }[] = [
  { source: "techcrunch", label: "TechCrunch", url: "https://techcrunch.com/category/artificial-intelligence/feed/" },
  { source: "theverge", label: "The Verge", url: "https://www.theverge.com/rss/ai-artificial-intelligence/index.xml" },
];
const WINDOW_MS = 24 * 60 * 60 * 1000; // 지난 24시간 안에 발행된 기사만 가져온다.
const MAX_PER_FEED = 50; // 출처별 안전 상한
const USER_AGENT = "ai-news-collector/0.1 (RSS reader)";
const IMAGE_BACKFILL_LIMIT = 30; // 한 번 가져올 때 이미지를 다시 찾아볼 기존 기사 수

export type CollectResult = {
  added: number;
  failedSources: string[];
  processed: number; // 이번에 번역·요약·분류한 기사 수
  pending: number; // 처리하지 못해 다음에 다시 시도할 기사 수
};

async function readFeed(feed: (typeof FEEDS)[number], since: number) {
  const parsed = await new Parser({
    timeout: 15000,
    // TechCrunch는 User-Agent가 없는 요청을 403으로 거절한다.
    headers: { "User-Agent": USER_AGENT },
  }).parseURL(feed.url);
  return parsed.items
    .flatMap((item) => {
      if (!item.link || !/^https?:\/\//.test(item.link) || !item.title) return [];
      // 발행일이 없거나 잘못된 기사는 24시간 안인지 알 수 없으므로 건너뛴다.
      const publishedAt = item.isoDate ? new Date(item.isoDate) : null;
      if (!publishedAt || Number.isNaN(publishedAt.getTime()) || publishedAt.getTime() < since) return [];
      return [
        {
          source: feed.source,
          url: item.link,
          title: item.title.trim(),
          summary: (item.contentSnippet ?? item.content ?? "").trim().slice(0, 4000) || null,
          publishedAt,
          // The Verge는 본문 HTML에 대표 이미지가 들어 있다. TechCrunch는 없어서 나중에 기사 페이지에서 찾는다.
          imageUrl: firstImage(item.content),
        },
      ];
    })
    .slice(0, MAX_PER_FEED);
}

function httpsUrl(value: string | undefined | null): string | null {
  if (!value) return null;
  // HTML 속성 안의 '&'는 &amp; 또는 &#038;로 적혀 있다.
  const url = value.replace(/&(?:amp|#0*38|#x0*26);/gi, "&").trim();
  return /^https:\/\//.test(url) ? url : null;
}

function firstImage(html: string | undefined): string | null {
  return httpsUrl(html?.match(/<img\b[^>]*?\bsrc=["']([^"']+)["']/i)?.[1]);
}

// 기사 페이지의 og:image(없으면 twitter:image)를 찾는다. 실패하면 null.
async function pageImage(url: string): Promise<string | null> {
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": USER_AGENT },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return null;
    const html = (await res.text()).slice(0, 300_000); // 메타 태그는 <head>에 있다.
    for (const name of ["og:image", "twitter:image"]) {
      for (const tag of html.match(/<meta\b[^>]*>/gi) ?? []) {
        if (!new RegExp(`(?:property|name)=["']${name}["']`, "i").test(tag)) continue;
        const image = httpsUrl(tag.match(/\bcontent=["']([^"']+)["']/i)?.[1]);
        if (image) return image;
      }
    }
  } catch (error) {
    console.error("대표 이미지 찾기 실패", url, error);
  }
  return null;
}

// 이미지가 없는 기사만 기사 페이지에서 찾는다. 못 찾으면 빈 문자열로 남겨 다시 찾지 않는다.
async function withImages<T extends { url: string; imageUrl: string | null }>(items: T[]) {
  return Promise.all(
    items.map(async (item) => ({ ...item, imageUrl: item.imageUrl ?? (await pageImage(item.url)) ?? "" })),
  );
}

// 이미지 기능을 넣기 전에 저장한 기사에도 이미지를 채운다.
async function backfillImages(userId: string) {
  const missing = await db
    .select({ id: articles.id, url: articles.url, imageUrl: articles.imageUrl })
    .from(articles)
    .where(and(eq(articles.userId, userId), isNull(articles.imageUrl)))
    .orderBy(desc(articles.publishedAt))
    .limit(IMAGE_BACKFILL_LIMIT);
  for (const row of await withImages(missing)) {
    await db
      .update(articles)
      .set({ imageUrl: row.imageUrl })
      .where(and(eq(articles.id, row.id), eq(articles.userId, userId)));
  }
}

export async function collectNews(userId: string): Promise<CollectResult> {
  const { added, failedSources } = await saveNewArticles(userId);
  // 새 기사가 없어도 지난번에 처리하지 못한 기사를 다시 처리한다.
  const { processed, failed } = await enrichPending(userId).catch((error) => {
    console.error("번역·요약·분류 실패", error);
    return { processed: 0, failed: 0 };
  });
  return { added, failedSources, processed, pending: failed };
}

// 원문을 먼저 저장한다. 번역·요약·분류(enrichPending)가 끝나기 전까지는 '기타'에 둔다.
async function saveNewArticles(userId: string): Promise<{ added: number; failedSources: string[] }> {
  const userCategories = await ensureCategories(userId);
  const fallbackId = userCategories.find((c) => c.name === FALLBACK_CATEGORY)?.id;
  if (fallbackId === undefined) throw new Error("'기타' 카테고리가 없습니다.");

  const since = Date.now() - WINDOW_MS;
  const [results] = await Promise.all([
    Promise.allSettled(FEEDS.map((feed) => readFeed(feed, since))),
    // 이미지 채우기가 실패해도 뉴스 가져오기는 계속한다.
    backfillImages(userId).catch((error) => console.error("기존 기사 이미지 채우기 실패", error)),
  ]);
  results.forEach((r, i) => {
    if (r.status === "rejected") console.error("RSS 가져오기 실패", FEEDS[i].url, r.reason);
  });
  const failedSources = FEEDS.filter((_, i) => results[i].status === "rejected").map((f) => f.label);

  // 같은 링크가 여러 번 나와도 한 번만 저장한다.
  const items = [
    ...new Map(
      results.flatMap((r) => (r.status === "fulfilled" ? r.value : [])).map((item) => [item.url, item]),
    ).values(),
  ];
  if (items.length === 0) return { added: 0, failedSources };

  // 이미 저장한 기사와 사용자가 삭제한 기사는 건너뛴다.
  const urls = items.map((i) => i.url);
  const [saved, deleted] = await Promise.all([
    db
      .select({ url: articles.url })
      .from(articles)
      .where(and(eq(articles.userId, userId), inArray(articles.url, urls))),
    db
      .select({ url: deletedArticles.url })
      .from(deletedArticles)
      .where(and(eq(deletedArticles.userId, userId), inArray(deletedArticles.url, urls))),
  ]);
  const seen = new Set([...saved, ...deleted].map((r) => r.url));
  // 이미 저장한 기사는 페이지를 다시 열지 않도록 중복을 거른 뒤에 이미지를 찾는다.
  const fresh = await withImages(items.filter((i) => !seen.has(i.url)));
  if (fresh.length === 0) return { added: 0, failedSources };

  const inserted = await db
    .insert(articles)
    .values(
      fresh.map((item) => ({
        userId,
        source: item.source,
        url: item.url,
        originalTitle: item.title,
        summary: item.summary,
        categoryId: fallbackId,
        publishedAt: item.publishedAt,
        imageUrl: item.imageUrl,
      })),
    )
    .onConflictDoNothing()
    .returning({ id: articles.id });

  return { added: inserted.length, failedSources };
}
