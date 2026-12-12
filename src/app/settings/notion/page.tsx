import { auth } from "@clerk/nextjs/server";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import AppHeader from "@/components/AppHeader";
import { primaryButton, secondaryButton } from "@/components/styles";
import { getConnection, NOTION_COLUMNS } from "@/lib/notion";
import { disconnectNotion, setDatabase } from "./actions";

export const metadata: Metadata = { title: "노션 설정 | AI 뉴스 수집기" };

const ERRORS: Record<string, string> = {
  connect: "노션에 연결하지 못했습니다. 환경변수를 확인하고 다시 시도해 주세요.",
  database: "데이터베이스 URL 또는 ID를 확인해 주세요.",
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
  const { error, saved } = await searchParams;
  const connection = await getConnection(userId);
  const message = typeof error === "string" ? ERRORS[error] : undefined;

  return (
    <section className="space-y-4 rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
      {message && (
        <p role="alert" className="text-sm text-red-700 dark:text-red-400">
          {message}
        </p>
      )}
      {!message && saved === "database" && (
        <p role="status" className="text-sm text-emerald-700 dark:text-emerald-400">
          데이터베이스를 저장했습니다. 이제 뉴스 카드에서 &apos;Notion 저장&apos;을 누르면 이 데이터베이스에 추가됩니다.
        </p>
      )}
      {connection ? (
        <>
          <p className="text-sm text-emerald-700 dark:text-emerald-400">노션에 연결되어 있습니다 ✓</p>
          <div className="space-y-2 text-sm text-zinc-600 dark:text-zinc-300">
            <p>노션에 데이터베이스를 하나 만들고 아래 컬럼을 이름 그대로 추가해 주세요. 뉴스를 저장할 때마다 한 행씩 추가됩니다.</p>
            <table className="w-full text-left text-sm">
              <thead className="text-xs text-zinc-500 dark:text-zinc-400">
                <tr>
                  <th scope="col" className="py-1 font-medium">컬럼 이름</th>
                  <th scope="col" className="py-1 font-medium">속성 유형</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                {NOTION_COLUMNS.map((column) => (
                  <tr key={column.name}>
                    <td className="py-1 font-medium text-zinc-900 dark:text-zinc-50">{column.name}</td>
                    <td className="py-1">{column.type}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <form action={setDatabase} className="space-y-2">
            <label htmlFor="database" className="block text-sm font-medium">
              뉴스를 저장할 데이터베이스 (URL 또는 ID)
            </label>
            <input
              id="database"
              name="database"
              required
              defaultValue={connection.databaseId ?? ""}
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
