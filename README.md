# AI 뉴스 콜렉터

영어 AI 뉴스를 모아 Claude가 한국어로 번역·요약·분류해 주고, 고른 기사를 내 노션 데이터베이스에 저장하는 웹앱입니다. 여러 사용자가 쓸 수 있으며, 사용자마다 기사·카테고리·노션 연결이 따로 관리됩니다.

## 주요 기능

- **뉴스 가져오기**: TechCrunch AI, The Verge AI 두 RSS를 각각 가져옵니다. 한쪽이 실패해도 다른 쪽은 계속 처리하고, 실패한 출처는 화면에 알려 줍니다. 이미 가져온 기사는 건너뜁니다.
- **한국어 번역·요약·분류**: Claude(`claude-haiku-5-5`)가 기사마다 한국어 제목, 3~4문장 요약, 카테고리를 만듭니다. 처리에 실패한 기사는 대기 상태로 남았다가 다음 가져오기 때 다시 처리됩니다.
- **대시보드**: 카테고리 탭, 검색, 출처 필터, 페이지 나누기, 새 기사 표시(NEW)와 상대 시간이 있는 카드 목록입니다.
- **카테고리 관리**: 처음 로그인하면 기본 카테고리(LLM·모델 / 투자·비즈니스 / 정책·규제 / 연구 / 제품·서비스 / 기타)가 만들어집니다. 카테고리를 추가하거나 삭제할 수 있고, 기본 목록으로 되돌릴 수도 있습니다. `기타`는 삭제할 수 없으며, 삭제한 카테고리의 기사는 `기타`로 옮겨집니다. 변경 내용은 그다음 분류부터 반영됩니다.
- **노션 저장**: 공식 Notion MCP 서버에 OAuth로 연결한 뒤, 기사 카드에서 버튼 한 번으로 지정한 노션 데이터베이스에 행을 추가합니다.

## 기술 스택

- [Next.js](https://nextjs.org) 16 (App Router), React 19, TypeScript, Tailwind CSS 4
- [Clerk](https://clerk.com) — 로그인
- [Neon](https://neon.tech) Postgres + [Drizzle ORM](https://orm.drizzle.team) — 데이터베이스
- [Anthropic Claude API](https://docs.claude.com) — 번역·요약·분류, MCP 커넥터를 통한 노션 저장
- `rss-parser` — RSS 수집

## 시작하기

### 1. 준비물

- Node.js 20 이상
- Clerk 애플리케이션, Neon 데이터베이스, Anthropic API 키

### 2. 설치

```bash
npm install
```

### 3. 환경변수

프로젝트 루트에 `.env.local` 파일을 만들고 다음 값을 채웁니다. `.env*` 파일은 git에 올라가지 않습니다.

```bash
# Clerk (https://dashboard.clerk.com)
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=
CLERK_SECRET_KEY=

# Neon Postgres 연결 문자열
DATABASE_URL=

# Anthropic API 키
ANTHROPIC_API_KEY=

# 노션 토큰 암호화 키 (예: openssl rand -base64 32)
TOKEN_ENCRYPTION_KEY=

# 앱 주소 (노션 OAuth 콜백 주소를 만드는 데 씀)
APP_URL=http://localhost:3000
```

### 4. 데이터베이스 마이그레이션

`drizzle/` 폴더의 마이그레이션을 데이터베이스에 적용합니다.

```bash
npx drizzle-kit migrate
```

### 5. 실행

```bash
npm run dev
```

브라우저에서 [http://localhost:3000](http://localhost:3000)을 열고 로그인합니다.

## 노션 연결

1. 노션에 데이터베이스를 하나 만들고 다음 컬럼을 추가합니다. 컬럼 이름은 정확히 같아야 합니다(`src/lib/notion.ts`의 `NOTION_COLUMNS`가 기준입니다).

   | 컬럼 이름 | 유형 |
   | --- | --- |
   | 제목 | 제목(Title) |
   | 카테고리 | 텍스트 |
   | 출처 | 텍스트 |
   | 발행일 | 날짜 |
   | 원문 링크 | URL |
   | 원문 제목 | 텍스트 |
   | 요약 | 텍스트 |

2. 앱의 `/settings/notion`에서 노션을 연결합니다. OAuth 콜백 주소는 `{APP_URL}/api/notion/callback`입니다.
3. 같은 화면에 저장할 데이터베이스의 URL이나 ID를 입력합니다.
4. 대시보드의 기사 카드에서 'Notion 저장'을 누르면 해당 데이터베이스에 행이 추가됩니다.

노션 액세스 토큰은 `TOKEN_ENCRYPTION_KEY`로 암호화(AES-256-GCM)해 저장합니다.

## 명령어

```bash
npm run dev     # 개발 서버 (http://localhost:3000)
npm run build   # 프로덕션 빌드
npm run start   # 프로덕션 빌드 실행
npm run lint    # ESLint
```

## 폴더 구조

```text
src/
├─ app/
│  ├─ page.tsx               # 로그인 안내 (로그인했으면 /dashboard로 이동)
│  ├─ dashboard/             # 뉴스 가져오기, 카테고리 탭, 카드 목록
│  ├─ settings/notion/       # 노션 연결과 데이터베이스 지정
│  └─ api/notion/            # 노션 OAuth 시작(connect)·콜백(callback)
├─ components/               # 대시보드 UI 컴포넌트
├─ db/                       # Drizzle 스키마와 DB 클라이언트
├─ lib/
│  ├─ collect.ts             # RSS 수집
│  ├─ enrich.ts              # Claude 번역·요약·분류
│  ├─ categories.ts          # 기본 카테고리 생성·초기화
│  ├─ notion.ts              # 노션 OAuth와 저장
│  └─ crypto.ts              # 토큰 암호화
└─ proxy.ts                  # Clerk 인증 (/ 외 모든 경로는 로그인 필요)
drizzle/                     # 데이터베이스 마이그레이션
```

## 문서

- [`PRD.md`](PRD.md) — 제품 요구사항
- [`ui.md`](ui.md) — UI 가이드 (색상, 타이포그래피, 컴포넌트, 접근성)
