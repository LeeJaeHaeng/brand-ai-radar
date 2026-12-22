// 먼저 맞혀 보기: 답을 가린 문제(setup)와 정답(key)을 나눠 만든다. 순수 함수(브라우저에서도 씀).

/** questionBoard() 결과 → 문제: AI 목록과 보기(브랜드). 어느 AI가 어느 브랜드인지는 넣지 않는다. */
export function guessSetup(board, max = 6) {
  const surfaces = board.boards.map((b) => ({ id: b.id, label: b.label }));
  const reach = new Map();
  for (const b of board.boards) for (const p of b.picks) {
    const r = reach.get(p.id) ?? { id: p.id, name: p.name, slug: p.slug, ais: 0, mentions: 0 };
    r.ais += 1; r.mentions += p.mentions; reach.set(p.id, r);
  }
  const tops = new Set(board.boards.map((b) => b.picks[0]?.id).filter(Boolean));
  const picked = [...reach.values()].filter((r) => tops.has(r.id));
  const others = [...reach.values()].filter((r) => !tops.has(r.id)).sort((a, b) => b.ais - a.ais || b.mentions - a.mentions);
  const options = [...picked, ...others].slice(0, Math.max(max, picked.length))
    .map(({ id, name, slug }) => ({ id, name, slug }))
    .sort((a, b) => a.name.localeCompare(b.name, 'ko')); // 순서로 답이 새지 않게 가나다순
  return { question: board.question ? { slug: board.question.slug, text: board.question.text, categories: board.question.categories ?? [] } : null, week: board.week, surfaces, options };
}

/** 정답: AI마다 가장 자주 언급한 브랜드(언급 수가 같으면 평균 순위가 앞선 쪽 — 판정 기록과 같은 기준).
 *  언급 수와 평균 순위까지 같거나 언급이 없으면 제외(맞힘 분모에서 뺌). */
export function guessKey(board) {
  const key = {};
  for (const b of board.boards) {
    const [p, q] = b.picks;
    if (!p) key[b.id] = { status: 'none' };
    else if (q && q.mentions === p.mentions && (q.meanRank ?? null) === (p.meanRank ?? null)) key[b.id] = { status: 'tie', top: p, with: q };
    else key[b.id] = { status: 'ok', top: p };
  }
  return key;
}

/** 채점: hit / miss / excluded(동률·언급 없음) / skip(안 고름). 분모는 hit+miss. */
export function scoreGuess(surfaces, key, guesses = {}) {
  const rows = surfaces.map((s) => {
    const k = key[s.id] ?? { status: 'none' };
    const g = guesses[s.id] ?? null;
    let result;
    if (k.status !== 'ok') result = 'excluded';
    else if (!g) result = 'skip';
    else result = g === k.top.id ? 'hit' : 'miss';
    return { surface: s.id, label: s.label, guess: g, key: k, result };
  });
  const n = (r) => rows.filter((x) => x.result === r).length;
  return { rows, hit: n('hit'), miss: n('miss'), of: n('hit') + n('miss'), excluded: n('excluded'), skip: n('skip') };
}

/** 틀린 칸 → 회의 안건 Markdown */
export function guessMarkdown({ question, week, score, options, decisions = {}, url, now }) {
  const name = (id) => options.find((o) => o.id === id)?.name ?? '—';
  const misses = score.rows.filter((r) => r.result === 'miss');
  const line = (r) => `- “${question.text}” — ${r.label}는 **${r.key.top.name}**를 가장 자주 언급(최근 4주 ${r.key.top.mentions}/${r.key.top.trials}), 우리 예상은 ${name(r.guess)}. ${r.label} 답변이 인용한 출처 확인`;
  const adopted = misses.filter((r) => decisions[r.surface] === 'adopt');
  const held = misses.filter((r) => decisions[r.surface] === 'hold');
  const open = misses.filter((r) => !decisions[r.surface]);
  const out = [
    `# 먼저 맞혀 보기 결과 — “${question.text}”`,
    '',
    `- 기준 주 ${week ?? '—'} · 최근 4주 · 출처: GenRank.com`,
    `- 우리 팀 예상: ${score.of}칸 중 ${score.hit}칸 맞힘` + (score.excluded ? ` (동률·언급 없음 ${score.excluded}칸은 분모에서 제외)` : '') + (score.skip ? ` · 안 고른 칸 ${score.skip}` : ''),
    '',
  ];
  if (adopted.length) out.push('## 채택', ...adopted.map(line), '');
  if (held.length) out.push('## 보류', ...held.map(line), '');
  if (open.length) out.push('## 아직 정하지 않음', ...open.map(line), '');
  if (!misses.length) out.push('예상이 모두 맞았어요. 이번 주 이 질문에서 따로 다룰 안건은 없어요.', '');
  out.push(`출처: GenRank.com 질문별 답변 기록 · ${url ?? ''}${now ? ` · ${now}` : ''}`, 'AI 추천·언급은 품질이나 판매 순위가 아니에요.');
  return out.join('\n');
}
