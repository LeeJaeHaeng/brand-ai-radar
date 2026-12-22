// 회의 안건 Markdown 과 지난주 대비 비교 — 브라우저(app/agenda.jsx)에서도 쓰는 순수 함수(다른 모듈을 가져오지 않는다)

// 한글 받침에 맞춘 조사(이/가). 영문 등 받침을 알 수 없으면 '이(가)'
const iga = (w) => { const c = w.trim().slice(-1).charCodeAt(0) - 0xac00; return w + (c >= 0 && c <= 11171 ? (c % 28 ? '이' : '가') : '이(가)'); };

export const fmtMetric = (m) => (m ? `${m.value}/${m.of}` : '—');

/** 지난번 숫자 → 이번 숫자. 분모가 다르면 방향을 단정하지 않는다 */
export function compareMetric(prev, now) {
  if (!prev || !now) return { text: '비교할 숫자가 없어요', dir: 0 };
  const same = prev.of === now.of;
  const dir = same ? Math.sign(now.value - prev.value) : 0;
  return { text: `${fmtMetric(prev)} → ${fmtMetric(now)}${same ? '' : ' (분모가 달라 단순 비교 어려움)'}`, dir };
}

/** 채택/보류 결정 → 월요일 회의 안건 Markdown */
export function agendaMarkdown({ brand, week, category, items, decisions = {}, owners = {}, metrics = {}, site, ledger, url, now = new Date() }) {
  const at = now.toLocaleString('ko-KR', { timeZone: 'Asia/Seoul', dateStyle: 'medium', timeStyle: 'short' });
  const pick = (d) => items.filter((it) => decisions[it.id] === d);
  const adopt = pick('adopt');
  const hold = pick('hold');
  const open = items.filter((it) => !decisions[it.id]);
  const L = [];
  L.push(`# ${brand} — 월요일 AI 검색 회의 안건`);
  L.push('');
  L.push(`- 기준 주: ${week ?? '—'} (GenRank.com, 최근 4주${category ? ` · ${category}` : ''})`);
  L.push(`- 만든 시각: ${at}`);
  if (ledger?.cells) L.push(`- 판정 기록: AI가 브랜드를 언급한 ${ledger.cells}칸 중 ${iga(brand)} 가장 자주 언급된 칸 ${ledger.ours}칸`);
  if (url) L.push(`- 리포트: ${url}`);
  L.push('');
  L.push(`## 채택 (${adopt.length})`);
  if (!adopt.length) L.push('- (없음)');
  adopt.forEach((it, i) => {
    L.push(`${i + 1}. [ ] **[${it.kind}]** ${it.title}`);
    L.push(`   - 근거: ${it.why}`);
    if (metrics[it.metric]) L.push(`   - 다음 주에 다시 볼 숫자: ${metrics[it.metric].label} ${fmtMetric(metrics[it.metric])}`);
    L.push(`   - 담당: ${owners[it.id]?.trim() || '(정하기)'}`);
  });
  L.push('');
  L.push(`## 보류 (${hold.length})`);
  if (!hold.length) L.push('- (없음)');
  hold.forEach((it) => L.push(`- [${it.kind}] ${it.title} — ${it.why}`));
  if (open.length) {
    L.push('');
    L.push(`## 아직 정하지 않음 (${open.length})`);
    open.forEach((it) => L.push(`- [${it.kind}] ${it.title}`));
  }
  L.push('');
  L.push('---');
  L.push(`출처: GenRank.com (AI 6곳 답변 측정)${site?.host ? ` · 브랜드 사이트 직접 확인 ${site.host} (${site.checkedAt ? new Date(site.checkedAt).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul', dateStyle: 'short', timeStyle: 'short' }) : ''})` : ''}`);
  L.push('AI 추천 언급은 품질·판매 순위가 아니며, 인용·사이트 설정과 언급 사이의 인과는 확인되지 않았습니다.');
  return L.join('\n');
}
