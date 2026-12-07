"use client";

import { type RefObject, useLayoutEffect, useRef } from "react";

// ui.md §10 움직임
export const MOTION_EASING = "cubic-bezier(0.2, 0, 0, 1)";
const MOVE_DURATION = 350;

type Position = { x: number; y: number };

type FlipOptions = {
  /** 새 항목의 출발점으로 쓸 기존 key. 없으면 제자리에서 등장한다. */
  enterFrom?: string;
  /** 새 항목 등장 키프레임. dx, dy는 출발점에서 최종 위치까지의 거리(출발점 - 최종). */
  enter?: (dx: number, dy: number) => Keyframe[];
  enterDuration?: number;
  /** 새 항목이 여럿이면 하나씩(또는 한 줄씩) 이만큼(ms) 늦게 등장한다. */
  enterStagger?: number;
  /** "row"면 같은 줄(offsetTop이 같은) 항목은 함께, 다음 줄은 enterStagger만큼 늦게 등장한다. */
  staggerBy?: "item" | "row";
  /** 컨테이너가 처음 나타날 때도 모든 항목을 enter로 등장시킨다. */
  animateOnMount?: boolean;
  /** 새 항목이 보이도록 스크롤한다(가로 스크롤 줄용). */
  scrollIntoViewOnEnter?: boolean;
};

/**
 * 컨테이너 안 `[data-flip="key"]` 요소들을 FLIP 방식으로 움직인다.
 * - 렌더마다 위치를 재 두고, key 목록(구성·순서)이 바뀐 커밋에서만 애니메이션한다.
 * - 이전에도 있던 요소는 이전 위치에서 새 위치로 미끄러지고, 새 요소는 `enter`로 등장한다.
 * - 컨테이너는 `relative`여야 한다(offsetLeft/Top의 기준).
 */
export function useFlip(containerRef: RefObject<HTMLElement | null>, options: FlipOptions = {}) {
  const positionsRef = useRef<Map<string, Position> | null>(null);
  const keysRef = useRef("");

  useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container) {
      // 컨테이너가 사라지면(예: 빈 화면) 다음에 생길 때를 첫 마운트로 본다.
      positionsRef.current = null;
      keysRef.current = "";
      return;
    }

    const items = Array.from(container.querySelectorAll<HTMLElement>("[data-flip]"));
    // offsetLeft/Top은 transform과 스크롤의 영향을 받지 않아서, 애니메이션 중에 재도 정확하다.
    const after = new Map(items.map((el) => [el.dataset.flip!, { x: el.offsetLeft, y: el.offsetTop }]));
    const keys = items.map((el) => el.dataset.flip).join("|");
    const mounted = positionsRef.current;
    const changed = keys !== keysRef.current;
    positionsRef.current = after;
    keysRef.current = keys;
    // 첫 마운트에서 animateOnMount면 '이전에 아무것도 없었던' 것으로 보고 모두 등장시킨다.
    const before = mounted ?? (options.animateOnMount ? new Map<string, Position>() : null);
    if (!before || !changed) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const viewportHeight = window.innerHeight;
    let entered = 0;
    // 새 항목들이 놓인 줄(위에서부터 0, 1, 2…)
    const rows = [...new Set(items.filter((el) => !before.has(el.dataset.flip!)).map((el) => el.offsetTop))].sort(
      (a, b) => a - b,
    );

    for (const el of items) {
      const key = el.dataset.flip!;
      const to = after.get(key)!;
      const isNew = !before.has(key);
      const from = isNew ? (options.enterFrom ? before.get(options.enterFrom) : undefined) : before.get(key);
      const dx = from ? from.x - to.x : 0;
      const dy = from ? from.y - to.y : 0;

      if (isNew && options.scrollIntoViewOnEnter) {
        el.scrollIntoView({ block: "nearest", inline: "nearest", behavior: reduceMotion ? "auto" : "smooth" });
      }
      if (reduceMotion) continue;

      // 출발 위치와 도착 위치가 모두 화면 밖이면 움직여도 보이지 않으니 건너뛴다.
      const rect = el.getBoundingClientRect();
      const offscreen = (top: number) => top + rect.height < 0 || top > viewportHeight;
      if (offscreen(rect.top) && offscreen(rect.top + dy)) continue;

      if (isNew) {
        if (options.enter) {
          el.animate(options.enter(dx, dy), {
            duration: options.enterDuration ?? 300,
            easing: MOTION_EASING,
            delay: (options.enterStagger ?? 0) * (options.staggerBy === "row" ? rows.indexOf(to.y) : entered++),
            // 차례를 기다리는 동안에도 첫 키프레임(투명) 상태로 둔다.
            fill: "backwards",
          });
        }
      } else if (dx || dy) {
        el.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "none" }], {
          duration: MOVE_DURATION,
          easing: MOTION_EASING,
        });
      }
    }
  });
}
