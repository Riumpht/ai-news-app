-- 노션 저장 대상을 상위 페이지에서 데이터베이스로 바꾼다.
ALTER TABLE "notion_connections" RENAME COLUMN "parentPageId" TO "databaseId";
