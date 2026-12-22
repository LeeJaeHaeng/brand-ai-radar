'use client';
// 리포트를 "월요일 회의 안건"으로 바꾸는 흐름: 발견마다 채택·보류 → Markdown 복사·내려받기.
// 결정은 이 브라우저(localStorage)에만 저장한다. 다음 주(기준 주가 바뀐 뒤) 다시 열면
// 지난번 채택한 안건의 숫자가 어떻게 바뀌었는지 먼저 보여 준다. 서버로 아무것도 보내지 않는다.
import { useEffect, useMemo, useState } from 'react';
import { agendaMarkdown, compareMetric, fmtMetric } from '../lib/agenda.js';

const KEY = 'radar.agenda.v1';
const readAll = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; } };

export function Agenda({ slug, brand, week, category, items, metrics, site, ledger }) {
  const [decisions, setDecisions] = useState({});
  const [owners, setOwners] = useState({});
  const [prev, setPrev] = useState(null);
  const [url, setUrl] = useState('');
  const [msg, setMsg] = useState('');
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setUrl(location.origin + location.pathname + location.search);
    const e = readAll()[slug];
    if (e?.week === week) { setDecisions(e.decisions ?? {}); setOwners(e.owners ?? {}); if (e.prev) setPrev(e.prev); }
    else if (e?.week && e.adopted?.length) setPrev({ week: e.week, adopted: e.adopted, all: e.all ?? null });
    setReady(true);
  }, [slug, week]);

  useEffect(() => {
    if (!ready) return;
    const all = readAll();
    const adopted = items.filter((it) => decisions[it.id] === 'adopt').map((it) => ({ id: it.id, kind: it.kind, title: it.title, metric: it.metric, m: metrics[it.metric] ?? null }));
    const all0 = metrics.all ?? null;
    if (!adopted.length && !Object.keys(decisions).length && !prev) { delete all[slug]; }
    else all[slug] = { brand, href: location.pathname + location.search, week, decisions, owners, adopted, all: all0, prev, savedAt: new Date().toISOString() };
    try { localStorage.setItem(KEY, JSON.stringify(all)); } catch { /* 저장 못 해도 화면은 동작 */ }
  }, [ready, decisions, owners, prev, slug, week, items, metrics, brand]);

  const md = useMemo(() => agendaMarkdown({ brand, week, category, items, decisions, owners, metrics, site, ledger, url }), [brand, week, category, items, decisions, owners, metrics, site, ledger, url]);
  const set = (id, v) => setDecisions((d) => { const n = { ...d }; if (n[id] === v) delete n[id]; else n[id] = v; return n; });
  const count = (v) => Object.values(decisions).filter((x) => x === v).length;

  const copy = async () => {
    try { await navigator.clipboard.writeText(md); setMsg('회의 안건을 복사했어요. 메신저·노션·문서에 붙여 넣으세요.'); }
    catch { setMsg('복사하지 못했어요. 아래 미리 보기에서 직접 복사하세요.'); }
  };
  const download = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([md], { type: 'text/markdown;charset=utf-8' }));
    a.download = `${brand}-AI검색-회의안건-${week ?? ''}.md`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };

  return (
    <section className="agenda" id="agenda">
      <h2>월요일 회의 안건 만들기 <span className="muted">— 발견마다 채택·보류를 고르면 회의록이 돼요</span></h2>
      {metrics.all && <p className="small">이번 주 기준점: {metrics.all.label} <b>{fmtMetric(metrics.all)}</b> · 안건마다 그 안건에 해당하는 숫자만 붙였어요(다음 주 비교용).</p>}

      {prev && (
        <div className="since">
          <b>지난 회의(기준 주 {prev.week})에서 채택한 안건 {prev.adopted.length}개 — 이번 주 숫자</b>
          {prev.all && metrics.all && <p className="small">{metrics.all.label}: {compareMetric(prev.all, metrics.all).text}</p>}
          <ul>
            {prev.adopted.map((a) => {
              const c = compareMetric(a.m, metrics[a.metric]);
              return (
                <li key={a.id}>
                  <span className="chip">{a.kind}</span> {a.title}
                  {a.m && <><br /><small className={c.dir > 0 ? 'up' : c.dir < 0 ? 'down' : 'muted'}>{a.m.label} {c.text}{c.dir > 0 ? ' ▲' : c.dir < 0 ? ' ▼' : ''}</small></>}
                </li>
              );
            })}
          </ul>
          <small className="muted">GenRank.com 최근 4주 기준이라 한 주 만에 크게 바뀌지 않을 수 있어요. 숫자 변화와 안건 실행 사이의 인과는 확인되지 않아요.</small>
        </div>
      )}

      <ol className="agenda-list">
        {items.map((it) => {
          const d = decisions[it.id];
          return (
            <li key={it.id} className={d ? `is-${d}` : undefined}>
              <div className="agenda-text">
                <span className="chip">{it.kind}</span> {it.title}
                <br /><small className="muted">근거: {it.why}{metrics[it.metric] && <> · 지금 숫자: {metrics[it.metric].label} <b>{fmtMetric(metrics[it.metric])}</b></>}</small>
                {d === 'adopt' && (
                  <input className="owner" aria-label="담당" placeholder="담당(선택) — 예: 브랜드팀 김OO" value={owners[it.id] ?? ''} maxLength={40}
                    onChange={(e) => setOwners((o) => ({ ...o, [it.id]: e.target.value }))} />
                )}
              </div>
              <div className="agenda-btns" role="group" aria-label="이 안건 결정">
                <button type="button" aria-pressed={d === 'adopt'} className="adopt" onClick={() => set(it.id, 'adopt')}>채택</button>
                <button type="button" aria-pressed={d === 'hold'} className="hold" onClick={() => set(it.id, 'hold')}>보류</button>
              </div>
            </li>
          );
        })}
      </ol>

      <div className="agenda-out">
        <span>채택 <b>{count('adopt')}</b> · 보류 <b>{count('hold')}</b> · 미정 <b>{items.length - count('adopt') - count('hold')}</b></span>
        <button type="button" className="act" onClick={copy}>⧉ 회의 안건 복사(Markdown)</button>
        <button type="button" className="act" onClick={download}>⬇ .md 파일 내려받기</button>
        {msg && <small className="muted"> {msg}</small>}
      </div>
      <details className="md-preview">
        <summary>회의 안건 미리 보기</summary>
        <pre>{md}</pre>
      </details>
      <p className="muted small">결정과 담당은 이 브라우저에만 저장돼요(서버로 보내지 않아요). 다음 주 일요일 갱신 뒤 다시 열면, 채택한 안건의 숫자가 지난주와 어떻게 달라졌는지 이 자리에 먼저 보여 드려요.</p>
    </section>
  );
}

