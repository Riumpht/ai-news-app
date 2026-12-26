import { skeletonBone } from "./styles";

const SKELETON_CARD_COUNT = 9;

// 뉴스 카드가 들어올 자리에 같은 모양의 틀을 그린다. 첫 화면을 불러올 때와 첫 뉴스를 가져오는 동안 쓴다.
// 장식이므로 화면 낭독기에는 숨기고, 진행 상황은 쓰는 쪽에서 role="status" 문구로 알린다.
export default function ArticleSkeletonGrid() {
  return (
    <div aria-hidden className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: SKELETON_CARD_COUNT }, (_, i) => (
        <ArticleCardSkeleton key={i} />
      ))}
    </div>
  );
}

function ArticleCardSkeleton() {
  return (
    <div className="flex animate-pulse flex-col motion-reduce:animate-none rounded-xl border border-zinc-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
      <span className="aspect-video w-full rounded-t-xl bg-zinc-200 dark:bg-zinc-800" />
      <div className="flex flex-col gap-3 p-5">
        <div className="flex items-center justify-between">
          <span className={`h-5 w-16 rounded-full ${skeletonBone}`} />
          <span className={`h-3 w-28 ${skeletonBone}`} />
        </div>
        <span className={`h-5 w-11/12 ${skeletonBone}`} />
        <span className={`h-5 w-2/3 ${skeletonBone}`} />
        <div className="space-y-2 pt-1">
          <span className={`block h-3.5 w-full ${skeletonBone}`} />
          <span className={`block h-3.5 w-full ${skeletonBone}`} />
          <span className={`block h-3.5 w-full ${skeletonBone}`} />
          <span className={`block h-3.5 w-4/5 ${skeletonBone}`} />
        </div>
        <div className="mt-2 flex items-center justify-between border-t border-zinc-200 pt-3 dark:border-zinc-800">
          <span className={`h-4 w-20 ${skeletonBone}`} />
          <span className={`h-8 w-24 rounded-lg ${skeletonBone}`} />
        </div>
      </div>
    </div>
  );
}
