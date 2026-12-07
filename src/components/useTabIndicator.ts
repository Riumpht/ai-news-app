"use client";

import { type RefObject, useLayoutEffect } from "react";
import { MOTION_EASING } from "./useFlip";

const DURATION = 350;

/**
 * 하나를 고르는 탭 줄에서 파란 선택 칸(indicator)을 선택된 탭 자리로 미끄러뜨린다(ui.md §6.1, §10).
 * - 줄(`rowRef`)은 `relative`, 각 탭(또는 탭을 감싼 요소)에는 `data-tab="key"`를 단다.
 * - indicator는 처음에 `hidden`으로 두면, 첫 자리를 잡을 때 보이게 하고 줄에 `data-indicator`를 붙인다.
 *   선택된 탭은 그 전까지 스스로 파란 배경을 칠하다가 `in-data-[indicator]:` 로 배경을 넘긴다(`slidingTabSelected`).
 * - 렌더마다 자리를 재므로 탭이 추가·삭제·줄바꿈되어도 따라간다. offsetLeft/Top은 transform(FLIP)의 영향을 받지 않는다.
 */
export function useTabIndicator(
  rowRef: RefObject<HTMLElement | null>,
  indicatorRef: RefObject<HTMLElement | null>,
  selectedKey: string,
) {
  useLayoutEffect(() => {
    const row = rowRef.current;
    const indicator = indicatorRef.current;
    if (!row || !indicator) return;

    function place(animate: boolean) {
      const target = row!.querySelector<HTMLElement>(`[data-tab="${selectedKey}"]`);
      if (!target) return;
      const next = {
        transform: `translate(${target.offsetLeft}px, ${target.offsetTop}px)`,
        width: `${target.offsetWidth}px`,
        height: `${target.offsetHeight}px`,
      };
      const style = indicator!.style;
      if (style.transform === next.transform && style.width === next.width && style.height === next.height) return;
      // 이동 중에 다시 누르면 지금 보이는 자리(애니메이션 중간값)에서 이어서 출발한다.
      const current = getComputedStyle(indicator!);
      const from = { transform: current.transform, width: current.width, height: current.height };
      const placed = style.transform !== "";
      Object.assign(style, next);
      if (!placed) {
        style.display = "block";
        row!.dataset.indicator = "";
      }
      const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (animate && placed && !reduceMotion) {
        indicator!.getAnimations().forEach((a) => a.cancel());
        indicator!.animate([from, next], { duration: DURATION, easing: MOTION_EASING });
      }
    }

    place(true);
    // 창 크기가 바뀌어 탭이 줄바꿈되면 애니메이션 없이 따라간다.
    const observer = new ResizeObserver(() => place(false));
    observer.observe(row);
    // 가로 스크롤 줄에서 sticky 탭(예: '전체')은 스크롤해도 자리가 바뀌므로 함께 따라간다.
    const onScroll = () => place(false);
    row.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      observer.disconnect();
      row.removeEventListener("scroll", onScroll);
    };
  });
}
