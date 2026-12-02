import { auth } from "@clerk/nextjs/server";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import AppHeader from "@/components/AppHeader";
import { primaryButton, secondaryButton } from "@/components/styles";
import { getConnection } from "@/lib/notion";
import { disconnectNotion, setParentPage } from "./actions";

export const metadata: Metadata = { title: "노션 설정 | AI 뉴스 수집기" };

const ERRORS: Record<string, string> = {
  connect: "노션에 연결하지 못했습니다. 환경변수를 확인하고 다시 시도해 주세요.",
  page: "페이지 URL 또는 ID를 확인해 주세요.",
};

type Query = Promise<{ [key: string]: string | string[] | undefined }>;

export default function NotionSettingsPage({ searchParams }: { searchParams: Query }) {
  return (
    <>
      <AppHeader />
      <main className="mx-auto w-full max-w-2xl space-y-6 px-4 py-6 sm:px-6">
        <h1 className="text-xl font-bold">노션 설정</h1>
        <Suspense fallback={<p role="status">불러오는 중…</p>}>
          <Settings searchParams={searchParams} />
        </Suspense>
      </main>
    </>
  );
}

async function Settings({ searchParams }: { searchParams: Query }) {
  const { userId } = await auth();
  if (!userId) redirect("/");
  const { error } = await searchParams;
  const connection = await getConnection(userId);
  const message = typeof error === "string" ? ERRORS[error] : undefined;

  return (
    <section className="space-y-4 rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
      {message && (
        <p role="alert" className="text-sm text-red-700 dark:text-red-400">
          {message}
        </p>
      )}
      {connection ? (
        <>
          <p className="text-sm text-emerald-700 dark:text-emerald-400">노션에 연결되어 있습니다 ✓</p>
          <form action={setParentPage} className="space-y-2">
            <label htmlFor="parentPage" className="block text-sm font-medium">
              뉴스를 저장할 상위 페이지 (URL 또는 ID)
            </label>
            <input
              id="parentPage"
              name="parentPage"
              required
              defaultValue={connection.parentPageId ?? ""}
              className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-900"
            />
            <button type="submit" className={primaryButton}>
              저장
            </button>
          </form>
          <form action={disconnectNotion}>
            <button type="submit" className={secondaryButton}>
              연결 해제
            </button>
          </form>
        </>
      ) : (
        <>
          <p className="text-sm text-zinc-600 dark:text-zinc-300">노션에 연결하면 뉴스를 저장할 수 있습니다.</p>
          {/* 외부 OAuth로 이동하므로 prefetch가 없는 일반 링크를 쓴다. */}
          <a href="/api/notion/connect" className={`inline-block ${primaryButton}`}>
            노션 연결
          </a>
        </>
      )}
    </section>
  );
}
