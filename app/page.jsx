import { loadSummary } from '../lib/summary.js';
import { genrankUrl } from '../lib/genrank.js';
import { withJosa } from '../lib/analyze.js';
import { WatchList } from './watch.jsx';
import { AgendaShelf } from './agenda.jsx';
import { loadCategory } from '../lib/category.js';

export const revalidate = 21600; // 6시간마다 예시 진단을 실제 데이터로 다시 만든다

// 첫 화면 예시: 업종이 다른 실제 브랜드 2곳(리포트 1장당 약 10~25회 호출, 6시간 캐시)
const SAMPLES = ['교촌치킨', '유디치과'];
// GenRank.com 에 공식 사이트가 등록되지 않은 예시만: 사이트 교차표를 바로 볼 수 있게 주소를 붙인다
const SAMPLE_SITE = { 교촌치킨: 'kyochon.com' };
const kst = (iso) => new Date(iso).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' });
const sampleHref = (slug) => `/b/${encodeURIComponent(slug)}${SAMPLE_SITE[slug] ? `?site=${SAMPLE_SITE[slug]}` : ''}`;

// 첫 화면 '혼자 다른 AI' 발견: 예시 업종 2곳(업종 1장당 호출 2건, 리포트와 같은 응답이라 캐시 공유)
const FACT_CATEGORIES = ['services-restaurant-brands', 'services-health-dental'];
async function facts() {
  const rs = await Promise.allSettled(FACT_CATEGORIES.map((k) => loadCategory(k)));
  return rs.filter((r) => r.status === 'fulfilled').map((r) => r.value).filter((c) => c.board.rows.length);
}

// 맞혀 보기 문제: 아래 사실 카드에 답이 나오는 질문은 빼고, AI 의견이 갈린 질문부터 업종마다 번갈아 3개
function playQuestions(fx) {
  const lists = fx.map(({ category, board }) => {
    const shown = new Set(board.dissent.loners.slice(0, 1).map((l) => l.slug));
    return board.rows.filter((r) => !shown.has(r.slug) && r.decided >= 3)
      .sort((a, b) => b.distinct - a.distinct)
      .map((r) => ({ slug: r.slug, text: r.text, category: category.name_ko ?? category.key }));
  });
  const out = [];
  for (let i = 0; out.length < 3 && i < 10; i++) for (const l of lists) if (l[i] && out.length < 3) out.push(l[i]);
  return out;
}

async function samples() {
  const rs = await Promise.allSettled(SAMPLES.map((s) => loadSummary(s, undefined, SAMPLE_SITE[s])));
  return rs.filter((r) => r.status === 'fulfilled').map((r) => r.value);
}

