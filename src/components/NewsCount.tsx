type Props = {
  // DB에서 센 이 사용자의 뉴스 총 개수
  total: number;
  // 제출한 검색어(앞뒤 공백 제외)와 그 결과 개수. 검색 중이 아니면 빈 문자열.
  query: string;
  matched: number;
};

const format = (n: number) => n.toLocaleString("ko-KR");
const strong = "font-semibold text-zinc-900 dark:text-zinc-50";

// 툴바 왼쪽: 수집한 뉴스 총 개수. 검색 중에는 검색 결과 개수를 함께 알린다(ui.md §6.7).
export default function NewsCount({ total, query, matched }: Props) {
  return (
    <p role="status" className="min-w-0 break-keep text-sm text-zinc-500 dark:text-zinc-400">
      {query ? (
        <>
          ‘{query}’ 검색 결과 <strong className={strong}>{format(matched)}</strong>개 · 총 {format(total)}개
        </>
      ) : (
        <>
          총 <strong className={strong}>{format(total)}</strong>개의 뉴스
        </>
      )}
    </p>
  );
}
