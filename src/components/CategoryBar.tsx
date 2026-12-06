"use client";

import { useRef, useState, useTransition } from "react";
import { addCategory, deleteCategory } from "@/app/dashboard/actions";
import { focusRing, slidingTab, slidingTabIdle, slidingTabSelected, tabIndicator, tabSelected } from "./styles";
import { MOTION_EASING, useFlip } from "./useFlip";
import { useTabIndicator } from "./useTabIndicator";

const base = slidingTab;
const selectedClass = slidingTabSelected;
const idleClass = slidingTabIdle;

type Props = {
  categories: { id: number; name: string; isDefault: boolean }[];
  selected: number | null;
  onSelect: (id: number | null) => void;
};

export default function CategoryBar({ categories, selected, onSelect }: Props) {
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  const [deleteError, setDeleteError] = useState("");

  const rowRef = useRef<HTMLDivElement>(null);
  const indicatorRef = useRef<HTMLSpanElement>(null);

  useTabIndicator(rowRef, indicatorRef, selected === null ? "all" : String(selected));

  // 추가: 새 탭은 입력칸(add) 자리에서 출발해 '기타' 앞으로 들어간다.
  // 삭제: 탭이 빠지면 오른쪽 탭들이 왼쪽으로 미끄러져 빈자리를 메운다.
  useFlip(rowRef, {
    enterFrom: "add",
    enter: (dx, dy) => [
      { transform: `translate(${dx}px, ${dy}px) scale(0.85)`, opacity: 0.4 },
      { transform: "none", opacity: 1 },
    ],
    enterDuration: 450,
    scrollIntoViewOnEnter: true,
  });

  function remove(category: { id: number; name: string }) {
    if (!window.confirm(`'${category.name}' 카테고리를 삭제할까요?\n이 카테고리의 뉴스는 '기타'로 옮겨집니다.`)) return;
    setDeleteError("");

    // 서버 요청과 동시에 탭을 줄이며 사라지게 한다. 실패하면 되돌린다.
    const tab = rowRef.current?.querySelector<HTMLElement>(`[data-flip="${category.id}"]`);
    const exit =
      tab && !window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? tab.animate([{ transform: "none", opacity: 1 }, { transform: "scale(0.85)", opacity: 0 }], {
            duration: 150,
            easing: MOTION_EASING,
            fill: "forwards",
          })
        : null;

    startTransition(async () => {
      try {
        const result = await deleteCategory(category.id);
        if (result.error) {
          exit?.cancel();
          setDeleteError(result.error);
        } else if (selected === category.id) onSelect(null);
      } catch {
        exit?.cancel();
        setDeleteError("삭제하지 못했습니다.");
      }
    });
  }

  function close() {
    setAdding(false);
    setName("");
    setError("");
  }

  function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!name.trim() || pending) return;
    startTransition(async () => {
      try {
        const result = await addCategory(name);
        if (result.error) setError(result.error);
        else close();
      } catch {
        setError("추가하지 못했습니다.");
      }
    });
  }

  return (
    <div className="space-y-1">
      {/* 모바일에서는 한 줄 가로 스크롤, 640px 이상에서는 줄바꿈 */}
      {/* relative: 탭의 offsetLeft/Top을 이 줄 기준으로 재기 위함 */}
      <div
        ref={rowRef}
        className="relative -mx-4 flex items-center gap-2 overflow-x-auto px-4 py-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0"
      >
        <span
          ref={indicatorRef}
          aria-hidden
          className={tabIndicator}
        />
        <button
          type="button"
          data-tab="all"
          aria-pressed={selected === null}
          onClick={() => onSelect(null)}
          className={`${base} ${selected === null ? selectedClass : idleClass}`}
        >
          전체
        </button>
        {categories.map((c) => {
          const color = selected === c.id ? selectedClass : idleClass;
          return (
            <span key={c.id} data-flip={c.id} data-tab={c.id} className="relative inline-flex shrink-0">
              <button
                type="button"
                aria-pressed={selected === c.id}
                onClick={() => onSelect(c.id)}
                className={`${base} ${color} ${c.isDefault ? "" : "pr-9"}`}
              >
                {c.name}
              </button>
              {!c.isDefault && (
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => remove(c)}
                  aria-label={`${c.name} 카테고리 삭제`}
                  title="카테고리 삭제"
                  // 보이는 크기는 20px, 누르는 영역은 after로 32px까지 넓힌다.
                  className={`absolute right-2 top-1/2 flex size-5 -translate-y-1/2 items-center justify-center rounded-full text-sm opacity-60 after:absolute after:-inset-1.5 hover:bg-black/10 hover:opacity-100 disabled:cursor-not-allowed ${focusRing} ${
                    selected === c.id ? "text-white" : "text-zinc-600 dark:text-zinc-300"
                  }`}
                >
                  ×
                </button>
              )}
            </span>
          );
        })}
        {adding ? (
          <form
            data-flip="add"
            onSubmit={submit}
            onKeyDown={(e) => e.key === "Escape" && close()}
            className="flex shrink-0 items-center gap-2"
          >
            <input
              autoFocus
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setError("");
              }}
              maxLength={30}
              aria-label="새 카테고리 이름"
              placeholder="카테고리 이름"
              className={`w-36 rounded-lg border border-zinc-300 bg-white px-4 py-1.5 text-sm dark:border-zinc-700 dark:bg-zinc-900 ${focusRing}`}
            />
            <button type="submit" disabled={pending} className={`${base} ${tabSelected} disabled:opacity-50`}>
              추가
            </button>
            <button type="button" onClick={close} className={`${base} ${idleClass}`}>
              취소
            </button>
          </form>
        ) : (
          <button
            type="button"
            data-flip="add"
            onClick={() => setAdding(true)}
            className={`${base} border-dashed border-zinc-300 text-zinc-500 hover:border-blue-500 hover:text-blue-600 dark:border-zinc-700`}
          >
            + 카테고리 추가
          </button>
        )}
      </div>
      {/* 오류 문구는 스크롤 영역 밖에 둬야 잘리지 않는다. */}
      {adding && error && (
        <p role="alert" className="text-xs text-red-700 dark:text-red-400">
          {error}
        </p>
      )}
      {deleteError && (
        <p role="alert" className="text-xs text-red-700 dark:text-red-400">
          {deleteError}
        </p>
      )}
    </div>
  );
}
