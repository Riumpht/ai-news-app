"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { saveArticle } from "@/app/dashboard/actions";
import { secondaryButton } from "./styles";

export default function NotionSaveButton({ articleId }: { articleId: number }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  function save() {
    setError("");
    startTransition(async () => {
      try {
        const result = await saveArticle(articleId);
        if (result.needsConnection) router.push("/settings/notion");
        else if (result.error) setError(result.error);
      } catch {
        setError("노션 저장에 실패했습니다.");
      }
    });
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <button type="button" onClick={save} disabled={pending} className={secondaryButton}>
        {pending ? "저장 중…" : "Notion 저장"}
      </button>
      {error && (
        <p role="alert" className="text-right text-xs text-red-700 dark:text-red-400">
          {error}
        </p>
      )}
    </div>
  );
}
