"use client";

import { useState, useTransition } from "react";
import { addCategory, deleteCategory } from "@/app/dashboard/actions";
import { focusRing } from "./styles";

const base = `rounded-full border px-4 py-1.5 text-sm font-medium transition-colors ${focusRing}`;
const selectedClass = "border-indigo-600 bg-indigo-600 text-white";
const idleClass =
  "border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800";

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

  function remove(category: { id: number; name: string }) {
    if (!window.confirm(`'${category.name}' 카테고리를 삭제할까요?\n이 카테고리의 뉴스는 '기타'로 옮겨집니다.`)) return;
    setDeleteError("");
    startTransition(async () => {
      try {
        const result = await deleteCategory(category.id);
        if (result.error) setDeleteError(result.error);
        else if (selected === category.id) onSelect(null);
      } catch {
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
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        aria-pressed={selected === null}
        onClick={() => onSelect(null)}
        className={`${base} ${selected === null ? selectedClass : idleClass}`}
      >
        전체
      </button>
      {categories.map((c) => {
        const color = selected === c.id ? selectedClass : idleClass;
        return (
          <span key={c.id} className="relative inline-flex">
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
                className={`absolute right-2 top-1/2 flex size-5 -translate-y-1/2 items-center justify-center rounded-full text-sm opacity-60 hover:bg-black/10 hover:opacity-100 disabled:cursor-not-allowed ${focusRing} ${
                  selected === c.id ? "text-white" : "text-zinc-600 dark:text-zinc-300"
                }`}
              >
                ×
              </button>
            )}
          </span>
        );
      })}
      {deleteError && (
        <p role="alert" className="w-full text-xs text-red-700 dark:text-red-400">
          {deleteError}
        </p>
      )}
      {adding ? (
        <form
          onSubmit={submit}
          onKeyDown={(e) => e.key === "Escape" && close()}
          className="flex flex-wrap items-center gap-2"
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
            className={`w-36 rounded-full border border-zinc-300 bg-white px-4 py-1.5 text-sm dark:border-zinc-700 dark:bg-zinc-900 ${focusRing}`}
          />
          <button type="submit" disabled={pending} className={`${base} ${selectedClass} disabled:opacity-50`}>
            추가
          </button>
          <button type="button" onClick={close} className={`${base} ${idleClass}`}>
            취소
          </button>
          {error && (
            <p role="alert" className="w-full text-xs text-red-700 dark:text-red-400">
              {error}
            </p>
          )}
        </form>
      ) : (
        <button
          type="button"
          onClick={() => setAdding(true)}
          className={`${base} border-dashed border-zinc-300 text-zinc-500 hover:border-indigo-500 hover:text-indigo-600 dark:border-zinc-700`}
        >
          + 카테고리 추가
        </button>
      )}
    </div>
  );
}
