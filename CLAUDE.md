# CLAUDE.md

이 파일은 Claude Code(claude.ai/code)가 이 저장소에서 작업할 때 참고할 지침을 제공합니다.

## 현재 상태

저장소에는 아직 `create-next-app`이 만든 기본 구조만 있습니다(Next.js 16, React 19, Tailwind CSS 4, TypeScript, App Router, `src/` 구조, `@/*` → `src/*` 별칭). **무엇을 만들지는 `PRD.md`(한국어)가 기준입니다.** 구현 전에 반드시 읽으세요. 앱 코드, 로그인, DB와 그 밖의 PRD 의존성(Clerk, Drizzle/Neon, `rss-parser`, `@anthropic-ai/sdk`)은 아직 없으며, PRD §11의 순서대로 단계별로 추가합니다. 사용자가 구현을 명시적으로 승인하기 전에는 문서와 계획만 작성하세요.

## UI 가이드

화면이나 컴포넌트를 만들거나 고치기 전에 `ui.md`(한국어)를 읽고 따르세요. 색상, 타이포그래피, 레이아웃, 컴포넌트, 화면 상태, 반응형, 접근성의 Tailwind CSS 기준이 정리되어 있습니다. 기능 요구사항은 `PRD.md`가 기준입니다.

## 명령어

```bash
npm run dev     # 개발 서버 (http://localhost:3000)
npm run build   # 프로덕션 빌드
npm run start   # 프로덕션 빌드 실행
npm run lint    # eslint (eslint.config.mjs의 flat config)
```

테스트 러너는 아직 설정되어 있지 않습니다.

## Next.js 버전 주의

`AGENTS.md`는 이 Next.js 버전에 기존 지식과 다른 호환성 깨짐(breaking change)이 있다고 경고합니다. Next.js 코드를 쓰기 전에 `node_modules/next/dist/docs/`의 해당 가이드를 읽고, 사용 중단(deprecation) 안내를 따르세요. (`AGENTS.md`의 해당 블록은 `next dev`가 다시 써 넣으므로 그대로 두세요.)

## 아키텍처 (PRD.md 기준 계획)

여러 사용자가 쓰는 웹앱입니다. 두 RSS 출처(TechCrunch AI, The Verge AI)에서 영어 AI 뉴스를 가져오고, Claude가 기사마다 한국어 번역·요약·카테고리 분류를 하며, 카테고리 필터가 있는 카드로 보여주고, 고른 기사를 사용자의 노션에 저장합니다.

여러 파일에 걸쳐 지켜야 하는 설계 규칙:

- **사용자별 데이터 분리**: 모든 테이블은 Clerk `userId`를 키로 쓰고, 모든 쿼리는 `userId`로 걸러야 합니다. 모든 페이지와 API 라우트는 로그인이 필요합니다(Clerk 미들웨어가 로그인 페이지로 보냄).
- **수집 파이프라인**('뉴스 가져오기'): 두 RSS를 독립적으로 가져옴(한쪽이 실패해도 다른 쪽은 계속 처리하고, 실패는 화면에 알림) → 해당 사용자가 이미 저장한 URL은 건너뜀(`userId + url` 고유 제약, Claude 비용 중복도 방지) → 원문을 먼저 저장(`titleKo` null = 처리 대기) → Claude(`claude-haiku-5-5`, 구조화 출력, `src/lib/enrich.ts`)가 한국어 제목, 3~4문장 요약, 그 사용자의 카테고리 목록 안에서만 고른 카테고리(없으면 `기타`)를 반환 → 기사 갱신. 실패한 기사는 대기로 남아 다음 '뉴스 가져오기'에서 다시 처리.
- **카테고리**: 처음 로그인할 때 기본값을 생성(LLM·모델 / 투자·비즈니스 / 정책·규제 / 연구 / 제품·서비스 / 기타). 이름은 사용자 안에서 고유하고, `기타`(`isDefault`)는 삭제할 수 없으며, 카테고리를 삭제하면 그 기사는 `기타`로 옮깁니다. 변경 내용은 이후 분류부터 반영됩니다.
- **노션 저장**: 공식 Notion MCP 서버(`https://mcp.notion.com/mcp`)에 대한 사용자별 OAuth(동적 클라이언트 등록 + PKCE). 토큰은 `TOKEN_ENCRYPTION_KEY`로 암호화해 `notion_connections`에 저장합니다. 저장 시 사용자의 토큰으로 Claude API MCP 커넥터(베타)를 호출해 사용자가 지정한 노션 데이터베이스(`notion_connections.databaseId`)에 행을 추가하고(컬럼 이름은 `src/lib/notion.ts`의 `NOTION_COLUMNS`가 기준), `articles.notionPageUrl`에 기록합니다. PRD §10에 따라 OAuth 가능 여부를 가장 먼저 확인해야 하며, 막히면 노션 공개 통합과 Notion API 직접 호출로 대체합니다.
- **환경변수**: `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`, `DATABASE_URL`, `ANTHROPIC_API_KEY`, `TOKEN_ENCRYPTION_KEY`, `APP_URL`.
- **라우트**: `/`(로그인 안내, 로그인했으면 `/dashboard`로 보냄), `/dashboard`(가져오기 버튼, 카테고리 탭, 카드 그리드), `/settings/categories`, `/settings/notion`, Clerk 로그인/회원가입.
