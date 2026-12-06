"use client";

import { useState } from "react";

type Props = {
  src: string | null;
  // 이미지가 없을 때 대신 보여줄 출처 이름
  sourceLabel: string;
};

// 카드 맨 위 16:9 대표 이미지. 제목이 바로 아래 있으므로 꾸밈 이미지(alt="")로 둔다.
export default function ArticleImage({ src, sourceLabel }: Props) {
  const [failed, setFailed] = useState(false);
  const box = "aspect-video w-full overflow-hidden rounded-t-xl bg-zinc-100 dark:bg-zinc-800";

  if (!src || failed) {
    return (
      <div
        aria-hidden
        className={`${box} flex items-center justify-center bg-gradient-to-br from-indigo-50 to-zinc-100 dark:from-indigo-950 dark:to-zinc-900`}
      >
        <span className="text-sm font-semibold tracking-wide text-indigo-300 dark:text-indigo-800">
          {sourceLabel}
        </span>
      </div>
    );
  }

  return (
    <div className={box}>
      {/* 외부 언론사 이미지라 호스트가 정해져 있지 않아 next/image 대신 img를 쓴다. 출처 CDN이 이미 크기를 줄여 준다. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt=""
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
      />
    </div>
  );
}