/** 첫 화면: 이 브라우저에 남은 회의 안건(다시 찾아올 이유) */
export function AgendaShelf() {
  const [list, setList] = useState(null);
  useEffect(() => {
    const all = readAll();
    setList(Object.entries(all).map(([slug, e]) => ({ slug, ...e })).filter((e) => e.week).sort((a, b) => (b.savedAt ?? '').localeCompare(a.savedAt ?? '')));
  }, []);
  if (!list?.length) return null;
  return (
    <section className="shelf">
      <h2>지난 회의 안건 <span className="muted">— 이 브라우저에 저장된 결정</span></h2>
      <ul>
        {list.map((e) => (
          <li key={e.slug}>
            <a href={`${e.href ?? `/b/${encodeURIComponent(e.slug)}`}#agenda`}><b>{e.brand ?? e.slug}</b></a>{' '}
            <span className="muted">기준 주 {e.week} · 채택 {e.adopted?.length ?? 0}개{e.all ? ` · 그때 ${e.all.label} ${fmtMetric(e.all)}` : ''}</span>
            {' '}<a className="act" href={`${e.href ?? `/b/${encodeURIComponent(e.slug)}`}#agenda`}>이어서 열기 →</a>
          </li>
        ))}
      </ul>
      <p className="muted small">일요일 갱신 뒤 열면 채택한 안건의 숫자가 어떻게 바뀌었는지 먼저 보여 드려요. 서버로 보내지 않아요.</p>
    </section>
  );
}
