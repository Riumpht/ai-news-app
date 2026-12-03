"use client"; // 오류 화면(Error Boundary)은 클라이언트 컴포넌트여야 한다.

import { useEffect } from "react";
import AppHeader from "@/components/AppHeader";
import { primaryButton } from "@/components/styles";

export default function DashboardError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <>
      <AppHeader />
      <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6">
        <div
          role="alert"
          className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-zinc-300 px-6 py-16 text-center dark:border-zinc-700"
        >
          <p className="font-medium text-zinc-900 dark:text-zinc-50">뉴스를 불러오지 못했습니다.</p>
          <p className="break-keep text-sm text-zinc-500 dark:text-zinc-400">
            잠시 후 다시 시도해 주세요. 계속되면 네트워크와 데이터베이스 연결을 확인해 주세요.
          </p>
          <button type="button" onClick={() => retry()} className={`${primaryButton} mt-2`}>
            다시 시도
          </button>
        </div>
      </main>
    </>
  );
}