function SampleCard({ s }) {
  const href = sampleHref(s.slug);
  return (
    <article className="sample">
      <header>
        <a href={href}><b>{s.name}</b></a>{' '}
        <span className="muted">· {s.categoryKey ? <a href={`/c/${encodeURIComponent(s.categoryKey)}`}>{s.category} 판정 지도</a> : s.category} · 기준 주 {s.week} · <a href={genrankUrl.entity(s.slug)} target="_blank" rel="noopener">GenRank.com ↗</a></span>
      </header>
      <ul className="nums">
        <li><b>{s.seenOn}<small>/{s.surfaces}</small></b><span>언급한 AI</span></li>
        <li><b>{s.mentions}<small>/{s.trials}</small></b><span>최근 4주 질문 중 언급</span></li>
        <li><b className={s.gaps ? 'gapnum' : ''}>{s.gaps}<small>/{s.measured}칸</small></b><span>공백(질문 {s.nearQuestions}개 × AI)</span></li>
      </ul>
      {s.topGap ? (
        <p>
          <b>근거</b> <span className="muted">(질문 1개 · AI {s.topGap.of}곳 · 최근 4주)</span> · “{s.topGap.slug ? <a href={genrankUrl.question(s.topGap.slug)} target="_blank" rel="noopener">{s.topGap.text}</a> : s.topGap.text}”에서 AI {s.topGap.of}곳 중 {s.topGap.gaps}곳이 {withJosa(s.name, '을', '를')} 언급하지 않았고,
          {s.topGap.instead.length > 0 && <> 같은 질문에서 <b>{s.topGap.instead.join(', ')}</b>{withJosa(s.topGap.instead.join(', '), '이', '가').slice(-1)} 언급됐어요.</>}
        </p>
      ) : (
        <p><b>근거</b> · 같은 경쟁 구도 질문 {s.nearQuestions}개에서는 AI {s.surfaces}곳 모두 {withJosa(s.name, '을', '를')} 언급했어요.{s.otherQuestions > 0 && ` 다른 질문 ${s.otherQuestions}개는 따로 보여 드려요.`}</p>
      )}
      {s.ledger && (
        <p className="ledger-line">
          <b>판정 기록</b> · AI가 브랜드를 언급한 {s.ledger.cells}칸 중 {withJosa(s.name, '이', '가')} 가장 자주 언급된 칸 <b>{s.ledger.ours}칸</b>
          {s.ledger.leader && <>, 가장 많이 가져간 브랜드 {s.ledger.leader.name} <b>{s.ledger.leader.cells}칸</b></>}
          {s.ledger.lockout && <><br /><span className="muted">“<a href={`/q/${encodeURIComponent(s.ledger.lockout.slug)}?b=${encodeURIComponent(s.slug)}`}>{s.ledger.lockout.text}</a>”에서는 {withJosa(s.ledger.lockout.rival, '이', '가')} AI {s.ledger.lockout.of}곳 모두에서 언급됐어요.</span></>}
        </p>
      )}
      {s.taker && <p><b>빠진 칸에서 가장 자주 언급된 브랜드</b> · {s.taker.name} <span className="muted">(공백 {s.taker.of}칸 중 {s.taker.cells}칸)</span></p>}
      {s.firstCheck && <p className="muted">먼저 확인할 것: {s.firstCheck.title}</p>}
      <a className="more" href={href}>전체 리포트 보기 →</a>
    </article>
  );
}

