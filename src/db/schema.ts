import {
  boolean,
  index,
  integer,
  pgTable,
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
    titleKo: text().notNull(),
    summaryKo: text().notNull(),
    // 카테고리 삭제 시 기사를 '기타'로 옮기는 일은 앱 코드가 먼저 처리한다.
    categoryId: integer()
      .notNull()
      .references(() => categories.id, { onDelete: "restrict" }),
    publishedAt: timestamp({ withTimezone: true }),
    notionPageUrl: text(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    unique("articles_user_url_unique").on(t.userId, t.url),
    index("articles_user_category_idx").on(t.userId, t.categoryId),
    index("articles_user_published_idx").on(t.userId, t.publishedAt),
  ],
);

export const notionConnections = pgTable("notion_connections", {
  userId: text().primaryKey(),
  // 암호화된 문자열을 저장한다(암호화는 앱 코드 담당).
  accessToken: text().notNull(),
  refreshToken: text(),
  expiresAt: timestamp({ withTimezone: true }),
  clientId: text().notNull(),
  parentPageId: text(),
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
});

export type Category = typeof categories.$inferSelect;
export type NewCategory = typeof categories.$inferInsert;
export type Article = typeof articles.$inferSelect;
export type NewArticle = typeof articles.$inferInsert;
export type NotionConnection = typeof notionConnections.$inferSelect;
export type NewNotionConnection = typeof notionConnections.$inferInsert;
