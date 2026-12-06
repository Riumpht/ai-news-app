ALTER TABLE "articles" ALTER COLUMN "titleKo" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "articles" ALTER COLUMN "summaryKo" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "articles" ADD COLUMN "summary" text;