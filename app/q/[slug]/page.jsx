import { notFound } from 'next/navigation';
import { gr, GenRankError, genrankUrl } from '../../../lib/genrank.js';
import { questionBoard, withJosa } from '../../../lib/analyze.js';

export const revalidate = 21600; // 6시간 (lib/genrank.js REVALIDATE 와 같게)

const INTENT = { best: '추천', compare: '비교', choose: '선택', transactional: '구매' };

async function load(params) {
  const { slug } = await params;
  const s = decodeURIComponent(slug);
  try {
    const res = await gr('/questions/results', { slugs: s });
    const r = (res.results ?? [])[0];
    if (!r) notFound();
    return questionBoard(r);
  } catch (e) {
    if (e instanceof GenRankError && (e.status === 404 || e.status === 410)) notFound();
    throw e;
  }
}

export async function generateMetadata({ params }) {
  try {
    const q = await load(params);
    const lead = q.unanimous ? `AI ${q.decided}곳 모두 ${withJosa(q.unanimous.name, '을', '를')} 가장 자주 언급했어요.` : `AI ${q.decided}곳이 서로 다른 브랜드 ${q.distinct}곳을 가장 자주 언급했어요.`;
    return {
      title: `“${q.question.text}” — AI 6곳의 판정`,
      description: `${lead} 기준 주 ${q.week ?? '—'}, 최근 4주. 출처: GenRank.com`,
      alternates: { canonical: `/q/${encodeURIComponent(q.question.slug)}` },
      openGraph: { type: 'article', url: `/q/${encodeURIComponent(q.question.slug)}`, title: `“${q.question.text}” — AI 6곳의 판정`, description: lead, locale: 'ko_KR', siteName: '브랜드 AI 레이더' },
      twitter: { card: 'summary_large_image' },
    };
  } catch {
    return { title: 'AI 6곳의 판정' };
  }
}

export default async function Question({ params, searchParams }) {
  let q;
  try {
    q = await load(params);
  } catch (e) {
    if (e?.digest?.startsWith?.('NEXT_')) throw e;
    const msg = !(e instanceof GenRankError) ? '데이터를 불러오지 못했어요. 잠시 뒤 다시 시도해 주세요.'
      : e.status === 429 ? '오늘 GenRank.com 조회 한도를 다 썼어요. 내일 다시 열어 주세요.'
      : e.status === 504 ? 'GenRank.com 응답이 12초 안에 오지 않아 멈췄어요. 1~2분 뒤 다시 열어 주세요.'
      : '데이터를 불러오지 못했어요. 잠시 뒤 다시 시도해 주세요.';
    return <p className="note">{msg}</p>;
  }
  const b = (await searchParams)?.b;
  const mark = typeof b === 'string' ? b : null;
  const brandHref = (p) => (p.slug ? `/b/${encodeURIComponent(p.slug)}` : null);
  return (
    <article>
      <header className="rep-head">
        <p className="muted">질문 하나의 판정 기록</p>
        <h1>“{q.question.text}”</h1>
        <p className="muted">
          {q.question.intent && <><span className="chip">{INTENT[q.question.intent] ?? q.question.intent}</span> · </>}
          기준 주 {q.week ?? '—'} · 최근 4주 ·{' '}
          <a href={genrankUrl.question(q.question.slug)} target="_blank" rel="noopener">GenRank.com 원문 답변 보기 ↗</a>
          {' · '}<a href={`/g/${encodeURIComponent(q.question.slug)}`}>답을 가리고 먼저 맞혀 보기 →</a>
          {q.question.categories?.[0] && <> · <a href={`/c/${encodeURIComponent(q.question.categories[0])}`}>이 업종 판정 지도 →</a></>}
        </p>
      </header>

      <section className="found">
        <h2>판정 요약</h2>
        <ol>
          <li>
            {q.unanimous
              ? <><b>만장일치</b>: AI {q.decided}곳 모두 <b>{q.unanimous.name}</b>{withJosa(q.unanimous.name, '을', '를').slice(-1)} 가장 자주 언급했어요.</>
              : <><b>갈림</b>: AI {q.decided}곳이 가장 자주 언급한 브랜드가 <b>{q.distinct}곳</b>으로 나뉘었어요.</>}
          </li>
          {q.widest.length > 0 && (
            <li>
              <b>가장 많은 AI에 이름이 오른 브랜드</b>:{' '}
              {q.widest.map((w, i) => <span key={w.id}>{i > 0 && ' · '}{brandHref(w) ? <a href={brandHref(w)}>{w.name}</a> : w.name} <b>AI {w.ais}곳</b></span>)}
              <br /><small className="muted">AI마다 가장 자주 언급한 상위 5곳 안에 든 횟수예요. 순위·품질 평가가 아니에요.</small>
            </li>
          )}
        </ol>
      </section>

      <section>
        <h2>AI별로 가장 자주 언급한 브랜드</h2>
        <div className="boards">
          {q.boards.map((bd) => (
            <div key={bd.id} className="board">
              <h3>{bd.label} <small className="muted">질문 {bd.trials}번</small></h3>
              {bd.picks.length === 0 ? <p className="muted">언급된 브랜드 없음</p> : (
                <ol>
                  {bd.picks.map((p) => (
                    <li key={p.id} className={mark && (p.slug === mark) ? 'mine' : undefined}>
                      {brandHref(p) ? <a href={brandHref(p)}>{p.name}</a> : p.name} <span className="muted">{p.mentions}/{p.trials}</span>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          ))}
        </div>
        <p className="muted">숫자는 최근 4주 동안 그 AI에 이 질문을 던진 횟수 중 브랜드가 언급된 횟수예요. 브랜드를 누르면 그 브랜드의 AI 추천 진단으로 이동해요.</p>
      </section>

      <p className="source">
        <b>출처: GenRank.com</b> — <a href={genrankUrl.question(q.question.slug)} target="_blank" rel="noopener">이 질문의 원문 답변</a> · <a href={genrankUrl.methodology()} target="_blank" rel="noopener">측정 방법</a>. 수치는 GenRank.com 응답을 그대로 셌어요.
      </p>
    </article>
  );
}
