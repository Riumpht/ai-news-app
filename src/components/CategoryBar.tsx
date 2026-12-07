"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { addCategory, deleteCategory, resetCategoryList } from "@/app/dashboard/actions";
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

  // 추가: 새 탭은 작고 흐린 상태에서 제자리로 나타나고, 보이도록 스크롤한다.
  // 삭제: 탭이 빠지면 오른쪽 탭들이 왼쪽으로 미끄러져 빈자리를 메운다.
  useFlip(rowRef, {
    enter: () => [
      { transform: "scale(0.85)", opacity: 0.4 },
      { transform: "none", opacity: 1 },
    ],
    enterDuration: 450,
    scrollIntoViewOnEnter: true,
  });

  // 탭 줄이 넘치면 양쪽에 더 볼 탭이 있는지 기억해 두고, 화살표 버튼과 가장자리 흐림을 보여준다.
  const [edges, setEdges] = useState({ left: false, right: false });
  useEffect(() => {
    const row = rowRef.current;
    if (!row) return;
    const update = () => {
      const left = row.scrollLeft > 1;
      const right = row.scrollLeft + row.clientWidth < row.scrollWidth - 1;
      setEdges((prev) => (prev.left === left && prev.right === right ? prev : { left, right }));
    };
    // 줄 너비나 탭 크기가 바뀌면 다시 잰다(observe 직후에도 한 번 불린다).
    const observer = new ResizeObserver(update);
    observer.observe(row);
    for (const child of row.children) observer.observe(child);
    row.addEventListener("scroll", update, { passive: true });
    return () => {
      observer.disconnect();
      row.removeEventListener("scroll", update);
    };
  }, [categories]);

  // 마우스로 탭 줄을 잡고 끌면 가로로 스크롤한다(터치는 브라우저 기본 스크롤을 쓴다).
  // 조금(5px) 이상 움직였을 때만 끌기로 보고, 끌고 난 뒤의 클릭은 탭 선택으로 처리하지 않는다.
  const dragRef = useRef<{ x: number; scrollLeft: number; pointerId: number; moved: boolean } | null>(null);
  const [dragging, setDragging] = useState(false);

  function onPointerDown(event: React.PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== "mouse" || event.button !== 0) return;
    const row = rowRef.current;
    if (!row || row.scrollWidth <= row.clientWidth) return;
    dragRef.current = { x: event.clientX, scrollLeft: row.scrollLeft, pointerId: event.pointerId, moved: false };
  }

  function onPointerMove(event: React.PointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    const row = rowRef.current;
    if (!drag || !row || event.pointerId !== drag.pointerId) return;
    const dx = event.clientX - drag.x;
    if (!drag.moved) {
      if (Math.abs(dx) < 5) return;
      drag.moved = true;
      // 끌기가 시작된 뒤에만 포인터를 잡는다(처음부터 잡으면 탭 클릭이 줄로 가버린다).
      row.setPointerCapture(event.pointerId);
      setDragging(true);
    }
    row.scrollLeft = drag.scrollLeft - dx;
  }

  function endDrag(event: React.PointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    if (!drag || event.pointerId !== drag.pointerId) return;
    dragRef.current = null;
    if (!drag.moved) return;
    setDragging(false);
    // 손을 뗄 때 생기는 클릭 한 번을 막아, 끌기가 탭 선택으로 이어지지 않게 한다.
    const row = rowRef.current;
    const swallow = (e: MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
    };
    row?.addEventListener("click", swallow, { capture: true, once: true });
    // 클릭이 생기지 않는 경우(줄 밖에서 놓음)를 위해 곧 해제한다.
    setTimeout(() => row?.removeEventListener("click", swallow, { capture: true }), 0);
  }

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

  function reset() {
    if (
      !window.confirm(
        "카테고리를 기본 목록으로 되돌릴까요?\n직접 추가한 카테고리는 삭제되고, 그 뉴스는 '기타'로 옮겨집니다.",
      )
    )
      return;
    setDeleteError("");
    startTransition(async () => {
      try {
        const result = await resetCategoryList();
        if (result.error) setDeleteError(result.error);
        else onSelect(null);
      } catch {
        setDeleteError("카테고리를 초기화하지 못했습니다.");
      }
    });
  }

  function close() {
    setAdding(false);
    setName("");
    setError("");
  }

  // 입력칸 밖을 누르면 취소한다. 저장 중에는 결과를 기다린다.
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (!adding || pending) return;
    const onOutside = (event: PointerEvent) => {
      if (formRef.current?.contains(event.target as Node)) return;
      setAdding(false);
      setName("");
      setError("");
    };
    document.addEventListener("pointerdown", onOutside);
    return () => document.removeEventListener("pointerdown", onOutside);
  }, [adding, pending]);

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
      {/* [전체 | ← 잡고 끌어서 스크롤되는 카테고리 탭 → | + · 초기화] */}
      <div className="flex items-center gap-2">
        <div className="relative min-w-0 flex-1">
          {/* relative: 탭의 offsetLeft/Top을 이 줄 기준으로 재기 위함. py-1은 포커스 테두리가 잘리지 않게 */}
          <div
            ref={rowRef}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            // 끄는 동안 글자가 선택되거나 탭에 hover 색이 번쩍이지 않게 한다.
            className={`relative flex items-center gap-2 overflow-x-auto py-1 pr-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${
              edges.left || edges.right ? "cursor-grab [&_button]:cursor-grab" : ""
            } ${dragging ? "cursor-grabbing select-none *:pointer-events-none" : ""}`}
          >
            <span ref={indicatorRef} aria-hidden className={tabIndicator} />
            {/* '전체'는 왼쪽에 붙어 있고, 나머지 탭이 그 밑으로 지나간다. 선택 칸이 배경에 가려지므로 스스로 파랗게 칠한다. */}
            <span
              data-tab="all"
              className={`sticky left-0 z-20 inline-flex shrink-0 bg-zinc-50 dark:bg-zinc-950 ${
                edges.left
                  ? "after:pointer-events-none after:absolute after:inset-y-0 after:left-full after:w-6 after:bg-linear-to-r after:from-zinc-50 dark:after:from-zinc-950"
                  : ""
              }`}
            >
              <button
                type="button"
                aria-pressed={selected === null}
                onClick={() => onSelect(null)}
                className={`${base} ${selected === null ? tabSelected : idleClass}`}
              >
                전체
              </button>
            </span>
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
          </div>
          {/* 오른쪽에 더 볼 탭이 있으면 끝을 흐리게 한다. */}
          {edges.right && (
            <span
              aria-hidden
              className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-linear-to-l from-zinc-50 dark:from-zinc-950"
            />
          )}
        </div>
        <div className="flex shrink-0 items-center gap-2">
        {adding ? (
          // Enter로 추가, Esc나 입력칸 밖을 누르면 취소한다.
          <form ref={formRef} onSubmit={submit} onKeyDown={(e) => e.key === "Escape" && close()} className="shrink-0">
            <input
              autoFocus
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setError("");
              }}
              maxLength={30}
              // 저장 중에도 포커스를 잃지 않도록 disabled 대신 readOnly로 막는다(오류가 나면 바로 고쳐 쓸 수 있게).
              readOnly={pending}
              aria-busy={pending}
              aria-label="새 카테고리 이름 (Enter로 추가, Esc로 취소)"
              placeholder="카테고리 추가"
              className={`w-36 rounded-lg border border-zinc-300 bg-white px-4 py-1.5 text-sm read-only:opacity-60 sm:w-44 dark:border-zinc-700 dark:bg-zinc-900 ${focusRing}`}
            />
          </form>
        ) : (
          <button
            type="button"
            onClick={() => setAdding(true)}
            aria-label="카테고리 추가"
            title="카테고리 추가"
            className={`${base} ${tabSelected} hover:border-blue-700 hover:bg-blue-700 dark:border-blue-500 dark:bg-blue-500 dark:hover:bg-blue-600`}
          >
            +
          </button>
        )}
        {/* 입력 중에는 좁은 화면에서 자리가 모자라므로 초기화 버튼을 숨긴다. */}
        {!adding && (
          <button
            type="button"
            disabled={pending}
            onClick={reset}
            aria-label="카테고리 초기화"
            title="기본 카테고리로 되돌리기"
            className={`${base} ${idleClass} disabled:cursor-not-allowed disabled:opacity-50`}
          >
            <span aria-hidden>↺</span>
          </button>
        )}
        </div>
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
