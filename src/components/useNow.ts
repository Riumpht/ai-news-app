"use client";

import { useSyncExternalStore } from "react";

const MINUTE = 60_000;

function subscribe(onChange: () => void) {
  const timer = setInterval(onChange, MINUTE);
  return () => clearInterval(timer);
}

// 분 단위로 잘라야 같은 분 안에서는 같은 값이 나와 불필요하게 다시 그리지 않는다.
const getSnapshot = () => Math.floor(Date.now() / MINUTE) * MINUTE;
// 서버에서는 현재 시각을 모르므로 null. 이때는 절대 날짜를 보여줘 hydration 불일치를 피한다.
const getServerSnapshot = () => null;

/** 1분마다 갱신되는 현재 시각(ms). 서버 렌더링과 hydration 중에는 null. */
export function useNow(): number | null {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

const dateFormat = new Intl.DateTimeFormat("ko-KR", {
  dateStyle: "medium",
  timeZone: "Asia/Seoul",
});

export function formatAbsolute(date: Date) {
  return dateFormat.format(date);
}

/** '방금 전', 'N분 전', 'N시간 전', 'N일 전'(7일까지), 그 이후는 절대 날짜. */
export function formatRelative(date: Date, now: number | null) {
  if (now === null) return formatAbsolute(date);
  const minutes = Math.floor((now - date.getTime()) / MINUTE);
  if (minutes < 1) return "방금 전";
  if (minutes < 60) return `${minutes}분 전`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}시간 전`;
  const days = Math.floor(hours / 24);
  if (days <= 7) return `${days}일 전`;
  return formatAbsolute(date);
}
