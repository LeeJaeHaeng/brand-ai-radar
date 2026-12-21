# 브랜드 AI 레이더 — AI 추천 공백 진단

브랜드 이름(또는 웹사이트 주소)을 넣으면, AI 서비스 6곳(ChatGPT · 네이버 AI 브리핑 · Claude · Gemini · 구글 AI 개요 · 네이버 AI탭)이
그 업종 질문에 답할 때 **이 브랜드를 얼마나 언급하는지, 어떤 질문·어떤 AI에서 빠지는지, 무엇부터 확인하면 되는지**를 한 장으로 보여 줍니다.

> 데이터 출처: [GenRank.com](https://www.genrank.com) — AI 서비스의 브랜드 추천을 매주 측정한 한국어 지수(API v2).
> AI 추천 순위·언급은 품질이나 판매 순위가 아닙니다. 협찬·광고 없음.

- **써 보기**: https://brand-ai-radar.vercel.app (예: [교촌치킨](https://brand-ai-radar.vercel.app/b/%EA%B5%90%EC%B4%8C%EC%B9%98%ED%82%A8), [유디치과](https://brand-ai-radar.vercel.app/b/%EC%9C%A0%EB%94%94%EC%B9%98%EA%B3%BC))
- **시연 영상**: https://www.youtube.com/watch?v=VoLmSfKD9BE

## 누구의 어떤 문제인가

손님이 "근처 치과 추천해 줘", "치킨 프랜차이즈 어디가 좋아?"를 검색창 대신 AI에게 묻기 시작했습니다.
그런데 **작은 브랜드의 사장님·마케터는 AI가 우리를 말해 주는지 확인할 방법이 없습니다.** AI 6곳에 질문을 수십 번씩 던져 볼 수도 없고,
GenRank.com 순위표는 업종 전체의 순서를 보여 줄 뿐 "우리 브랜드는 어느 질문, 어느 AI에서 빠지고, 그 자리를 누가 차지했는지"는 알려 주지 않습니다.

## GenRank 데이터의 새 쓰임

GenRank.com은 업종별 **순위표**입니다. 브랜드 AI 레이더는 같은 데이터를 **브랜드 한 곳의 입장**으로 다시 엮습니다.

1. **순위 → 빈칸**: `questions/results`의 질문 × AI 칸을 펼쳐, 우리 브랜드가 최근 4주 한 번도 언급되지 않은 칸을 찾습니다.
2. **빈칸 → 그 자리의 경쟁자**: 빈칸마다 그 칸에서 언급된 다른 브랜드를 붙입니다("햄버거 질문에서는 버거킹·맘스터치·맥도날드").
3. **경쟁자 → 확인할 곳**: 공백이 많은 AI가 이 업종 답변에서 인용한 출처(`citations.by_model`)와 브랜드 사이트의 AI 봇 설정(`entity.site.reading`)을 묶어 체크리스트로 만듭니다.
4. **부풀리지 않기**: `co_mentions`(같은 답변에 자주 함께 나온 브랜드)로 같은 경쟁 구도의 질문만 공백으로 셉니다. 치킨 브랜드에 섞여 온 피자·떡볶이 질문은 따로 보여 줍니다.
5. **매주 다시 보기**: 관심 브랜드를 저장해 두면(브라우저에만 저장) 매주 일요일 지수 갱신 뒤 지난주 대비 언급·공백 변화를 보여 줍니다.

## 화면

**첫 화면** — 한 줄 문제 → 검색 → 예시 바로 보기 → 4단계(진단·공백·바로 해 볼 것·☆ 저장) → 관심 브랜드 → 실제 데이터 진단 카드

<img src="docs/desktop-home.png" width="720">

**리포트 맨 위 "이번 주 발견"** — 데이터에서 자동으로 뽑은 사실(빠진 칸에서 가장 자주 언급된 브랜드, AI끼리 갈리는 곳, 가장 강한 질문). 모두 GenRank.com 브랜드·질문 페이지로 이어져요.

<img src="docs/report-findings.png" width="720">

**③ 점검 — 바로 해 볼 것** — 점검 항목마다 이어서 할 일을 버튼으로: 인용 출처에서 우리 브랜드 검색, 빠진 질문 FAQ 틀(schema.org FAQPage, 답은 비워 둠) 복사, 막힌 봇의 robots.txt 허용 줄 복사, 리포트 링크 공유

<img src="docs/report-actions.png" width="720">

| 첫 화면(모바일 390px) | 공백 표(모바일) — 질문 칸 고정, 옆으로 밀기 | 공유 그림(og:image) |
| --- | --- | --- |
| <img src="docs/mobile-home.png" width="240"> | <img src="docs/mobile-gap-table.png" width="240"> | <img src="docs/og-kyochon.png" width="320"> |

## 세 화면

| 화면 | 보여 주는 것 | GenRank API |
| --- | --- | --- |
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
- **이번 주 발견·바로 해 볼 것**: `lib/analyze.js`의 `findings()`, `faqDraft()`, `robotsAllow()` — 순수 함수라 테스트로 확인해요(`test/analyze.test.mjs`).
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
  b/[slug]/page.jsx   리포트(서버 렌더링, 브랜드별 메타데이터)
  sitemap.js robots.js
lib/
  genrank.js          API 호출·캐시·기록/재생, GenRank.com 링크
  analyze.js          진단·공백·점검 판정
  report.js           리포트 1장에 필요한 호출 묶음
  summary.js          카드·공유 그림·저장용 요약
  og.js               공유 그림용 한국어 글꼴(Noto Sans KR, 필요한 글자만)
test/analyze.test.mjs
```

Next.js 16 (App Router) · React 19 · 외부 라이브러리 없음.
