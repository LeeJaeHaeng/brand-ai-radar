import { Fragment } from 'react';
import { notFound } from 'next/navigation';
import { loadCategory } from '../../../lib/category.js';
import { withJosa } from '../../../lib/analyze.js';
import { GenRankError, genrankUrl } from '../../../lib/genrank.js';

export const revalidate = 21600; // 6시간 (lib/genrank.js REVALIDATE 와 같게)

const pct = (a, b) => (b ? `${Math.round((a / b) * 100)}%` : '—');

async function load(params) {
  const { key } = await params;
  try {
    const c = await loadCategory(decodeURIComponent(key));
    if (!c.board.rows.length) notFound();
    return c;
  } catch (e) {
    if (e instanceof GenRankError && (e.status === 404 || e.status === 410)) notFound();
    throw e;
  }
}

export async function generateMetadata({ params }) {
  try {
    const { category, board } = await load(params);
    const name = category.name_ko ?? category.key;
    const d = board.dissent;
    const top = d.bySurface[0];
    const desc = `${name} 질문 ${board.rows.length}개에서 AI 6곳이 가장 자주 언급한 브랜드. 만장일치 ${board.unanimous}개 · 갈림 ${board.split}개`
      + (top ? ` · 다수와 다른 답이 가장 잦은 AI: ${top.label}(${top.against}/${top.of})` : '') + `. 기준 주 ${board.week ?? '—'}, 출처: GenRank.com`;
    const url = `/c/${encodeURIComponent(category.key)}`;
    return {
      title: `${name} — AI 6곳의 업종 판정 지도`,
      description: desc,
      alternates: { canonical: url },
      openGraph: { type: 'article', url, title: `${name} — AI 6곳의 업종 판정 지도`, description: desc, locale: 'ko_KR', siteName: '브랜드 AI 레이더' },
      twitter: { card: 'summary_large_image' },
    };
  } catch {
    return { title: '업종 판정 지도' };
  }
}

