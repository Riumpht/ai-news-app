CREATE TABLE "deleted_articles" (
	"userId" text NOT NULL,
	"url" text NOT NULL,
	"deletedAt" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "deleted_articles_userId_url_pk" PRIMARY KEY("userId","url")
);
