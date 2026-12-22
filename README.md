# 브랜드 AI 레이더 — 월요일 회의 전 AI 6곳의 판정 기록

**월요일 오전 9시, 주간 회의 30분 전.** 프랜차이즈 본사·네트워크 병원 마케터가 "지난주 AI 검색에서 우리는 어땠어?"라는 질문에 답할 한 장을 만듭니다.
AI 서비스 6곳(ChatGPT · 네이버 AI 브리핑 · Claude · Gemini · 구글 AI 개요 · 네이버 AI탭)이 업종 질문마다 **어떤 브랜드를 가장 자주 언급했는지(판정 기록)**,
경쟁사 한 곳이 AI 전부를 가져간 질문, AI마다 다르게 인용하는 출처, 회의 전에 5분이면 해 볼 일을 보여 줍니다.

> 데이터 출처: [GenRank.com](https://www.genrank.com) — AI 서비스의 브랜드 추천을 매주 측정한 한국어 지수(API v2).
> AI 추천 순위·언급은 품질이나 판매 순위가 아닙니다. 협찬·광고 없음.

- **써 보기**: https://brand-ai-radar.vercel.app (예: [교촌치킨](https://brand-ai-radar.vercel.app/b/%EA%B5%90%EC%B4%8C%EC%B9%98%ED%82%A8), [유디치과](https://brand-ai-radar.vercel.app/b/%EC%9C%A0%EB%94%94%EC%B9%98%EA%B3%BC), 질문 하나: [햄버거 프랜차이즈 중에 어디가 제일 맛있어?](https://brand-ai-radar.vercel.app/q/restaurant-brands-best-general-3))
- **시연 영상**: https://www.youtube.com/watch?v=VoLmSfKD9BE

## 누가, 언제 여나

- **누가**: 프랜차이즈 본사·네트워크 병원의 마케팅 담당자(매장 수십~수백 곳, AI 검색 담당이 따로 없는 팀).
- **언제**: GenRank.com 지수가 갱신된 다음 날인 **월요일 주간 회의 전**. 회의에서 "AI 검색에서 우리는?"이 나오는데, AI 6곳에 업종 질문을 수십 번씩 직접 던져 볼 수는 없습니다.
- **무엇을 들고 가나**: 판정 기록 한 장(질문 × AI 칸마다 가장 자주 언급된 브랜드), 이번 주 발견 3~6줄, 바로 해 볼 것 3가지. 회의가 끝나면 ☆로 저장해 두면 다음 월요일에 지난주 대비 변화가 먼저 보입니다.
- GenRank.com 순위표는 업종 전체의 순서를 보여 줄 뿐, "우리 브랜드는 어느 질문, 어느 AI에서 빠지고, 그 칸에서 AI가 누구를 골랐는지"는 알려 주지 않습니다.

## GenRank 데이터의 새 쓰임 — 순위표를 "판정 기록"으로

GenRank.com은 업종별 **순위표**입니다. 브랜드 AI 레이더는 같은 응답을 **질문 × AI 칸의 판정 기록**으로 다시 엮고, 일반 검색으로는 알 수 없는 사실을 자동으로 뽑습니다.

1. **판정 기록** (`verdicts()`): `questions/results`의 `cells_4w`에서 칸마다 *그 AI가 최근 4주 가장 자주 언급한 브랜드*를 적고, 질문마다 **만장일치 / 갈림(브랜드 N곳)** 을 판정합니다. 예) 교촌치킨: 같은 경쟁 구도 질문 3개에서 AI가 브랜드를 언급한 18칸 중 교촌치킨이 가장 자주 언급된 칸은 0칸, 버거킹 6칸·BBQ 5칸.
2. **경쟁사 독점 질문**: 경쟁사 한 곳이 측정된 AI 전부에서 언급됐는데 우리는 절반 이상에서 빠진 질문. 예) "햄버거 프랜차이즈 중에 어디가 제일 맛있어?" — 버거킹이 AI 6곳 모두에서 언급, 교촌치킨은 6곳 모두 빠짐.
3. **AI 의견이 가장 갈린 질문**: AI마다 가장 자주 언급한 브랜드가 3곳 이상으로 나뉜 질문 — 정답이 정해지지 않아 움직일 여지가 있는 자리.
4. **인용 쏠림** (`citeLean()`): `citations.types[].by_model`과 `citations.answers`(AI별 답변 수)로, 같은 주 같은 업종 질문에 답하면서 AI마다 어떤 출처 유형을 인용했는지 비교합니다. 예) 외식 프랜차이즈: 네이버 AI 브리핑은 답변 8개 중 7개에서 포털(blog.naver.com 등)을 인용, ChatGPT는 8개 중 0개 — 어느 AI에서 빠졌느냐에 따라 확인할 곳이 다릅니다.
5. **빈칸 → 그 칸의 브랜드 → 확인할 곳**: 우리가 빠진 칸마다 그 칸에서 언급된 브랜드를 붙이고, 공백이 많은 AI가 인용한 출처(`citations.by_model`)와 사이트의 AI 봇 설정(`entity.site.reading`)을 "바로 해 볼 것" 버튼으로 잇습니다.
6. **부풀리지 않기**: `co_mentions`로 같은 경쟁 구도의 질문만 셉니다. 치킨 브랜드에 섞여 온 피자·떡볶이 질문은 표 아래에 흐리게 따로 보여 줍니다. 모든 숫자는 분모(칸 수·답변 수·질문 횟수)와 기준 주를 함께 씁니다.

