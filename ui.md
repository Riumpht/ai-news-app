# UI 가이드: AI 뉴스 수집기

화면을 만들 때 따르는 디자인 기준입니다. 기능 요구사항은 `PRD.md`를 따릅니다. 스타일은 Tailwind CSS 4 유틸리티 클래스로 작성합니다.

## 1. 디자인 원칙

- **읽기 우선**: 제목과 요약이 가장 잘 보여야 합니다. 장식은 최소화합니다.
- **깔끔함**: 넉넉한 여백, 옅은 테두리, 약한 그림자를 씁니다.
- **절제된 색**: 중립색(zinc)을 바탕으로 하고, 강조색(indigo)은 주요 동작과 선택 상태에만 씁니다.
- **일관성**: 같은 역할의 요소는 같은 클래스를 씁니다.

## 2. 색상

라이트·다크 모드를 모두 지원합니다(`prefers-color-scheme`, Tailwind `dark:`).

| 용도 | 라이트 | 다크 |
|---|---|---|
| 페이지 배경 | `bg-zinc-50` | `dark:bg-zinc-950` |
| 카드·헤더 배경 | `bg-white` | `dark:bg-zinc-900` |
| 테두리 | `border-zinc-200` | `dark:border-zinc-800` |
| 제목 | `text-zinc-900` | `dark:text-zinc-50` |
| 본문 | `text-zinc-600` | `dark:text-zinc-300` |
| 보조 정보 | `text-zinc-500` | `dark:text-zinc-400` |
| 강조(버튼) | `bg-indigo-600 text-white` | `dark:bg-indigo-500` |
| 성공 | `text-emerald-700` | `dark:text-emerald-400` |
| 오류 | `text-red-700` | `dark:text-red-400` |

## 3. 타이포그래피

한글 가독성을 위해 한글 글꼴이 포함된 스택을 씁니다. `globals.css`의 `body`에 지정된 Arial은 아래로 교체합니다.

```css
font-family: var(--font-geist-sans), "Pretendard", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif;
```

| 요소 | 클래스 |
|---|---|
| 앱 이름 | `text-xl font-bold tracking-tight` |
| 카드 제목 | `text-lg font-semibold leading-snug` |
| 카드 요약 | `text-sm leading-relaxed` |
| 메타 정보(출처, 날짜) | `text-xs` |
| 버튼·탭 | `text-sm font-medium` |

- 한글 줄바꿈이 어색하지 않도록 제목과 요약에 `break-keep`을 씁니다.

## 4. 간격과 모양

- 콘텐츠 최대 폭: `mx-auto max-w-6xl`
- 좌우 여백: `px-4 sm:px-6`
- 구역 간격: `space-y-6`
- 카드 안쪽 여백: `p-5`, 카드 간격: `gap-5`
- 모서리: 카드 `rounded-xl`, 버튼 `rounded-lg`, 탭·배지 `rounded-full`
- 그림자: 평소 `shadow-sm`, 카드 hover 시 `shadow-md`

## 5. 메인 화면(`/`) 레이아웃

```
┌──────────────────────────────────────────────────────────┐
│ AI 뉴스 수집기                  [뉴스 가져오기]  (사용자) │  헤더
├──────────────────────────────────────────────────────────┤
│ (전체) (LLM·모델) (투자·비즈니스) (정책·규제) … (+ 추가)  │  카테고리
│                                                          │
│ ┌────────────┐  ┌────────────┐  ┌────────────┐           │
│ │ 뉴스 카드  │  │ 뉴스 카드  │  │ 뉴스 카드  │           │  카드 그리드
│ └────────────┘  └────────────┘  └────────────┘           │
└──────────────────────────────────────────────────────────┘
```

### 헤더

- `border-b` 흰색 바, 높이 `h-16`
- 왼쪽: 앱 이름 'AI 뉴스 수집기'
- 오른쪽: '뉴스 가져오기' 버튼, Clerk `UserButton`

### 카드 그리드

- `grid gap-5 sm:grid-cols-2 lg:grid-cols-3`
- 최신순으로 정렬합니다.

## 6. 컴포넌트

### 6.1 카테고리 바

뉴스 카드 목록 바로 위에 둡니다.

- 순서: '전체' → 사용자 카테고리(`sortOrder` 순) → '기타'(카테고리 중 항상 마지막) → **'+ 카테고리 추가'** 버튼(항상 맨 끝)
- 배치: `flex flex-wrap items-center gap-2`. 많아지면 다음 줄로 넘깁니다.
- 선택 상태는 `aria-pressed`로도 알립니다.