export default async function Category({ params }) {
  let c;
  try {
    c = await load(params);
  } catch (e) {
    if (e?.digest?.startsWith?.('NEXT_')) throw e;
    const msg = !(e instanceof GenRankError) ? '데이터를 불러오지 못했어요. 잠시 뒤 다시 시도해 주세요.'
      : e.status === 429 ? '오늘 GenRank.com 조회 한도를 다 썼어요. 내일 다시 열어 주세요.'
      : e.status === 504 ? 'GenRank.com 응답이 12초 안에 오지 않아 멈췄어요. 1~2분 뒤 다시 열어 주세요.'
      : '데이터를 불러오지 못했어요. 잠시 뒤 다시 시도해 주세요.';
    return <p className="note">{msg}</p>;
  }
  const { category, board } = c;
  const name = category.name_ko ?? category.key;
  const d = board.dissent;
  const bHref = (slug) => `/b/${encodeURIComponent(slug)}?c=${encodeURIComponent(category.key)}`;
  const brand = (t) => (t?.slug ? <a href={bHref(t.slug)}>{t.name}</a> : t?.name ?? '');

  return (
    <article>
      <header className="rep-head">
        <p className="muted">업종 판정 지도</p>
        <h1>{name} <span className="muted">— AI 6곳은 이 업종 질문에서 누구를 가장 자주 언급했나</span></h1>
        <p className="muted">
          기준 주 {board.week ?? '—'} · 최근 4주 · 질문 {board.rows.length}개{c.total > board.rows.length && ` (활성 질문 ${c.total}개 중 앞의 ${board.rows.length}개)`} ·{' '}
          <a href={genrankUrl.category(category.key)} target="_blank" rel="noopener">GenRank.com {name} 순위 ↗</a>
        </p>
        <p>
          AI가 브랜드를 언급한 <b>{board.cells}칸</b>(질문 × AI) 중 가장 많은 칸을 가져간 브랜드는{' '}
          {board.leaders.slice(0, 3).map((l, i) => <span key={l.id}>{i > 0 && ', '}{brand(l)} <b>{l.cells}칸</b></span>)}이에요.
          AI 6곳이 같은 브랜드를 꼽은 만장일치 질문은 <b>{board.unanimous}개</b>, 갈린 질문은 <b>{board.split}개</b>예요.
        </p>
      </header>

      {board.rows[0] && <p className="small">답을 보기 전에 먼저 맞혀 보기: {board.rows.slice(0, 3).map((q, i) => <span key={q.slug}>{i > 0 && ' · '}<a href={`/g/${encodeURIComponent(q.slug)}`}>“{q.text}” →</a></span>)}</p>}

      {(d.loners.length > 0 || d.bySurface.length > 0) && (
        <section className="found">
          <h2>혼자 다른 AI <span className="muted">— 다수가 한 브랜드로 모였는데 다른 답을 한 AI</span></h2>
          {d.loners.length > 0 && (
            <ol>
              {d.loners.map((l) => (
                <li key={l.slug}>
                  “<a href={`/q/${encodeURIComponent(l.slug)}`}>{l.text}</a>” — AI {l.of}곳 중 {l.majN}곳이 {withJosa(l.majority.name, '을', '를')} 가장 자주 언급했는데,{' '}
                  <b>{l.odd.label}만</b> {brand(l.odd.top)}{withJosa(l.odd.top.name, '을', '를').slice(-1)} 꼽았어요.
                </li>
              ))}
            </ol>
          )}
          {d.bySurface.length > 0 && (
            <>
              <p>다수(과반)가 정해진 질문 {d.questions}개에서, AI마다 <b>다수와 다른 브랜드를 가장 자주 언급한 비율</b>:</p>
              <table className="bars">
                <thead><tr><th>AI</th><th>다수와 다른 브랜드를 꼽은 질문<br /><small>(다른 AI 여러 곳과 함께 달라도 셈)</small></th><th>비율</th><th>혼자만 다른 질문<br /><small>(5:1처럼 이 AI 한 곳만 다름)</small></th></tr></thead>
                <tbody>
                  {d.bySurface.map((s) => (
                    <tr key={s.surface}>
                      <td>{s.label}</td>
                      <td>{s.against}/{s.of}</td>
                      <td><span className="bar" style={{ '--w': pct(s.against, s.of) }} />{pct(s.against, s.of)}</td>
                      <td>{d.lonerCount[s.surface] ?? 0}개</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          )}
          <p className="muted">질문마다 AI별로 최근 4주 가장 자주 언급한 브랜드를 정하고, 그중 과반이 꼽은 브랜드를 “다수”로 봤어요(과반이 없는 질문은 세지 않아요). 동률이거나 언급이 없는 칸도 빼고, 비율의 분모는 다수를 정할 수 있었던 질문 수({d.questions}개)예요. 다수와 다르다는 것은 틀렸다는 뜻이 아니라 다른 출처·기준으로 답한다는 신호예요. 기준 주 {board.week ?? '—'} · 최근 4주 · 출처: GenRank.com · 순위·품질 평가가 아니에요.</p>
        </section>
      )}

      <section className="ledger-sec">
        <h2>질문별 판정 <span className="muted">— 칸마다 그 AI가 가장 자주 언급한 브랜드</span></h2>
        <p className="swipe">← 표를 옆으로 밀면 AI 6곳을 모두 볼 수 있어요 →</p>
        <div className="scroll">
          <table className="grid ledger">
            <thead>
              <tr><th>질문</th>{board.surfaces.map((s) => <th key={s.id}>{s.label}</th>)}<th>판정<br /><small>(AI {board.surfaces.length}곳)</small></th></tr>
            </thead>
            <tbody>
              {board.rows.map((q) => {
                const odd = d.loners.find((l) => l.slug === q.slug);
                return (
                  <tr key={q.slug}>
                    <th scope="row"><a href={`/q/${encodeURIComponent(q.slug)}`}>{q.text}</a></th>
                    {q.cells.map((x) => (
                      <td key={x.surface} className={`cell ${odd?.odd.surface === x.surface ? 'also' : x.top ? 'other-top' : 'none'}`}>
                        {x.top ? <>{x.top.name}<small> {x.top.mentions}/{x.top.trials}</small>{odd?.odd.surface === x.surface && <small className="also-tag"> · 혼자 다름</small>}</> : <span className="muted">언급 없음</span>}
                      </td>
                    ))}
                    <td className="verdict">{q.unanimous ? <><b>만장일치</b><br /><small>AI {q.decided}곳 중 {q.decided}곳</small></> : q.decided ? <>갈림 · <b>{q.distinct}개 브랜드</b><br /><small>AI {q.decided}곳 기준</small></> : '—'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="muted">숫자는 언급 횟수/질문 횟수(최근 4주). 노란 칸은 다수와 혼자 다른 답을 한 AI예요. 질문을 누르면 AI별 상위 5곳을, 브랜드를 누르면 그 브랜드의 회의 안건 리포트를 열어요.</p>
      </section>

      <p className="source">
        <b>출처: GenRank.com</b> — <a href={genrankUrl.category(category.key)} target="_blank" rel="noopener">{name}</a> 질문별 답변 기록(<code>categories/{'{key}'}/questions</code>, <code>questions/results</code>) · <a href={genrankUrl.methodology()} target="_blank" rel="noopener">측정 방법</a>. 수치는 GenRank.com 응답을 그대로 셌어요.
      </p>
    </article>
  );
}
