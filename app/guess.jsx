'use client';
import { useEffect, useMemo, useState } from 'react';
import { scoreGuess, guessMarkdown } from '../lib/guess.js';

const STORE = 'radar.guess.v1';
const read = () => { try { return JSON.parse(localStorage.getItem(STORE) ?? '{}'); } catch { return {}; } };

export function Guess({ question, week, surfaces, options }) {
  const [guesses, setGuesses] = useState({});
  const [key, setKey] = useState(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [started] = useState(() => Date.now());
  const [took, setTook] = useState(null);
  const [now, setNow] = useState(0);
  const [decisions, setDecisions] = useState({});
  const [msg, setMsg] = useState('');

  useEffect(() => {
    if (key) return undefined;
    const t = setInterval(() => setNow(Math.round((Date.now() - started) / 1000)), 1000);
    return () => clearInterval(t);
  }, [key, started]);

  const picked = Object.keys(guesses).length;
  const pick = (sid, oid) => setGuesses((g) => ({ ...g, [sid]: oid }));
  const fillRest = (oid) => setGuesses((g) => Object.fromEntries(surfaces.map((s) => [s.id, g[s.id] ?? oid])));
  const last = Object.values(guesses).at(-1);

  const reveal = async () => {
    setBusy(true); setErr('');
    try {
      const r = await fetch(`/api/guess/${encodeURIComponent(question.slug)}`);
      if (!r.ok) throw new Error(r.status === 429 ? '오늘 GenRank.com 조회 한도를 다 썼어요. 내일 다시 열어 주세요.' : '정답을 불러오지 못했어요. 잠시 뒤 다시 눌러 주세요.');
      const j = await r.json();
      setKey(j.key);
      const secs = Math.round((Date.now() - started) / 1000);
      setTook(secs);
      const sc = scoreGuess(surfaces, j.key, guesses);
      setDecisions(Object.fromEntries(sc.rows.filter((x) => x.result === 'miss').map((x) => [x.surface, 'adopt'])));
      const all = read();
      all[question.slug] = { text: question.text, week, hit: sc.hit, of: sc.of, at: new Date().toISOString() };
      localStorage.setItem(STORE, JSON.stringify(all));
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  };

  const score = useMemo(() => (key ? scoreGuess(surfaces, key, guesses) : null), [key, surfaces, guesses]);
  const name = (id) => options.find((o) => o.id === id)?.name ?? '안 고름';
  const md = score ? guessMarkdown({ question, week, score, options, decisions, url: typeof location !== 'undefined' ? location.origin + location.pathname : '', now: new Date().toLocaleDateString('ko-KR') }) : '';
  const copy = async () => {
    try { await navigator.clipboard.writeText(md); setMsg('회의 안건을 복사했어요. 메신저·노션·문서에 붙여 넣으세요.'); } catch { setMsg('복사하지 못했어요. 아래 미리 보기에서 직접 복사해 주세요.'); }
  };
  const cat = question.categories?.[0];

  return (
    <article className="guess">
      <header className="rep-head">
        <p className="muted">먼저 맞혀 보기 · 기준 주 {week ?? '—'} · 최근 4주 · 출처: GenRank.com</p>
        <h1>“{question.text}”</h1>
        <p>이 질문에 AI {surfaces.length}곳은 각각 <b>어떤 브랜드를 가장 자주 언급</b>했을까요? 답을 보기 전에 골라 보세요. <span className="muted">(목표 30초)</span></p>
      </header>

      {!key && (
        <section>
          <div className="guess-head">
            <h2>AI마다 하나씩 고르기 <span className="muted">— {picked}/{surfaces.length}칸</span></h2>
            <span className={`timer ${now > 30 ? 'over' : ''}`} aria-live="off">{now}초</span>
          </div>
          <ol className="guess-rows">
            {surfaces.map((s) => (
              <li key={s.id}>
                <b className="ai">{s.label}</b>
                <div className="opts" role="radiogroup" aria-label={`${s.label}가 가장 자주 언급한 브랜드`}>
                  {options.map((o) => (
                    <button key={o.id} type="button" role="radio" aria-checked={guesses[s.id] === o.id} onClick={() => pick(s.id, o.id)}>{o.name}</button>
                  ))}
                </div>
              </li>
            ))}
          </ol>
          <div className="guess-acts">
            {last && picked < surfaces.length && <button type="button" className="act" onClick={() => fillRest(last)}>남은 칸 모두 {name(last)}</button>}
            <button type="button" className="reveal" disabled={!picked || busy} onClick={reveal}>{busy ? '불러오는 중…' : `정답 공개 (${picked}/${surfaces.length}칸 고름)`}</button>
          </div>
          {err && <p className="note">{err}</p>}
          <p className="muted small">보기는 이 질문에서 AI가 언급한 브랜드를 가나다순으로 놓았어요. 정답은 ‘정답 공개’를 누를 때 처음 불러와요.</p>
        </section>
      )}

      {score && (
        <>
          <section className="guess-result" aria-live="polite">
            <h2>우리 팀 예상: <b>{score.of}칸 중 {score.hit}칸</b> 맞힘 <span className="muted">· {took}초</span></h2>
            <p className="muted small">
              {score.excluded > 0 && <>1위가 동률이거나 언급이 없는 {score.excluded}칸은 분모에서 뺐어요. </>}
              {score.skip > 0 && <>안 고른 {score.skip}칸도 세지 않았어요. </>}
              기준 주 {week ?? '—'} · 최근 4주 · 출처: GenRank.com · AI 추천은 품질·판매 순위가 아니에요.
            </p>
            <div className="scroll">
              <table className="grid">
                <thead><tr><th>AI</th><th>우리 예상</th><th>실제 가장 자주 언급</th><th>결과</th></tr></thead>
                <tbody>
                  {score.rows.map((r) => (
                    <tr key={r.surface} className={`g-${r.result}`}>
                      <th scope="row">{r.label}</th>
                      <td>{name(r.guess)}</td>
                      <td>
                        {r.key.status === 'ok' && <>{r.key.top.slug ? <a href={`/b/${encodeURIComponent(r.key.top.slug)}${cat ? `?c=${encodeURIComponent(cat)}` : ''}`}>{r.key.top.name}</a> : r.key.top.name} <small>{r.key.top.mentions}/{r.key.top.trials}</small></>}
                        {r.key.status === 'tie' && <>{r.key.top.name}·{r.key.with.name} 동률 <small>{r.key.top.mentions}/{r.key.top.trials}</small></>}
                        {r.key.status === 'none' && <span className="muted">언급 없음</span>}
                      </td>
                      <td className="g-mark">{{ hit: '✓ 맞힘', miss: '✗ 예상과 다름', excluded: '— 제외', skip: '— 안 고름' }[r.result]}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="agenda" id="agenda">
            <h2>예상과 다른 칸 → 회의 안건 <span className="muted">— {score.miss}칸</span></h2>
            {score.miss === 0 ? <p>예상이 모두 맞았어요. 이 질문에서는 따로 다룰 안건이 없어요.</p> : (
              <ol className="agenda-list">
                {score.rows.filter((r) => r.result === 'miss').map((r) => {
                  const d = decisions[r.surface];
                  return (
                    <li key={r.surface}>
                      <div>
                        <span className="chip">예상과 다름</span>{' '}
                        <b>{r.label}</b>는 <b>{r.key.top.name}</b>를 가장 자주 언급했어요(우리 예상: {name(r.guess)}). {r.label} 답변이 인용한 출처를 확인해요.
                      </div>
                      <div className="agenda-btns" role="group" aria-label="이 안건 결정">
                        <button type="button" aria-pressed={d === 'adopt'} className="adopt" onClick={() => setDecisions((x) => ({ ...x, [r.surface]: 'adopt' }))}>채택</button>
                        <button type="button" aria-pressed={d === 'hold'} className="hold" onClick={() => setDecisions((x) => ({ ...x, [r.surface]: 'hold' }))}>보류</button>
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}
            <div className="agenda-out">
              <button type="button" className="act" onClick={copy}>📋 회의 안건 복사</button>
              <a className="act" href={`/q/${encodeURIComponent(question.slug)}`}>AI별 상위 5곳 전체 보기 →</a>
              {cat && <a className="act" href={`/c/${encodeURIComponent(cat)}`}>이 업종 판정 지도 →</a>}
            </div>
            {msg && <p className="note" role="status">{msg}</p>}
            <details className="md-preview"><summary>회의 안건 미리 보기(Markdown)</summary><pre>{md}</pre></details>
          </section>
        </>
      )}
    </article>
  );
}