export default async function Home() {
  const [list, fx] = await Promise.all([samples(), facts()]);
  const computedAt = new Date().toLocaleString('ko-KR', { timeZone: 'Asia/Seoul', dateStyle: 'short', timeStyle: 'short' });
  const crossFacts = list.filter((s) => s.siteFact);
  return (
    <>
      <section className="hero">
        <p className="moment">월요일 오전 9시, 주간 회의 30분 전</p>
        <h1>AI 6곳의 판정을 매주 기록하고, 회의 안건으로 채택·보류해요</h1>
        <p className="lead">
          질문마다 AI 6곳이 가장 자주 언급한 브랜드를 <b>판정 기록</b>에 적고(<a href={genrankUrl.methodology()} target="_blank" rel="noopener">GenRank.com</a> 매주 측정), 우리 <b>공식 사이트의 공개 신호</b>와 나란히 놓아요. 발견마다 채택·보류를 남기면 다음 주에는 그 숫자가 어떻게 바뀌었는지부터 보여 드려요.
        </p>
        <ol className="steps three">
          <li><b>판정 기록</b> — 질문 × AI 6곳, 칸마다 가장 자주 언급된 브랜드(최근 4주)</li>
          <li><b>회의 안건</b> — 발견마다 채택·보류·담당, Markdown으로 복사</li>
          <li><b>다음 주 비교</b> — 채택한 안건의 숫자 변화(예: 0/3 → 1/3)</li>
        </ol>
        <form action="/search" method="get" className="search">
          <input name="q" placeholder="브랜드 이름 또는 웹사이트 주소 (예: 유디치과, udh.co.kr)" required minLength={2} maxLength={100} aria-label="브랜드 이름 또는 웹사이트 주소" />
          <button type="submit">회의 안건 만들기</button>
        </form>
        <p className="quick">
          바로 열어 보기:{' '}
          {SAMPLES.map((n) => <a key={n} className="pill" href={`${sampleHref(n)}#agenda`}>{n} 회의 안건 →</a>)}
        </p>
      </section>

      {(fx.length > 0 || crossFacts.length > 0) && (
        <section className="facts">
          <h2>최근 4주 기록에서 나온 사실 <span className="muted">— 다섯 곳과 다른 답을 한 AI · 판정 기록 × 공식 사이트</span></h2>
          <div className="fact-cards">
            {fx.map(({ category, board }) => {
              const l = board.dissent.loners[0];
              const top = board.dissent.bySurface[0];
              const cHref = `/c/${encodeURIComponent(category.key)}`;
              return (
                <article key={category.key} className="fact">
                  <p className="muted small">{category.name_ko} · 기준 주 {board.week ?? '—'} · 최근 4주</p>
                  {l ? (
                    <p className="fact-main">
                      “<a href={`/q/${encodeURIComponent(l.slug)}`}>{l.text}</a>”<br />
                      AI {l.of}곳 중 {l.majN}곳은 <b>{l.majority.name}</b>, <b className="odd">{l.odd.label}만 {l.odd.top.name}</b>
                    </p>
                  ) : (
                    <p className="fact-main">AI 6곳이 같은 브랜드를 꼽은 질문 <b>{board.unanimous}개</b>, 갈린 질문 <b>{board.split}개</b></p>
                  )}
                  {top && top.against > 0 && <p className="small">다수와 다른 브랜드를 가장 자주 꼽은 AI: <b>{top.label}</b> ({top.against}/{top.of}, 다수를 정할 수 있었던 질문 기준)</p>}
                  <a className="more" href={cHref}>{category.name_ko} 업종 판정 지도 →</a>
                </article>
              );
            })}
            {crossFacts.length > 0 && (
              <article className="fact wide" id="cross-fact">
                <p className="muted small">GenRank 판정 기록 × 브랜드 공식 사이트 공개 신호 · 기준 주 {crossFacts[0].week ?? '—'} · 사이트는 서버가 {kst(crossFacts[0].siteFact.checkedAt)}에 직접 읽음</p>
                {crossFacts.map((s) => {
                  const f = s.siteFact;
                  const missing = f.signals.filter((x) => !x.ok).map((x) => x.label);
                  return (
                    <p key={s.slug} className="fact-line">
                      <a href={`${sampleHref(s.slug)}#site`}><b>{s.name}</b></a> — AI {s.surfaces}곳 중 <b>{s.seenOn}곳</b>이 언급(최근 4주) · 공식 사이트 <code>{f.host}</code> 공개 신호 <b>{f.found}/4</b>
                      {missing.length > 0 && <span className="odd"> (안 보임: {missing.join('·')})</span>} · 답을 만들 때 페이지를 읽는 봇이 막힌 AI <b>{f.blocked.length}/{f.ais}</b>
                    </p>
                  );
                })}
                <p className="small muted">공개 신호 4개 = robots.txt · 사이트맵 · 구조화 데이터(JSON-LD) · llms.txt. 사이트 설정과 AI 언급 사이의 인과는 확인되지 않았어요 — 회의에서 확인할 곳을 고르는 용도예요.</p>
              </article>
            )}
          </div>
          <p className="muted small">출처: GenRank.com 질문별 답변 기록. AI마다 최근 4주 가장 자주 언급한 브랜드를 비교했고, 다수와 다르다는 것은 틀렸다는 뜻이 아니에요. 순위·품질 평가가 아니에요.</p>
        </section>
      )}

      <AgendaShelf />
      <WatchList />

      {list.length > 0 && (
        <section>
          <h2>실제 데이터로 본 진단 예시</h2>
          <p className="muted">GenRank.com 데이터로 {computedAt} 계산한 결과예요(6시간마다 다시 계산). 계산에 실패한 브랜드는 예전 값을 보여 주지 않고 카드를 빼요.</p>
          <div className="samples">{list.map((s) => <SampleCard key={s.slug} s={s} />)}</div>
        </section>
      )}

      {fx.length > 0 && (
        <section className="play">
          <h2>먼저 맞혀 보기 <span className="muted">— 판정 기록을 열기 전에 AI 6곳의 선택을 골라 보세요 · 30초</span></h2>
          <ul className="play-list">
            {playQuestions(fx).map((q) => (
              <li key={q.slug}><a href={`/g/${encodeURIComponent(q.slug)}`}><span className="muted small">{q.category}</span><br />“{q.text}”<span className="go">맞혀 보기 →</span></a></li>
            ))}
          </ul>
          <p className="muted small">판정 기록을 여는 입구예요. 예상과 다른 칸이 그대로 회의 안건 후보가 돼요.</p>
        </section>
      )}

      <details className="about">
        <summary>누가, 언제 여나요 · GenRank.com 순위와 무엇이 다른가요</summary>
        <h2>누가, 언제 여나요</h2>
        <p>
          <b>프랜차이즈 본사·네트워크 병원의 마케팅 담당자</b>가 <b>월요일 주간 회의 전</b>에 열어요. 회의에서는 “지난주 AI 검색에서 우리는 어땠어?”라는 질문이 나오는데,
          ChatGPT·네이버 AI 브리핑·Claude·Gemini·구글 AI 개요·네이버 AI탭에 “치킨 프랜차이즈 순위 알려줘” 같은 질문을 직접 수십 번씩 던져 볼 수는 없어요.
          GenRank.com은 이 질문들을 매주 AI 6곳에 던져 기록하고, 브랜드 AI 레이더는 그 기록을 <b>우리 브랜드 기준의 판정 기록</b>으로 다시 엮어요:
          어느 질문에서 어느 AI가 누구를 가장 자주 언급했는지, 경쟁사 한 곳이 AI 전부를 가져간 질문은 어디인지, 우리가 빠진 AI는 어떤 출처를 인용하는지.
        </p>
        <p className="muted">회의가 끝나면 ☆로 저장해 두세요. 다음 월요일에 다시 열면 지난주 대비 언급·공백 변화를 먼저 보여 드려요(이 브라우저에만 저장, 알림 없음).</p>

        <h2>GenRank.com 순위와 무엇이 다른가요</h2>
        <ul className="diff">
          <li><b>순위표 → 판정 기록</b>: 업종 순위 대신, 질문 × AI 칸마다 <b>그 AI가 가장 자주 언급한 브랜드</b>를 적고 만장일치인지 갈렸는지 표시해요. 질문마다 개별 페이지(AI별 상위 5곳)가 있어요.</li>
          <li><b>숫자 → 자동 발견</b>: 경쟁사 한 곳이 AI 전부에서 언급된 질문, AI 의견이 가장 갈린 질문, AI마다 다른 출처 인용(같은 질문에 어떤 AI는 포털을, 어떤 AI는 전혀 다른 곳을 인용)을 분모와 함께 뽑아요.</li>
          <li><b>빈칸 → 그 칸의 다른 브랜드</b>: 빠진 칸마다 <b>같은 질문에서 AI가 언급한 브랜드</b>를 붙이고, 가장 자주 나온 브랜드를 ‘이번 주 발견’으로 뽑아요.</li>
          <li><b>확인할 곳 → 바로 해 볼 것</b>: 공백이 많은 AI가 이 업종 답변에서 <b>인용한 출처</b>와 사이트의 AI 봇 설정을 묶고, 출처 검색 링크·FAQ 틀·robots.txt 허용 줄을 버튼 하나로 이어 줘요.</li>
          <li><b>부풀리지 않기</b>: 업종에 섞인 다른 세부 분야 질문(예: 치킨 브랜드에 피자 질문)은 공백 수에서 따로 빼요. AI 추천은 품질·판매 순위가 아니에요.</li>
        </ul>
      </details>
    </>
  );
}
