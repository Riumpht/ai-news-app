"use client";

import { useRef, useState, useTransition } from "react";
import { deleteArticle } from "@/app/dashboard/actions";
import { focusRing } from "./styles";
import { MOTION_EASING } from "./useFlip";

type Props = {
  articleId: number;
  title: string;
  // 노션에 저장한 기사인지. 그렇다면 노션 페이지는 따로 지워야 한다고 알린다.
  savedToNotion: boolean;
};

// 카드 오른쪽 위의 '×' 버튼. 확인창을 거친 뒤 서버 요청과 동시에 카드가 작아지며 사라지고,
// 삭제가 끝나면(revalidatePath) 남은 카드들이 빈자리로 미끄러진다(Dashboard의 useFlip).
// 실패하면 카드를 되돌리고 오류 문구를 보여준다.
export default function DeleteArticleButton({ articleId, title, savedToNotion }: Props) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  function remove() {
    const message = [
      `'${title}' 뉴스를 삭제할까요?`,
      "삭제한 뉴스는 '뉴스 가져오기'를 해도 다시 들어오지 않습니다.",
      ...(savedToNotion ? ["", "노션에 저장한 페이지는 지워지지 않습니다. 노션에서 따로 삭제해 주세요."] : []),
    ].join("\n");
    if (!window.confirm(message)) return;
    setError("");
    const card = buttonRef.current?.closest("article");
    const exit =
      card && !window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? card.animate([{ transform: "none", opacity: 1 }, { transform: "scale(0.95)", opacity: 0 }], {
            duration: 150,
            easing: MOTION_EASING,
            fill: "forwards",
          })
        : null;

    startTransition(async () => {
      try {
        const result = await deleteArticle(articleId);
        if (result.error) {
          exit?.cancel();
          setError(result.error);
        }
      } catch {
        exit?.cancel();
        setError("삭제하지 못했습니다.");
      }
    });
  }

  return (
    <div className="absolute right-2 top-2 z-10 flex flex-col items-end gap-1">
      <button
        ref={buttonRef}
        type="button"
        onClick={remove}
        disabled={pending}
        aria-label={`'${title}' 뉴스 삭제`}
        title="뉴스 삭제"
        className={`flex size-8 items-center justify-center rounded-full bg-white/90 text-lg leading-none text-zinc-600 shadow-sm hover:bg-white hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-zinc-900/90 dark:text-zinc-300 dark:hover:bg-zinc-900 dark:hover:text-red-400 ${focusRing}`}
      >
        ×
      </button>
      {error && (
        <p
          role="alert"
          className="rounded-md bg-white/95 px-2 py-1 text-xs text-red-700 shadow-sm dark:bg-zinc-900/95 dark:text-red-400"
        >
          {error}
        </p>
      )}
    </div>
  );
}
