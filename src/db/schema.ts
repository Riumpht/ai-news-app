import {
  boolean,
  index,
  integer,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
} from "drizzle-orm/pg-core";

export const ARTICLE_SOURCES = ["techcrunch", "theverge"] as const;
export type ArticleSource = (typeof ARTICLE_SOURCES)[number];

export const categories = pgTable(
  "categories",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    userId: text().notNull(), // Clerk 사용자 ID
    name: text().notNull(),
    isDefault: boolean().notNull().default(false), // '기타' 같은 보호 카테고리
    sortOrder: integer().notNull().default(0),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [unique("categories_user_name_unique").on(t.userId, t.name)],
);

export const articles = pgTable(
  "articles",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    userId: text().notNull(),
    source: text().$type<ArticleSource>().notNull(),
    url: text().notNull(),
    originalTitle: text().notNull(),
    summary: text(), // RSS 본문 스니펫(원문). 나중에 Claude 입력으로도 쓴다.
    // null이면 아직 Claude가 번역·요약하지 않은 기사다.
    titleKo: text(),
    summaryKo: text(),
    // 카테고리 삭제 시 기사를 '기타'로 옮기는 일은 앱 코드가 먼저 처리한다.
    categoryId: integer()
      .notNull()
      .references(() => categories.id, { onDelete: "restrict" }),
    publishedAt: timestamp({ withTimezone: true }),
    // 카드 대표 이미지. null이면 아직 찾지 않았고, 빈 문자열이면 찾았지만 없었다.
    imageUrl: text(),
    notionPageUrl: text(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    unique("articles_user_url_unique").on(t.userId, t.url),
    index("articles_user_category_idx").on(t.userId, t.categoryId),
    index("articles_user_published_idx").on(t.userId, t.publishedAt),
  ],
);

// 사용자가 삭제한 기사의 URL. '뉴스 가져오기'가 같은 기사를 다시 넣지 않도록 남겨 둔다.
export const deletedArticles = pgTable(
  "deleted_articles",
  {
    userId: text().notNull(),
    url: text().notNull(),
    deletedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.url] })],
);

export const notionConnections = pgTable("notion_connections", {
  userId: text().primaryKey(),
  // 암호화된 문자열을 저장한다(암호화는 앱 코드 담당).
  accessToken: text().notNull(),
  refreshToken: text(),
  expiresAt: timestamp({ withTimezone: true }),
  clientId: text().notNull(),
  // 뉴스를 행으로 추가할 노션 데이터베이스 ID
  databaseId: text(),
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
});

export type Category = typeof categories.$inferSelect;
export type NewCategory = typeof categories.$inferInsert;
export type Article = typeof articles.$inferSelect;
export type NewArticle = typeof articles.$inferInsert;
export type NotionConnection = typeof notionConnections.$inferSelect;
export type NewNotionConnection = typeof notionConnections.$inferInsert;
