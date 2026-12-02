"use client";

import { UserButton } from "@clerk/nextjs";
import Link from "next/link";

export default function AppHeader({ children }: { children?: React.ReactNode }) {
  return (
    <header className="border-b border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-4 sm:px-6">
        <Link href="/dashboard" className="truncate text-xl font-bold tracking-tight">
          AI 뉴스 수집기
        </Link>
        <div className="flex shrink-0 items-center gap-3">
          <Link href="/settings/notion" className="text-sm font-medium text-zinc-600 hover:text-indigo-600 dark:text-zinc-300">
            노션 설정
          </Link>
          {children}
          <UserButton />
        </div>
      </div>
    </header>
  );
}
