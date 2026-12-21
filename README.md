# 브랜드 AI 레이더 — AI 추천 공백 진단

브랜드 이름(또는 웹사이트 주소)을 넣으면, AI 서비스 6곳(ChatGPT · 네이버 AI 브리핑 · Claude · Gemini · 구글 AI 개요 · 네이버 AI탭)이
그 업종 질문에 답할 때 **이 브랜드를 얼마나 언급하는지, 어떤 질문·어떤 AI에서 빠지는지, 무엇부터 확인하면 되는지**를 한 장으로 보여 줍니다.

> 데이터 출처: [GenRank.com](https://www.genrank.com) — AI 서비스의 브랜드 추천을 매주 측정한 한국어 지수(API v2).
> AI 추천 순위·언급은 품질이나 판매 순위가 아닙니다. 협찬·광고 없음.

## 세 화면

| 화면 | 보여 주는 것 | GenRank API |
| --- | --- | --- |
| ① 진단 | 언급한 AI 수, 최근 4주 언급/질문 횟수, AI별 언급률(가중치 함께), 같은 업종 상위 브랜드 | `entities/{slug}/overview`, `categories/{key}/matrix` |
| ② 공백 | 질문 × AI 표: ● 언급(횟수·평균 위치) / ○ 4주 동안 언급 없음 + **그 칸에서 대신 언급된 브랜드** | `categories/{key}/questions`, `questions/results` |
| ③ 점검 | 검색·AI 봇 차단 여부, 사이트맵, 브랜드 사이트 인용, **공백이 많은 AI가 이 업종에서 자주 인용한 출처** | `entity.site`, `categories/{key}/citations` |

판정 규칙은 [`lib/analyze.js`](lib/analyze.js)에 모여 있고 단위 테스트가 있습니다.

- **업종 선택**: 브랜드가 여러 업종에 걸쳐 있으면 가장 세부적인 업종(level이 깊은 것)을 먼저 고릅니다. 상위 업종은 하위 업종 질문을 모두 묶어 와서 공백이 부풀려지기 때문입니다.
- **경쟁 구도 밖 질문 분리**: 그 질문에서 이 브랜드도, 평소 함께 언급되던 브랜드(`co_mentions`)도 한 번도 나오지 않았다면 공백 수에서 따로 빼고 표 아래쪽에 흐리게 보여 줍니다. 함께 언급 기록이 없으면 모두 세고, 그 사실을 화면에 적습니다.
- **표현 원칙**: 공백은 "최근 4주 언급되지 않았어요"까지만 사실로 적고, 권고는 "확인해 보세요"로 씁니다. 인용 출처와 언급 사이의 인과는 확인된 것이 아니라고 함께 적습니다. AI별 순위라는 말은 쓰지 않습니다(GenRank가 주는 것은 언급 횟수·언급률·평균 위치).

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
  page.jsx            첫 화면(검색)
  search/page.jsx     브랜드 검색 결과
  b/[slug]/page.jsx   리포트(서버 렌더링, 브랜드별 메타데이터)
  sitemap.js robots.js
lib/
  genrank.js          API 호출·캐시·기록/재생, GenRank.com 링크
  analyze.js          진단·공백·점검 판정
  report.js           리포트 1장에 필요한 호출 묶음
test/analyze.test.mjs
```

Next.js 16 (App Router) · React 19 · 외부 라이브러리 없음.
