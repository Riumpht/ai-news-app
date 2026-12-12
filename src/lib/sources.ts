import type { ArticleSource } from "@/db/schema";

// 화면과 노션 저장에 쓰는 출처 표시 이름. 클라이언트 컴포넌트에서도 가져다 쓰므로 서버 전용 모듈을 import하지 않는다.
export const SOURCE_LABELS: Record<ArticleSource, string> = {
  techcrunch: "TechCrunch",
  theverge: "The Verge",
};
