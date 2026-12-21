import { loadSummary } from '../lib/summary.js';
import { genrankUrl } from '../lib/genrank.js';
import { withJosa } from '../lib/analyze.js';
import { WatchList } from './watch.jsx';

export const revalidate = 21600; // 6시간마다 예시 진단을 실제 데이터로 다시 만든다

// 첫 화면 예시: 업종이 다른 실제 브랜드 2곳(리포트 1장당 약 10~25회 호출, 6시간 캐시)
const SAMPLES = ['교촌치킨', '유디치과'];

async function samples() {
  const rs = await Promise.allSettled(SAMPLES.map((s) => loadSummary(s)));
  return rs.filter((r) => r.status === 'fulfilled').map((r) => r.value);
}

function SampleCard({ s }) {
  const href = `/b/${encodeURIComponent(s.slug)}`;
  return (
    <article className="sample">
      <header>
        <a href={href}><b>{s.name}</b></a> <span className="muted">· {s.category} · 기준 주 {s.week}</span>
      </header>
      <ul className="nums">
        <li><b>{s.seenOn}<small>/{s.surfaces}</small></b><span>언급한 AI</span></li>
        <li><b>{s.mentions}<small>/{s.trials}</small></b><span>최근 4주 질문 중 언급</span></li>
        <li><b className={s.gaps ? 'gapnum' : ''}>{s.gaps}<small>/{s.measured}칸</small></b><span>공백(질문 {s.nearQuestions}개 × AI)</span></li>
      </ul>
      {s.topGap ? (
        <p>
          <b>근거</b> · “{s.topGap.text}”에서 AI {s.topGap.of}곳 중 {s.topGap.gaps}곳이 {withJosa(s.name, '을', '를')} 언급하지 않았고,
          {s.topGap.instead.length > 0 && <> 대신 <b>{s.topGap.instead.join(', ')}</b>{withJosa(s.topGap.instead.join(', '), '이', '가').slice(-1)} 나왔어요.</>}
        </p>
      ) : (
        <p><b>근거</b> · 같은 경쟁 구도 질문 {s.nearQuestions}개에서는 AI {s.surfaces}곳 모두 {withJosa(s.name, '을', '를')} 언급했어요.{s.otherQuestions > 0 && ` 다른 질문 ${s.otherQuestions}개는 따로 보여 드려요.`}</p>
      )}
      {s.firstCheck && <p className="muted">먼저 확인할 것: {s.firstCheck.title}</p>}
      <a className="more" href={href}>전체 리포트 보기 →</a>
    </article>
  );
}

export default async function Home() {
  const list = await samples();
  return (
    <>
      <section className="hero">
        <h1>AI가 우리 브랜드를 추천하나요?</h1>
        <p className="lead">
          손님이 “근처 치과 추천해 줘”, “치킨 프랜차이즈 어디가 좋아?”를 검색창 대신 <b>AI에게 묻는</b> 시대예요. 그런데 작은 브랜드는
          ChatGPT·네이버 AI 브리핑·Claude·Gemini·구글 AI 개요·네이버 AI탭이 <b>우리를 말해 주는지, 어떤 질문에서 빠지는지</b> 확인할 방법이 없어요.
        </p>
        <p className="lead">
          브랜드 AI 레이더는 이 AI 6곳의 실제 답변을 매주 측정한 <a href={genrankUrl.methodology()} target="_blank" rel="noopener">GenRank.com</a> 데이터로,
          브랜드 하나를 넣으면 <b>① 진단</b>(AI별 언급) · <b>② 공백</b>(빠진 질문 × AI 칸과 그 자리에 대신 나온 브랜드) · <b>③ 점검</b>(그 AI가 인용한 출처·사이트 설정)을 한 장으로 보여 드려요.
        </p>
        <form action="/search" method="get" className="search">
          <input name="q" placeholder="브랜드 이름 또는 웹사이트 주소 (예: 유디치과, udh.co.kr)" required minLength={2} maxLength={100} aria-label="브랜드 이름 또는 웹사이트 주소" />
          <button type="submit">진단하기</button>
        </form>
      </section>

      <WatchList />

      {list.length > 0 && (
        <section>
          <h2>실제 데이터로 본 진단 예시</h2>
          <p className="muted">GenRank.com 이번 주 데이터로 지금 만든 결과예요. 6시간마다 새로 계산해요.</p>
          <div className="samples">{list.map((s) => <SampleCard key={s.slug} s={s} />)}</div>
        </section>
      )}

      <section>
        <h2>GenRank.com 순위와 무엇이 다른가요</h2>
        <ul className="diff">
          <li><b>순위표 → 브랜드 한 곳의 빈칸</b>: 업종 순위 대신, 우리 브랜드가 <b>어느 질문 × 어느 AI 칸</b>에서 빠졌는지를 펼쳐 보여 줘요.</li>
          <li><b>빈칸 → 그 자리의 경쟁자</b>: 빠진 칸마다 <b>AI가 대신 말한 브랜드</b>를 붙여, 누구에게 자리를 내줬는지 보여 줘요.</li>
          <li><b>경쟁자 → 확인할 곳</b>: 공백이 많은 AI가 이 업종 답변에서 <b>인용한 출처</b>와 사이트의 AI 봇 설정을 묶어 체크리스트로 만들어요.</li>
          <li><b>부풀리지 않기</b>: 업종에 섞인 다른 세부 분야 질문(예: 치킨 브랜드에 피자 질문)은 공백 수에서 따로 빼요. AI 추천은 품질·판매 순위가 아니에요.</li>
        </ul>
      </section>
    </>
  );
}