## 화면

**첫 화면** — 여는 순간(월요일 오전 9시) → 검색 → 예시 바로 보기 → 4단계 → 실제 데이터 카드(판정 기록 한 줄 포함)

<img src="docs/desktop-home.png" width="720">

**이번 주 발견** — 빠진 칸에서 가장 자주 언급된 브랜드, 경쟁사 독점 질문, AI 의견이 가장 갈린 질문, 인용 쏠림, 가장 강한 질문(모두 분모·기준 주·출처 표시)

<img src="docs/report-findings.png" width="720">

**바로 해 볼 것 3가지** — 리포트 위쪽에 버튼으로: FAQ 틀 복사(답은 비워 둠), AI별 인용 출처에서 우리 브랜드 검색, 막힌 봇의 robots.txt 허용 줄 복사

<img src="docs/report-quick.png" width="720">

**AI 6곳의 판정 기록** — 칸마다 그 AI가 가장 자주 언급한 브랜드(초록 = 우리, 노랑 = 우리도 함께 언급), 오른쪽 끝에 만장일치/갈림

<img src="docs/report-ledger.png" width="720">

**질문별 페이지 `/q/[질문]`** — 질문 하나에 대해 AI 6곳이 가장 자주 언급한 상위 5곳, 가장 많은 AI에 이름이 오른 브랜드. 리포트·판정표의 질문을 누르면 열립니다(검색엔진용 개별 주소, sitemap 포함).

<img src="docs/question.png" width="720">

**모바일 흐름(390px)** — 첫 화면 → 예시 카드의 판정 기록 한 줄 → 리포트의 이번 주 발견 → 판정 기록 표(질문 칸 고정, 옆으로 밀기)

| ① 첫 화면 | ② 예시 카드 | ③ 이번 주 발견 | ④ 판정 기록 |
| --- | --- | --- | --- |
| <img src="docs/mobile-home.png" width="190"> | <img src="docs/mobile-samples.png" width="190"> | <img src="docs/mobile-report.png" width="190"> | <img src="docs/mobile-ledger.png" width="190"> |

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
- **공유 그림**: 리포트마다 브랜드 이름·언급한 AI·4주 언급·공백 칸을 담은 `og:image`를 만듭니다(`app/b/[slug]/opengraph-image.jsx`).
- **판정 기록·이번 주 발견·바로 해 볼 것**: `lib/analyze.js`의 `verdicts()`, `citeLean()`, `questionBoard()`, `findings()`, `faqDraft()`, `robotsAllow()` — 순수 함수라 테스트로 확인해요(`test/analyze.test.mjs`, 17개).
- **느린 응답 안내**: 처음 여는 브랜드는 GenRank.com 호출 10~25건이 필요해 몇 초 걸립니다. `loading.jsx`가 무엇을 불러오는지, 얼마나 걸리는지, 6시간 동안은 바로 열린다는 것을 먼저 보여 줍니다. 리포트 머리에는 계산 시각과 6시간 갱신을 적습니다.
- **관심 브랜드**: `app/watch.jsx` — 서버로 아무것도 보내지 않고 `localStorage`에만 저장합니다.
- **모바일**: 390px 화면에서 가로 넘침 없음을 확인했고, 공백 표는 질문 칸을 고정한 채 옆으로 밀어 봅니다.