| 상태 | 클래스 |
|---|---|
| 공통 | `rounded-full border px-4 py-1.5 text-sm font-medium transition-colors` |
| 선택됨 | `border-indigo-600 bg-indigo-600 text-white` |
| 선택 안 됨 | `border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-100` |
| 추가 버튼 | `border-dashed border-zinc-300 text-zinc-500 hover:border-indigo-500 hover:text-indigo-600` |

### 6.2 카테고리 추가

- '+ 카테고리 추가'를 누르면 버튼 자리가 입력칸으로 바뀝니다(별도 화면 이동 없음).
- `Enter` 또는 '추가'로 저장하고, `Esc` 또는 '취소'로 닫습니다.
- 저장하면 새 탭이 '기타' 바로 앞에 나타납니다.
- 빈 이름은 저장하지 않습니다. 대소문자·띄어쓰기만 다른 이름과 '전체'도 중복으로 봅니다. 중복 이름은 입력칸 아래에 "이미 있는 카테고리입니다."를 보여줍니다.
- 삭제는 카테고리 탭 안의 '×' 버튼으로 합니다. 확인창을 거치며, 그 카테고리의 뉴스는 '기타'로 옮깁니다. '전체'와 '기타'에는 '×'가 없습니다.
- 이름 변경은 `/settings/categories`에서 합니다.

### 6.3 뉴스 카드

```
┌──────────────────────────────┐
│ [카테고리]      출처 · 발행일 │
│ 한국어 제목 (최대 2줄)        │
│ 한국어 요약 (3~4문장)         │
│                              │
│ ──────────────────────────── │
│ 원문 보기 ↗    [Notion 저장]  │
└──────────────────────────────┘
```

- 카드: `flex flex-col gap-3 rounded-xl border border-zinc-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-md`
- 카테고리 배지: `rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700` (다크: `dark:bg-indigo-950 dark:text-indigo-300`)
- 출처 표기: `TechCrunch` / `The Verge`
- 날짜 표기: `2026. 12. 2.` (`ko-KR`). 발행일이 없으면 생략합니다.
- 제목: `line-clamp-2`
- 요약: 자르지 않고 전부 보여줍니다.
- 하단 영역: `mt-auto flex items-center justify-between border-t pt-3` (카드 높이가 달라도 하단 정렬)
- 원문 링크: 새 탭으로 열고 `rel="noopener noreferrer"`를 붙입니다.

**Notion 버튼 상태**

| 상태 | 표시 |
|---|---|
| 저장 전 | 'Notion 저장' (보조 버튼) |
| 저장 중 | '저장 중…', 비활성화 |
| 저장됨 | '저장됨 ✓'(성공색)와 노션 페이지 링크 |
| 실패 | 카드 안에 오류 문구, 다시 시도 가능 |

노션에 연결하지 않았으면 저장을 누를 때 `/settings/notion`으로 안내합니다.

### 6.4 버튼

| 종류 | 클래스 |
|---|---|
| 주요('뉴스 가져오기') | `rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700` |
| 보조('Notion 저장') | `rounded-lg border border-zinc-300 px-3 py-1.5 text-sm font-medium hover:bg-zinc-100` |
| 비활성 | `disabled:cursor-not-allowed disabled:opacity-50` |

## 7. 화면 상태

| 상황 | 표시 |
|---|---|
| 가져오는 중 | 버튼에 스피너와 '가져오는 중…', 버튼 비활성화. 기존 카드는 유지 |
| 첫 로딩 | 카드 모양 스켈레톤 6개(`animate-pulse`) |
| 가져오기 완료 | "새 기사 N개를 추가했습니다." (0개면 "새 기사가 없습니다.") |
| 한 출처 실패 | 카테고리 바 위에 경고: "The Verge 뉴스를 가져오지 못했습니다." |
| 뉴스 없음 | 가운데에 "아직 수집한 뉴스가 없습니다."와 '뉴스 가져오기' 버튼 |
| 선택한 카테고리가 비어 있음 | "이 카테고리에는 뉴스가 없습니다." |

## 8. 반응형

| 화면 폭 | 카드 열 | 비고 |
|---|---|---|
| 640px 미만 | 1열 | 헤더 버튼 크기 축소, 가로 스크롤 없음 |
| 640px 이상 | 2열 | |
| 1024px 이상 | 3열 | |

## 9. 접근성

- 모든 버튼과 링크에 `focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600`을 적용합니다.
- 색만으로 상태를 구분하지 않고 글자나 아이콘을 함께 씁니다.
- 완료·오류 알림은 `role="status"` 또는 `role="alert"`로 읽히게 합니다.
- 카드는 `<article>`, 제목은 `<h2>`로 마크업합니다.
