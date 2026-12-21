'use client';
// 다시 찾아올 이유: 관심 브랜드를 이 브라우저에 저장해 두고, GenRank 지수가 갱신되는 매주 일요일 뒤
// 다시 열면 지난번 본 주와 비교한 변화(언급·공백)를 보여 준다. 서버에 아무것도 보내지 않는다(localStorage).
import { useEffect, useState } from 'react';

const KEY = 'radar.watch.v1';
const read = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; } };
const write = (v) => localStorage.setItem(KEY, JSON.stringify(v));
const sign = (n) => (n > 0 ? `+${n}` : `${n}`);

export function WatchButton({ snap }) {
  const [saved, setSaved] = useState(false);
  const [prev, setPrev] = useState(null);
  useEffect(() => {
    const all = read();
    const cur = all[snap.slug];
    if (!cur) return;
    setSaved(true);
    // 같은 브랜드를 다른 업종으로 봤다면 비교하지 않는다
    if (cur.latest?.categoryKey !== snap.categoryKey) return;
    if (cur.latest?.week !== snap.week) { cur.prev = cur.latest; cur.latest = snap; write({ ...all, [snap.slug]: cur }); }
    if (cur.prev) setPrev(cur.prev);
  }, [snap]);
  const toggle = () => {
    const all = read();
    if (saved) { delete all[snap.slug]; setPrev(null); } else all[snap.slug] = { latest: snap, savedAt: new Date().toISOString().slice(0, 10) };
    write(all); setSaved(!saved);
  };
  return (
    <div className="watch">
      <button type="button" onClick={toggle} className={saved ? 'on' : ''}>{saved ? '★ 관심 브랜드 저장됨' : '☆ 관심 브랜드로 저장'}</button>
      <span className="muted">
        {saved ? ' 이 브라우저에만 저장돼요. 매주 일요일 갱신 뒤 다시 열면 지난주와 비교해 드려요.' : ' 저장해 두면 매주 일요일 갱신 뒤 지난주 대비 변화를 보여 드려요.'}
      </span>
      {prev && (
        <p className="delta">
          지난번 본 주({prev.week}) 대비: 4주 언급 <b>{prev.mentions}/{prev.trials} → {snap.mentions}/{snap.trials}</b>
          {' · '}공백 <b>{prev.gaps}/{prev.measured} → {snap.gaps}/{snap.measured}칸</b>
          {snap.measured === prev.measured && ` (${sign(snap.gaps - prev.gaps)}칸)`}
        </p>
      )}
    </div>
  );
}

export function WatchList() {
  const [items, setItems] = useState([]);
  useEffect(() => { setItems(Object.values(read()).map((x) => x.latest).filter(Boolean)); }, []);
  if (!items.length) return (
    <section className="watchlist empty">
      <h2>☆ 내 관심 브랜드</h2>
      <p className="muted">아직 저장한 브랜드가 없어요. 리포트에서 <b>☆ 관심 브랜드로 저장</b>을 누르면 여기에 모이고, 매주 일요일 갱신 뒤 다시 열면 지난번 본 주 대비 언급·공백 변화를 보여 드려요. 이 브라우저에만 저장돼요(알림은 보내지 않아요).</p>
    </section>
  );
  return (
    <section className="watchlist">
      <h2>내 관심 브랜드</h2>
      <p className="muted">이 브라우저에 저장한 브랜드예요. 눌러서 이번 주 결과와 지난번 본 주를 비교해 보세요.</p>
      <ul>
        {items.map((s) => (
          <li key={s.slug}>
            <a href={`/b/${encodeURIComponent(s.slug)}${s.categoryKey ? `?c=${encodeURIComponent(s.categoryKey)}` : ''}`}><b>{s.name}</b></a>
            <span className="muted"> · {s.category} · 저장한 주 {s.week} · 공백 {s.gaps}/{s.measured}칸</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