## 디자인 원칙

- **색은 뜻이 있을 때만**: 공백(주황 `--gap`), 언급(초록 배경), 링크·행동(파랑 `--accent`). 토큰은 `app/globals.css` 첫 줄 `:root`에 모았어요.
- **숫자는 분수로**: "27/192"처럼 분모를 늘 같이 보여 줘서, 비율만 보고 과장되게 읽히지 않게 했어요.
- **모바일 먼저 확인**: 390px에서 가로 넘침 없음을 브라우저 자동 측정으로 확인했고(`scrollWidth == clientWidth`), 공백 표만 의도적으로 옆으로 밀어 보게 했어요(질문 칸 `position: sticky`). 4단계 안내는 2열로 접혀요.
- **말투**: 단정하지 않아요. 인과가 확인되지 않은 건 "확인되지 않았어요"라고 적고, AI 추천을 품질·판매 순위처럼 쓰지 않아요.

## 실행

```bash
npm install
cp .env.example .env.local   # GENRANK_API_KEY, SITE_URL 입력
npm run dev                  # http://localhost:3000
npm test                     # 판정 규칙 단위 테스트
```

- API 키는 서버에서만 씁니다(`lib/genrank.js`). 응답은 6시간 캐시하고, 리포트 1장에 약 10~25건을 씁니다.
- `sitemap.xml`은 하루 한도를 지키려고 업종 1위 브랜드 20개까지만 넣습니다.

### 키 없이 화면 개발하기 (응답 기록/재생)

```bash
GENRANK_API_KEY=... node scripts/record.mjs <브랜드 slug>          # fixtures/ 에 응답 기록
GENRANK_FIXTURES=$PWD/fixtures npm run dev                          # 기록으로 화면 재생
```

`scripts/record.py`는 node 없이 같은 요청·같은 파일 이름으로 기록합니다(기본 위치는 이 폴더 바깥 `../../fixtures-private`, 세 번째 인자로 바꿀 수 있음).
**기록한 응답(`fixtures/`)은 저장소에 올리지 않습니다** — GenRank 데이터 재배포 금지.

## 구조

```
app/
  page.jsx            첫 화면(검색 + 실제 데이터 예시 카드)
  watch.jsx           관심 브랜드 저장·지난주 대비 변화(클라이언트)
  actions.jsx         복사·공유 버튼(클라이언트)
  opengraph-image.jsx 공유 그림(첫 화면·리포트별)
  search/page.jsx     브랜드 검색 결과
  b/[slug]/page.jsx   리포트: 이번 주 발견·바로 해 볼 것·판정 기록·진단·공백·점검
  b/[slug]/loading.jsx 처음 계산할 때의 안내(무엇을 불러오는지, 얼마나 걸리는지)
  q/[slug]/page.jsx   질문 하나의 판정(AI별 가장 자주 언급한 상위 5곳)
  sitemap.js robots.js
lib/
  genrank.js          API 호출·캐시·기록/재생, GenRank.com 링크
  analyze.js          진단·공백·판정 기록·인용 쏠림·점검 판정
  report.js           리포트 1장에 필요한 호출 묶음
  summary.js          카드·공유 그림·저장용 요약
  og.js               공유 그림용 한국어 글꼴(Noto Sans KR, 필요한 글자만)
test/analyze.test.mjs
```

Next.js 16 (App Router) · React 19 · 외부 라이브러리 없음.
