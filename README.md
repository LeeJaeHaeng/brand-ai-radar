# 브랜드 AI 레이더 — AI 6곳 판정 기록과 월요일 회의 안건

**AI 서비스 6곳의 판정을 매주 기록하고, 발견마다 회의 안건으로 채택·보류하는 판정 기록입니다.** 질문마다 AI 6곳(ChatGPT · 네이버 AI 브리핑 · Claude · Gemini · 구글 AI 개요 · 네이버 AI탭)이 가장 자주 언급한 브랜드(GenRank.com 매주 측정)를 브랜드 공식 사이트의 공개 신호와 나란히 놓고, 다음 주에는 채택한 안건의 숫자 변화부터 보여 줍니다. 쓰는 사람: 프랜차이즈 본사·네트워크 병원 마케터, 월요일 주간 회의 30분 전.

**이번 주 데이터에서 나온 사실** (기준 주 2026-12-20 · 출처 GenRank.com 최근 4주 · 인과는 단정하지 않음)
- **판정 기록 × 공식 사이트**: 교촌치킨·유디치과 모두 AI 6곳 중 **6곳**이 언급했지만, 서버가 직접 읽은 공식 사이트 공개 신호는 kyochon.com **1/4**, udh.co.kr **2/4**, AI 봇 차단은 두 곳 모두 **0/6** → [데이터 결합](#데이터-결합-판정-기록과-공식-사이트-공개-신호)
- **혼자 다른 AI**: "치킨 프랜차이즈 순위 알려줘"에 AI 6곳 중 5곳은 BBQ, **Gemini만 bhc**(다수를 정할 수 있었던 외식 질문 6개 기준 · 다수와 다르다고 틀린 것은 아님) → [업종 판정 지도](https://brand-ai-radar.vercel.app/c/services-restaurant-brands)

**예시: [교촌치킨 리포트](https://brand-ai-radar.vercel.app/b/%EA%B5%90%EC%B4%8C%EC%B9%98%ED%82%A8?site=kyochon.com) 맨 위 "바로 해 볼 것 3가지"** (월요일 회의 전 5분 · 버튼은 복사·검색 링크만 만들고 사이트를 대신 바꾸지 않음)
1. 빠진 질문 2개로 사이트 FAQ 틀 만들기 — JSON-LD 틀 복사(답은 비워 두고 사실만 채움)
2. ChatGPT가 인용한 출처(jumpo.shop)에서 교촌치킨 정보가 맞는지 확인 — 빠진 질문 2개
3. 네이버 AI 브리핑이 인용한 출처(blog.naver.com)에서 확인 — 같은 주 외식 답변 8개 중 7개가 포털 인용(ChatGPT는 0/8)

→ 고른 것을 회의 안건으로 **채택·보류**하면, 다음 주에 같은 숫자(예: 공백 11칸)를 다시 비교합니다.

**같은 리포트의 교차표 근거** (기준 주 2026-12-20 · 판정 기록 = 같은 경쟁 구도 질문 3개 · 봇 판정 = kyochon.com/robots.txt를 서버가 직접 읽음 · 출처 유형 = 같은 주 외식 답변 수 기준)

| AI | 교촌치킨 언급 질문 · 가장 자주 언급된 칸 | 답을 만들 때 페이지를 읽는 봇 | 가장 많이 인용한 출처 유형 |
| --- | --- | --- | --- |
| ChatGPT | 1/3 · 0/3 | OAI-SearchBot·ChatGPT-User 허용 | 공공 2/8 |
| 네이버 AI 브리핑 | 1/3 · 0/3 | Yeti 허용 | 포털 7/8 |
| Claude | 2/3 · 0/3 | Claude-SearchBot·Claude-User 허용 | 언론 7/8 |
| Gemini | 1/3 · 0/3 | Googlebot·Google-Extended 허용 | 언론 5/8 |
| 구글 AI 개요 | 1/3 · 0/3 | Googlebot 허용 | 포털 5/8 |
| 네이버 AI탭 | 1/3 · 0/3 | Yeti 허용 | 포털 3/8 |

봇은 6곳 모두 허용인데 가장 자주 언급된 칸은 0/3 — 막힌 곳이 아니라 **인용 출처 쪽을 먼저 확인**하라는 근거로 씁니다(인과는 단정하지 않음).

> 데이터 출처: [GenRank.com](https://www.genrank.com) — AI 서비스의 브랜드 추천을 매주 측정한 한국어 지수(API v2).
> AI 추천 순위·언급은 품질이나 판매 순위가 아닙니다. 협찬·광고 없음.

- **써 보기**: https://brand-ai-radar.vercel.app (예: [교촌치킨](https://brand-ai-radar.vercel.app/b/%EA%B5%90%EC%B4%8C%EC%B9%98%ED%82%A8), [유디치과](https://brand-ai-radar.vercel.app/b/%EC%9C%A0%EB%94%94%EC%B9%98%EA%B3%BC), 질문 하나: [햄버거 프랜차이즈 중에 어디가 제일 맛있어?](https://brand-ai-radar.vercel.app/q/restaurant-brands-best-general-3))
- **시연 영상**: https://www.youtube.com/watch?v=VoLmSfKD9BE

## 실행 (3줄)

```bash
npm install
cp .env.example .env.local   # GENRANK_API_KEY=grk_…(필수, 저장소에 넣지 않음) · SITE_URL=https://…
npm run dev                  # http://localhost:3000 — 판정 규칙 단위 테스트는 npm test (25개)
```

키 없이 기록해 둔 응답으로 돌리려면 `GENRANK_FIXTURES=<폴더> npm run dev` (아래 [키 없이 화면 개발하기](#키-없이-화면-개발하기-응답-기록재생)).

근거 바로 가기: [모바일 390px 화면](#모바일-390px-화면) · [API 경로](#genrankcom-api-호출) · [느린 응답 안내](#안정성) · [데이터 결합](#데이터-결합-판정-기록과-공식-사이트-공개-신호) · [디자인 토큰](#디자인-토큰) · [핵심 흐름](#핵심-흐름-판정-기록에서-회의-안건-다음-주-비교까지) · [누가, 언제](#누가-언제-여나) · [주소 체계](#주소-체계-검색-노출)

## 모바일 390px 화면

390px 휴대전화(터치)에서 찍은 실제 화면 8장 · 모든 화면 가로 넘침 없음을 자동 측정(`scrollWidth == clientWidth`: 390 = 390, 1280px도 1280 = 1280) · 판정 기록 표만 질문 칸을 고정(`position: sticky`)하고 옆으로 밀어 봄 · 검색창·버튼 세로 쌓기, 채택·보류 버튼 높이 40px 이상.

| ① 첫 화면 | ② 최근 4주 사실 · 판정 기록 × 공식 사이트 | ③ 업종 판정 지도 | ④ 예시 카드 |
| --- | --- | --- | --- |
| <img src="docs/mobile-home.png" width="180"> | <img src="docs/mobile-facts.png" width="180"> | <img src="docs/mobile-category.png" width="180"> | <img src="docs/mobile-samples.png" width="180"> |
| **⑤ 이번 주 발견** | **⑥ 회의 안건** (채택·보류 버튼이 글 아래로, 누르는 높이 40px 이상) | **⑦ 판정 기록** (질문 칸 고정, 옆으로 밀기) | **⑧ 사이트 교차표** |
| <img src="docs/mobile-report.png" width="180"> | <img src="docs/mobile-agenda.png" width="180"> | <img src="docs/mobile-ledger.png" width="180"> | <img src="docs/mobile-cross.png" width="180"> |

**캡처에 보이는 글꼴·여백·배치를 값으로** (`app/globals.css` 그대로)

| 항목 | 넓은 화면 | 390px 휴대전화 (`@media (max-width:640px)`) |
| --- | --- | --- |
| 글꼴 | `"Pretendard", "Malgun Gothic", system-ui` · 웹 글꼴을 내려받지 않음(첫 화면 가볍게) · 줄 간격 1.6 | 같음 |
| 글자 크기·굵기 | 제목 28px · 소제목 20px · 본문 16px · 사실 문장 17px · 보조 14/13px · 숫자 카드 22~28px 굵게 · 버튼·강조 700 | 제목 24px · 사실 문장 16px · 숫자 카드 19px · 판정 기록 표 13px |
| 여백 | 본문 최대 폭 1080px · 바깥 24/20px · 카드 안쪽 18×20px · 카드 사이 16px · 사실 카드 안쪽 12×14px | 바깥 16/12px · 카드 사이 그대로 |
| 배치 | 사실 카드·예시 카드 2열, 맞혀 보기 3열, 지표 3열 | 사실 카드·예시 카드·맞혀 보기·리포트 지표 카드 1열로 쌓음(예시 카드 안 숫자 3칸은 그대로) · 검색창 위·버튼 아래 · 채택·보류 버튼 높이 40px 이상 반씩 · 판정 기록 표만 옆으로 밀기(질문 칸 128px 고정) |
| 모양 | 모서리 카드 12px · 입력·버튼 10px · 태그 999px · 선 1px `#e2e7ee` | 같음 |
| 색 | 글자 `#16202c` · 보조 `#5d6b7a` · 바탕 `#f7f9fb` · 행동 `#2457d6` · 공백·다수와 다른 AI `#c2410c` · 언급·채택 `#15803d` | 같음 |
| 꾸밈 | 그림자·유리 효과·네온·보라→파랑 그라데이션·장식 그림 없음(기호는 ☆·→·✓ 같은 글자만). 흰 카드 + 1px 선이 기본이고, 위에서 아래로 같은 계열 옅은 색→흰색으로 바뀌는 바탕 4곳(사실 `#fff8f1`, 맞혀 보기 `#f3f6ff`, 이번 주 발견 `#f5f8ff`, 바로 해 볼 것 `#fffaf2`) | 같음 |

## GenRank.com API 호출

서버에서만 호출합니다(v2, `lib/genrank.js`).

| GenRank.com API 경로 | 쓰는 곳 | 리포트 1장당 |
| --- | --- | --- |
| `GET /api/v2/entities/{slug}/overview` | 브랜드 정보·업종·함께 언급된 브랜드(`co_mentions`)·사이트(`entity.site`) | 1건 |
| `GET /api/v2/categories/{key}/matrix?pin={id}&limit=15` | ① 진단: AI별 언급률·가중치, 업종 상위 브랜드 | 1건 |
| `GET /api/v2/categories/{key}/questions?limit=200` | 업종 질문 목록(활성·국가 지수 질문 최대 20개) | 1건 |
| `GET /api/v2/categories/{key}/citations?limit=20` | AI별 인용 출처·출처 유형·답변 수(인용 쏠림, 교차표) | 1건 |
| `GET /api/v2/questions/results?slugs=…` | 질문 × AI 최근 4주 기록(`cells_4w`) → 판정 기록·공백·회의 안건 | 1건(질문 최대 20개 묶음) |
| `GET /api/v2/entities/search?q=…` (주소를 넣으면 `domain=…`) | 첫 화면 검색 | 검색 1번당 1건 |
| `GET /api/v2/questions/results?slugs={질문}` | 질문 페이지 `/q/[slug]`와 그 공유 그림 | 질문 1개당 1건 |

- **캐시 6시간**(`next: { revalidate: 21600 }`) — 한국 지수는 매주 일요일 갱신이라, 같은 브랜드는 6시간 동안 다시 호출하지 않습니다.
- **타임아웃 12초**(`AbortSignal.timeout`) — 넘기면 끊고 화면에 "GenRank.com 응답이 12초 안에 오지 않아 멈췄어요. 1~2분 뒤 다시 열어 주세요."를 보여 줍니다. 오류별 안내: 429(오늘 한도 소진) · 504(응답 지연) · 502(연결 실패) · 404/410(없는 브랜드·질문 → 404 화면).
- **GenRank.com 밖 호출**: 브랜드 공식 사이트 4건(`/robots.txt`, `/sitemap.xml`, `/llms.txt`, `/`) — 읽기만, 6초 타임아웃, 6시간 캐시(`lib/sitecheck.js`).

## 안정성

- **느린 응답 안내**(`app/slow.jsx`, `app/b/[slug]/loading.jsx`, `app/q/[slug]/loading.jsx`): 첫 계산 동안 ① 무엇을 기다리는지(위 API 경로를 단계별로) ② 기다린 시간(초) ③ 기다린 시간에 따라 안내 문구를 바꿔 보여 줍니다(화면 문구 그대로): 0~3초 "보통 5~10초 걸려요. 한 번 계산한 브랜드는 6시간 동안 바로 열려요." → 4초부터 "처음 여는 브랜드라 GenRank.com 답변 기록을 모으는 중이에요. 새로고침하지 말고 조금만 기다려 주세요." → 12초부터 "평소보다 오래 걸리고 있어요. GenRank.com 호출 하나가 12초를 넘기면 끊고 안내 화면을 보여 드려요 — 1~2분 뒤 다시 열어 주세요."
- **계산 시각 표시**: 리포트 머리에 "이 화면은 ○시 ○분에 계산 · 6시간마다 다시 계산", 사이트 교차표에 "확인 시각"을 적습니다.
- **실패해도 다른 부분은 열림**: 브랜드 사이트를 읽지 못하면 교차표만 "열리지 않았어요"로 표시하고 나머지 리포트는 그대로 보여 줍니다. 첫 화면 예시 카드는 계산에 실패한 브랜드만 빼고 보여 줍니다.
- **테스트**: `npm test` — 판정 기록·공백·인용 쏠림·교차표·robots 해석·주소 검증·회의 안건 Markdown·혼자 다른 AI·업종 판정 지도·맞혀 보기 채점 25개.
- **키 보호**: API 키는 서버 환경변수로만 쓰고 브라우저로 보내지 않습니다. 사용자가 넣는 사이트 주소는 공개 도메인만 받습니다(IP·localhost 거절).

## 데이터 결합: 판정 기록과 공식 사이트 공개 신호

`lib/sitecheck.js`가 브랜드 공식 사이트를 직접 읽습니다(요청 4건, 읽기만, 6시간 캐시, 확인 시각 표시).
주소는 GenRank.com에 등록된 것을 먼저 쓰고, 없으면 사용자가 넣은 주소(`?site=`, 공개 도메인만 — IP·localhost 거절)를 씁니다.

| 신호 | 읽는 곳 | "없음"으로 보는 경우 |
| --- | --- | --- |
| robots.txt | `/robots.txt` → AI별 봇의 허용/일부 경로 제외/차단 | 404, 또는 파일 대신 HTML 페이지 |
| 사이트맵 | `/sitemap.xml`의 `<urlset>`·`<sitemapindex>`, robots.txt의 `Sitemap:` 줄 | 둘 다 없음 |
| 구조화 데이터 | 첫 화면 `<script type="application/ld+json">`의 `@type`(`@graph` 포함) | 없음 |
| llms.txt | `/llms.txt` | 404 또는 HTML(예: 교촌치킨 사이트는 200이지만 "페이지를 찾을 수 없습니다" HTML → 없음) |

**교차표** (`crossTable()`): AI 6곳마다 ① 판정 기록(우리가 언급된 질문 수 · 가장 자주 언급된 칸) ② 그 AI가 답을 만들 때 페이지를 읽는 봇의 robots 판정(각 회사 공개 문서 기준: ChatGPT = OAI-SearchBot·ChatGPT-User, Claude = Claude-SearchBot·Claude-User, 구글 AI 개요·Gemini = Googlebot·Google-Extended, 네이버 = Yeti) ③ 그 AI가 같은 주 이 업종 답변에서 가장 많이 인용한 출처 유형(답변 수 분모)을 한 줄에 놓습니다. 사이트 설정과 언급 사이의 인과는 단정하지 않고, 회의에서 확인할 곳을 고르는 용도로만 씁니다.

**리포트의 교차표**(교촌치킨: 사이트맵이 안 보이고, llms.txt 주소는 HTML 페이지를 돌려줌) — 같은 결합이 첫 화면 사실 카드에는 브랜드 한 줄씩(AI 몇 곳 언급 · 공개 신호 n/4 · 봇이 막힌 AI n/6)으로 나옵니다.

<img src="docs/report-cross.png" width="720">

## 디자인 토큰

이미지를 보지 않아도 확인할 수 있게 규칙을 글로 적습니다. 같은 내용이 모든 페이지 하단 "이 화면의 디자인 규칙"에도 있습니다(`app/layout.jsx`).

- **색 토큰**(`app/globals.css` 첫 줄 `:root`): 글자 `--ink #16202c`, 보조 글자 `--muted #5d6b7a`, 선 `--line #e2e7ee`, 바탕 `--bg #f7f9fb`, 행동·링크 `--accent #2457d6`, 공백·차단 `--gap #c2410c`(옅은 바탕 `#fff1eb`), 언급·허용·채택 `--good #15803d`(옅은 바탕 `#eefaf2`). 판정 기록에서 초록 칸 `#dcfce7` = 우리 브랜드가 가장 자주 언급, 노란 칸 `#fef9c3` = 우리도 함께 언급. 색은 이 뜻일 때만 씁니다.
- **간격·모양**: 카드 안쪽 18×20px, 카드 사이 16px, 모서리 12px(카드)·10px(입력·버튼)·999px(태그). 숫자는 늘 분수(예: `0/18칸`, `7/8`)로 분모를 함께 씁니다.
- **390px 휴대전화**(`@media (max-width:640px)`): 지표 카드 1열, 검색창·버튼 세로 쌓기, 사이트 신호 4칸 → 2열. 회의 안건의 채택·보류 버튼은 글 아래로 내려가 한 줄을 반씩 차지하고(누르는 높이 40px 이상), 복사·내려받기 버튼은 한 줄씩 꽉 차게.
- **판정 기록 표(휴대전화)**: AI 6곳 열을 줄이지 않고 표만 옆으로 밀어 봅니다. 첫 열(질문)은 `position: sticky`로 고정, 표 위에 "옆으로 밀면 AI 6곳을 모두 볼 수 있어요" 안내. 페이지 자체는 가로로 넘치지 않음을 headless Chrome으로 자동 측정했습니다(`scrollWidth == clientWidth`, 390px·1280px, `video-build/shot.mjs`).
- **공유 그림**: 리포트(`/b/…`)와 질문(`/q/…`) 주소마다 `og:image`를 만듭니다.

## 핵심 흐름: 판정 기록에서 회의 안건, 다음 주 비교까지

1. **안건 후보 자동 생성** (`buildAgenda()`): 경쟁사 독점 질문, AI 의견이 갈린 질문, 인용 쏠림, 빈칸의 브랜드, 사이트 신호(막힌 AI 봇·안 보이는 사이트맵), 바로 해 볼 것을 "결정할 일" 한 줄씩으로 바꿉니다. 각 안건에 근거(분모·기준 주·출처)와 **다음 주에 다시 볼 숫자**를 붙입니다.
2. **채택·보류·담당** (`app/agenda.jsx`): 안건마다 채택/보류를 누르고, 채택한 안건에 담당을 적습니다.
3. **회의록으로** (`agendaMarkdown()`): 채택·보류·미정으로 나눈 Markdown을 복사하거나 `.md`로 내려받아 메신저·노션·문서에 붙입니다.
4. **다음 주 비교** (`compareMetric()`): 결정은 브라우저(localStorage)에만 저장합니다. 기준 주가 바뀐 뒤 다시 열면 "지난 회의에서 채택한 안건 N개 — 이번 주 숫자"(예: `0/3 → 1/3 ▲`)를 맨 위에 보여 줍니다. 분모가 달라지면 방향을 단정하지 않습니다.

| 회의 안건(2개 채택·1개 보류) | 다음 주에 다시 열면 |
| --- | --- |
| <img src="docs/report-agenda.png" width="420"> | <img src="docs/report-agenda-since.png" width="420"> |

## 누가, 언제 여나

- **누가**: 프랜차이즈 본사·네트워크 병원의 마케팅 담당자(매장 수십~수백 곳, AI 검색 담당이 따로 없는 팀).
- **언제**: GenRank.com 지수가 갱신된 다음 날인 **월요일 주간 회의 전**. 회의에서 "AI 검색에서 우리는?"이 나오는데, AI 6곳에 업종 질문을 수십 번씩 직접 던져 볼 수는 없습니다.
- **무엇을 들고 가나**: 판정 기록 한 장(질문 × AI 칸마다 가장 자주 언급된 브랜드), 이번 주 발견 3~6줄, 바로 해 볼 것 3가지. 회의가 끝나면 ☆로 저장해 두면 다음 월요일에 지난주 대비 변화가 먼저 보입니다.
- GenRank.com 순위표는 업종 전체의 순서를 보여 줄 뿐, "우리 브랜드는 어느 질문, 어느 AI에서 빠지고, 그 칸에서 AI가 누구를 골랐는지"는 알려 주지 않습니다.

## 주소 체계 (검색 노출)

| 주소 | 무엇 | 메타데이터(`generateMetadata`) | 공유 그림(`opengraph-image.jsx`) | sitemap |
| --- | --- | --- | --- | --- |
| `/b/[브랜드]` 예: [/b/교촌치킨](https://brand-ai-radar.vercel.app/b/%EA%B5%90%EC%B4%8C%EC%B9%98%ED%82%A8) | 브랜드 1곳의 판정 기록·회의 안건·사이트 교차표 | 브랜드별 제목·설명(언급 AI·공백 칸)·canonical·og·twitter | 언급한 AI·4주 언급·공백 칸 | 업종 1위 브랜드 20곳 |
| `/c/[업종]` 예: [/c/services-restaurant-brands](https://brand-ai-radar.vercel.app/c/services-restaurant-brands) | 업종 질문 전체의 AI 6곳 판정 지도·혼자 다른 AI | 업종별 제목·설명(만장일치·갈림·다수와 다른 AI)·canonical·og·twitter | 만장일치·갈림·가장 많은 칸·다수와 다른 AI | 예시 업종 2곳 |
| `/g/[질문]` 예: [/g/restaurant-brands-best-general](https://brand-ai-radar.vercel.app/g/restaurant-brands-best-general) | 먼저 맞혀 보기(정답은 공개 버튼 뒤) | 질문별 제목·설명(정답 없음)·canonical·og·twitter | 사이트 공통 그림(정답이 새지 않게) | 예시 업종 질문 최대 20개씩 |
| `/q/[질문]` 예: [/q/restaurant-brands-best-general-3](https://brand-ai-radar.vercel.app/q/restaurant-brands-best-general-3) | 질문 1개의 AI별 상위 5곳 | 질문별 제목·설명(만장일치·갈림)·canonical·og·twitter | 만장일치·갈림·가장 많은 AI에 오른 브랜드 | 예시 업종 질문 최대 20개씩 |

세 주소는 서로 이어집니다: 리포트 머리 → 업종 판정 지도, 판정표의 질문 → `/q`, 질문 페이지 → 업종 판정 지도, 업종 지도의 브랜드 → 리포트.

## 놀라운 사실: 혼자 다른 AI (`dissent()`)

질문마다 AI별로 가장 자주 언급한 브랜드를 정하고, 그중 과반이 꼽은 브랜드를 "다수"로 봅니다(과반이 없으면 세지 않음).
① 다섯 곳이 같은 브랜드를 꼽았는데 **한 곳만 다른 브랜드를 꼽은 질문**, ② AI마다 **다수와 다른 답을 한 비율**을 셉니다.
예) 외식 프랜차이즈(기준 주 2026-12-20): "치킨 프랜차이즈 순위 알려줘"에서 AI 6곳 중 5곳이 BBQ를 가장 자주 언급했는데 **Gemini만 bhc**, "떡볶이 프랜차이즈 추천해 줘"에서는 **ChatGPT만 신전떡볶이**.
과반이 정해진 질문 6개 중 **네이버 AI탭은 3개(50%)에서 다수와 다른 브랜드**를 가장 자주 언급했고, 구글 AI 개요는 0개였습니다.
같은 업종 질문이라도 어느 AI에서 확인하느냐에 따라 "업계 1위"가 달라진다는 뜻이라, 리포트의 이번 주 발견·회의 안건(우리 브랜드가 걸린 경우)과 업종 판정 지도에 넣었습니다. 다수와 다르다는 것은 틀렸다는 뜻이 아니라고 화면에 함께 적습니다.

## GenRank 데이터의 새 쓰임 — 순위표를 "판정 기록"으로

GenRank.com은 업종별 **순위표**입니다. 브랜드 AI 레이더는 같은 응답을 **질문 × AI 칸의 판정 기록**으로 다시 엮고, 일반 검색으로는 알 수 없는 사실을 자동으로 뽑습니다.

1. **판정 기록** (`verdicts()`): `questions/results`의 `cells_4w`에서 칸마다 *그 AI가 최근 4주 가장 자주 언급한 브랜드*를 적고, 질문마다 **만장일치 / 갈림(브랜드 N곳)** 을 판정합니다. 예) 교촌치킨: 같은 경쟁 구도 질문 3개에서 AI가 브랜드를 언급한 18칸 중 교촌치킨이 가장 자주 언급된 칸은 0칸, 버거킹 6칸·BBQ 5칸.
2. **경쟁사 독점 질문**: 경쟁사 한 곳이 측정된 AI 전부에서 언급됐는데 우리는 절반 이상에서 빠진 질문. 예) "햄버거 프랜차이즈 중에 어디가 제일 맛있어?" — 버거킹이 AI 6곳 모두에서 언급, 교촌치킨은 6곳 모두 빠짐.
3. **AI 의견이 가장 갈린 질문**: AI마다 가장 자주 언급한 브랜드가 3곳 이상으로 나뉜 질문 — 정답이 정해지지 않아 움직일 여지가 있는 자리.
4. **인용 쏠림** (`citeLean()`): `citations.types[].by_model`과 `citations.answers`(AI별 답변 수)로, 같은 주 같은 업종 질문에 답하면서 AI마다 어떤 출처 유형을 인용했는지 비교합니다. 예) 외식 프랜차이즈: 네이버 AI 브리핑은 답변 8개 중 7개에서 포털(blog.naver.com 등)을 인용, ChatGPT는 8개 중 0개 — 어느 AI에서 빠졌느냐에 따라 확인할 곳이 다릅니다.
5. **빈칸 → 그 칸의 브랜드 → 확인할 곳**: 우리가 빠진 칸마다 그 칸에서 언급된 브랜드를 붙이고, 공백이 많은 AI가 인용한 출처(`citations.by_model`)와 사이트의 AI 봇 설정(`entity.site.reading`)을 "바로 해 볼 것" 버튼으로 잇습니다.
6. **부풀리지 않기**: `co_mentions`로 같은 경쟁 구도의 질문만 셉니다. 치킨 브랜드에 섞여 온 피자·떡볶이 질문은 표 아래에 흐리게 따로 보여 줍니다. 모든 숫자는 분모(칸 수·답변 수·질문 횟수)와 기준 주를 함께 씁니다.

## 화면

**첫 화면** — 한 문장 → 검색(맨 위) → 바로 열어 보기 → 판정 기록·회의 안건·다음 주 비교 한 줄 → 최근 4주 사실(혼자 다른 AI · 판정 기록 × 공식 사이트) → 실제 데이터 카드 → 맞혀 보기 입구

<img src="docs/desktop-home.png" width="720">

**업종 판정 지도 `/c/[업종]`** — 업종 질문 전체의 AI 6곳 판정, 혼자 다른 AI(노란 칸), AI별 다수와 다른 비율

<img src="docs/category.png" width="720">

**이번 주 발견** — 빠진 칸에서 가장 자주 언급된 브랜드, 경쟁사 독점 질문, AI 의견이 가장 갈린 질문, 인용 쏠림, 가장 강한 질문(모두 분모·기준 주·출처 표시)

<img src="docs/report-findings.png" width="720">

**바로 해 볼 것 3가지** — 리포트 위쪽에 버튼으로: FAQ 틀 복사(답은 비워 둠), AI별 인용 출처에서 우리 브랜드 검색, 막힌 봇의 robots.txt 허용 줄 복사

<img src="docs/report-quick.png" width="720">

**AI 6곳의 판정 기록** — 칸마다 그 AI가 가장 자주 언급한 브랜드(초록 = 우리, 노랑 = 우리도 함께 언급), 오른쪽 끝에 만장일치/갈림

<img src="docs/report-ledger.png" width="720">

**질문별 페이지 `/q/[질문]`** — 질문 하나에 대해 AI 6곳이 가장 자주 언급한 상위 5곳, 가장 많은 AI에 이름이 오른 브랜드. 리포트·판정표의 질문을 누르면 열립니다(검색엔진용 개별 주소, sitemap 포함).

<img src="docs/question.png" width="720">

**공유 그림** — 질문 주소(`/q/…`)마다 만드는 og:image

<img src="docs/og-question.png" width="480">

## 리포트 구성

| 화면 | 보여 주는 것 | GenRank API |
| --- | --- | --- |
| 판정 기록 | 질문 × AI 칸마다 가장 자주 언급된 브랜드, 만장일치/갈림, 경쟁사 독점 질문, 인용 쏠림 | `questions/results` (`cells_4w`), `categories/{key}/citations` (`types`, `answers`) |
| 질문 페이지 `/q/[slug]` | AI별 가장 자주 언급한 상위 5곳, 가장 많은 AI에 오른 브랜드 | `questions/results?slugs=` (호출 1건) |
| ① 진단 | 언급한 AI 수, 최근 4주 언급/질문 횟수, AI별 언급률(가중치 함께), 같은 업종 상위 브랜드 | `entities/{slug}/overview`, `categories/{key}/matrix` |
| ② 공백 | 질문 × AI 표: ● 언급(횟수·평균 위치) / ○ 4주 동안 언급 없음 + **그 칸에서 언급된 다른 브랜드** | `categories/{key}/questions`, `questions/results` |
| ③ 점검 | 검색·AI 봇 차단 여부, 사이트맵, 브랜드 사이트 인용, **공백이 많은 AI가 이 업종에서 자주 인용한 출처** | `entity.site`, `categories/{key}/citations` |

판정 규칙은 [`lib/analyze.js`](lib/analyze.js)에 모여 있고 단위 테스트가 있습니다.

- **업종 선택**: 브랜드가 여러 업종에 걸쳐 있으면 가장 세부적인 업종(level이 깊은 것)을 먼저 고릅니다. 상위 업종은 하위 업종 질문을 모두 묶어 와서 공백이 부풀려지기 때문입니다.
- **경쟁 구도 밖 질문 분리**: 그 질문에서 이 브랜드도, 평소 함께 언급되던 브랜드(`co_mentions`)도 한 번도 나오지 않았다면 공백 수에서 따로 빼고 표 아래쪽에 흐리게 보여 줍니다. 함께 언급 기록이 없으면 모두 세고, 그 사실을 화면에 적습니다.
- **표현 원칙**: 공백은 "최근 4주 언급되지 않았어요"까지만 사실로 적고, 권고는 "확인해 보세요"로 씁니다. 인용 출처와 언급 사이의 인과는 확인된 것이 아니라고 함께 적습니다. AI별 순위라는 말은 쓰지 않습니다(GenRank가 주는 것은 언급 횟수·언급률·평균 위치).

## 그 밖의 기능

- **첫 화면 실제 진단 예시**: 업종이 다른 브랜드 2곳(교촌치킨·유디치과)을 이번 주 데이터로 계산해 근거 문장과 함께 보여 줍니다(6시간마다 갱신).
- **주소별 메타데이터·공유 그림**: `/b/[브랜드]`와 `/q/[질문]` 모두 `generateMetadata`로 주소마다 다른 제목·설명·canonical·`og:title`·`twitter:card`를 만들고, `opengraph-image.jsx`로 주소마다 다른 `og:image`(리포트: 언급한 AI·4주 언급·공백 칸 / 질문: 만장일치·갈림·가장 많은 AI에 오른 브랜드)를 만듭니다.
- **판정 기록·이번 주 발견·바로 해 볼 것**: `lib/analyze.js`의 `verdicts()`, `citeLean()`, `questionBoard()`, `findings()`, `faqDraft()`, `robotsAllow()` — 순수 함수라 테스트로 확인해요(`test/analyze.test.mjs`, 25개).
- **관심 브랜드**: `app/watch.jsx` — 서버로 아무것도 보내지 않고 `localStorage`에만 저장합니다.
- **모바일**: 390px 화면에서 가로 넘침 없음을 확인했고, 공백 표는 질문 칸을 고정한 채 옆으로 밀어 봅니다.

## 디자인 원칙

- **색은 뜻이 있을 때만**: 공백(주황 `--gap`), 언급(초록 배경), 링크·행동(파랑 `--accent`). 토큰은 `app/globals.css` 첫 줄 `:root`에 모았어요.
- **숫자는 분수로**: "27/192"처럼 분모를 늘 같이 보여 줘서, 비율만 보고 과장되게 읽히지 않게 했어요.
- **모바일 먼저 확인**: 390px에서 가로 넘침 없음을 브라우저 자동 측정으로 확인했고(`scrollWidth == clientWidth`), 공백 표만 의도적으로 옆으로 밀어 보게 했어요(질문 칸 `position: sticky`).
- **말투**: 단정하지 않아요. 인과가 확인되지 않은 건 "확인되지 않았어요"라고 적고, AI 추천을 품질·판매 순위처럼 쓰지 않아요.

## 먼저 맞혀 보기: 판정 기록을 여는 입구

판정 기록을 처음 여는 사람을 위한 입구입니다(중심 기능이 아님). 마케터는 "AI가 우리 업종 질문에 누구를 꼽을지" 이미 감으로 알고 있다고 생각합니다. 이 화면은 데이터를 먼저 보여 주지 않고, **그 감과 AI의 실제 답 사이의 차이**를 잽니다.

1. 질문 하나("치킨 프랜차이즈 순위 알려줘")를 보고 AI 6곳마다 가장 자주 언급했을 브랜드를 고릅니다(보기는 가나다순, 목표 30초, "남은 칸 모두 ○○" 버튼).
2. **정답 공개**를 누르면 그때 처음 정답을 불러와 칸마다 ✓/✗를 매깁니다. 예) 모두 BBQ로 고르면 6칸 중 5칸 — **Gemini만 bhc**.
3. **예상과 다른 칸이 회의 안건**이 됩니다. 채택·보류를 고르고 회의 안건 Markdown을 복사합니다.

| ① 고르기 | ② 공개·채점 → 틀린 칸 채택 | ③ 회의 안건 복사 |
| --- | --- | --- |
| <img src="docs/guess.png" width="260"> | <img src="docs/guess-result.png" width="260"> | <img src="docs/guess-md.png" width="260"> |

- **답이 새지 않게**: 문제 페이지의 HTML·메타데이터·공유 그림에는 AI별 정답이 없습니다. 정답은 공개 버튼을 누를 때 `/api/guess/[질문]`에서 처음 받습니다(같은 `questions/results` 응답·6시간 캐시라 API 호출은 늘지 않음).
- **정직한 분모**: 1위가 언급 수·평균 순위까지 같은 칸(동률)이나 언급이 없는 칸은 맞힘 분모에서 빼고 화면에 따로 적습니다. 기준 주·최근 4주·출처를 결과 옆에 붙입니다.
- **입구일 뿐**: 첫 화면의 중심은 판정 기록 → 회의 안건 → 다음 주 비교이고, 맞혀 보기는 첫 화면 맨 아래(사실 카드·실제 데이터 카드 다음)의 입구 카드(문제 3개)와 질문·업종 페이지의 링크로 들어갑니다. 아래 사실 카드에 답이 나오는 질문은 문제에서 뺍니다.
- 코드: `lib/guess.js`(`guessSetup`·`guessKey`·`scoreGuess`·`guessMarkdown`, 순수 함수·테스트), `app/guess.jsx`, `app/g/[slug]/page.jsx`, `app/api/guess/[slug]/route.js`

## 키 없이 화면 개발하기 (응답 기록/재생)

```bash
GENRANK_API_KEY=... node scripts/record.mjs <브랜드 slug>          # fixtures/ 에 응답 기록
GENRANK_FIXTURES=$PWD/fixtures npm run dev                          # 기록으로 화면 재생
```

`scripts/record.py`는 node 없이 같은 요청·같은 파일 이름으로 기록합니다(기본 위치는 이 폴더 바깥 `../../fixtures-private`, 세 번째 인자로 바꿀 수 있음).
**기록한 응답(`fixtures/`)은 저장소에 올리지 않습니다** — GenRank 데이터 재배포 금지.

## 구조

```
app/
  page.jsx            첫 화면(검색 맨 위 + 흐름 한 줄 + 사실 카드: 혼자 다른 AI · 판정 기록 × 공식 사이트 + 실제 데이터 카드 + 맞혀 보기 입구)
  watch.jsx           관심 브랜드 저장·지난주 대비 변화(클라이언트)
  actions.jsx         복사·공유 버튼(클라이언트)
  opengraph-image.jsx 공유 그림(첫 화면·리포트별)
  search/page.jsx     브랜드 검색 결과
  b/[slug]/page.jsx   리포트: 이번 주 발견·바로 해 볼 것·판정 기록·진단·공백·점검
  b/[slug]/loading.jsx 처음 계산할 때의 안내(무엇을 불러오는지, 얼마나 걸리는지)
  q/[slug]/page.jsx   질문 하나의 판정(AI별 가장 자주 언급한 상위 5곳)
  q/[slug]/opengraph-image.jsx 질문별 공유 그림
  g/[slug]/page.jsx   먼저 맞혀 보기(문제) · guess.jsx 고르기·채점·틀린 칸 → 회의 안건 · api/guess/[slug]/route.js 정답(공개 뒤)
  c/[key]/page.jsx    업종 판정 지도(혼자 다른 AI) · c/[key]/opengraph-image.jsx · c/[key]/loading.jsx
  agenda.jsx          회의 안건: 채택·보류·담당, Markdown 복사·내려받기, 다음 주 비교, 첫 화면 '지난 회의 안건'(클라이언트)
  slow.jsx            느린 응답 안내(기다린 초·단계·안내 문구, 클라이언트)
  q/[slug]/loading.jsx 질문 페이지 느린 응답 안내
  sitemap.js robots.js
lib/
  genrank.js          API 호출·캐시·기록/재생, GenRank.com 링크
  analyze.js          진단·공백·판정 기록·인용 쏠림·교차표·회의 안건 후보·점검 판정
  sitecheck.js        브랜드 사이트 공개 신호 읽기(robots·사이트맵·JSON-LD·llms.txt)
  agenda.js           회의 안건 Markdown·지난주 비교(순수 함수, 브라우저에서도 씀)
  category.js         업종 판정 지도 1장에 필요한 호출 묶음(2건)
  guess.js            맞혀 보기 문제·정답·채점·회의 안건 Markdown(순수 함수) · question.js 질문 1개 호출
  report.js           리포트 1장에 필요한 호출 묶음
  summary.js          카드·공유 그림·저장용 요약
  og.js               공유 그림용 한국어 글꼴(Noto Sans KR, 필요한 글자만)
test/analyze.test.mjs
```

Next.js 16 (App Router) · React 19 · 외부 라이브러리 없음.
