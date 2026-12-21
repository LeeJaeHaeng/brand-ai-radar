// 순수 함수 — API 응답을 화면 3개(진단·공백·개선 체크리스트)용 값으로 바꾼다.
// 규칙: AI별 "순위"라고 말하지 않는다. 언급 횟수·언급률·평균 순위만 쓴다.

const SURFACE_LABELS = [
  [/^openai\//, 'ChatGPT'],
  [/naver-ai-overview/, '네이버 AI 브리핑'],
  [/naver-ai-mode/, '네이버 AI탭'],
  [/^anthropic\//, 'Claude'],
  [/^google\/gemini/, 'Gemini'],
  [/google-ai-overview/, '구글 AI 개요'],
];
export const surfaceLabel = (id, fallback) => SURFACE_LABELS.find(([re]) => re.test(id))?.[1] ?? fallback ?? id;
export const rate = (m, t) => (t > 0 ? m / t : null);

export const SOURCE_TYPES = {
  portal: '포털', social: '소셜', community: '커뮤니티', directory: '지도·디렉터리', shopping: '쇼핑',
  media: '언론', reference: '백과·자료', public: '공공', other: '기타',
};

/** 화면 탭에 보일 업종: 너무 넓은 최상위(level 1)는 빼고, 깊은 업종부터 */
export function categoryTabs(categories = []) {
  const deep = categories.filter((c) => (c.level ?? 99) >= 2);
  return (deep.length ? deep : categories).slice().sort(byPreference);
}
// 가장 깊은 업종(리프) 우선 — 상위 업종은 하위 업종 질문을 모두 묶어 와서(예: 의료 서비스 → 한의원·난임)
// 브랜드와 상관없는 질문으로 공백이 부풀려진다. 같은 깊이면 4주 언급이 많은 쪽, 그다음 순위가 높은 쪽.
const byPreference = (a, b) =>
  (b.level ?? 0) - (a.level ?? 0) || (b.mentions_4w ?? 0) - (a.mentions_4w ?? 0) || (a.rank ?? 1e9) - (b.rank ?? 1e9);

/** 분석할 카테고리: ?c= 로 고른 것, 없으면 가장 깊은 업종 중 4주 언급이 가장 많은 것 */
export function pickCategory(categories = [], wanted) {
  if (wanted) {
    const hit = categories.find((c) => c.key === wanted);
    if (hit) return hit;
  }
  return categories.slice().sort(byPreference)[0] ?? null;
}

/** ① 진단: 카테고리 안에서 AI 표면별 언급 */
export function diagnose({ entity, category, matrix, overview }) {
  const surfaces = (matrix?.surfaces ?? []).map((s) => ({ id: s.model_id, label: surfaceLabel(s.model_id, s.name), weight: s.weight }));
  const rows = matrix?.rows ?? [];
  const mine = rows.find((r) => r.id === entity.id);
  const perSurface = surfaces.map((s) => {
    const c = mine?.cells?.find((x) => x.model_id === s.id);
    const trials = c?.trials ?? 0;
    const mentions = c?.mentions ?? 0;
    return { ...s, trials, mentions, rate: rate(mentions, trials) };
  });
  const trials = mine?.total?.trials ?? perSurface.reduce((n, s) => n + s.trials, 0);
  const mentions = mine?.total?.mentions ?? perSurface.reduce((n, s) => n + s.mentions, 0);
  return {
    window: matrix?.window ?? null,
    surfaces: perSurface,
    seenOn: perSurface.filter((s) => s.mentions > 0).length,
    total: { trials, mentions, rate: rate(mentions, trials) },
    rank: category?.rank ?? mine?.rank ?? null,
    totalBrands: category?.total ?? null,
    inMatrix: Boolean(mine),
    competitors: rows
      .filter((r) => r.id !== entity.id)
      .slice(0, 5)
      .map((r) => ({ id: r.id, slug: r.slug, name: r.name, rank: r.rank, mentions: r.total?.mentions ?? 0, trials: r.total?.trials ?? 0 })),
    coMentions: (overview?.co_mentions ?? []).slice(0, 5),
  };
}

/** ② 공백: 질문 × AI 표면마다 이 브랜드가 언급됐는지. trials>0 && mentions==0 이면 공백
 *  rivals: 이 브랜드와 같은 답변에 자주 함께 나온 브랜드 id(overview.co_mentions).
 *  업종 질문에는 다른 세부 분야 질문이 섞여 온다(예: 외식 프랜차이즈 → 버거·떡볶이·피자).
 *  이 브랜드도, 함께 나오던 브랜드도 한 번도 언급되지 않은 질문은 near:false 로 따로 둔다 —
 *  "관련 없음"이라고 단정하지 않고, 공백 수 계산에서만 빼서 공백이 부풀려지지 않게 한다.
 *  rivals 가 비어 있으면(함께 언급 기록 없음) 모든 질문을 near 로 본다. */
export function findGaps({ entity, surfaces, questions = [], results = [], rivals = [] }) {
  const rivalIds = new Set(rivals);
  const byQ = new Map(results.map((r) => [r.question?.slug, r]));
  const rows = questions.map((q) => {
    const r = byQ.get(q.slug);
    const cells = r?.cells_4w?.cells ?? [];
    const names = new Map((r?.entities ?? []).map((e) => [e.id, e]));
    const per = surfaces.map((s) => {
      const sc = cells.filter((c) => c.model_id === s.id);
      const mine = sc.find((c) => c.entity_id === entity.id);
      // 이 브랜드 칸이 없으면 같은 질문·같은 표면의 다른 칸에서 시도 수를 가져온다(언급 0)
      const trials = mine?.trials ?? Math.max(0, ...sc.map((c) => c.trials ?? 0));
      const mentions = mine?.mentions ?? 0;
      const status = !r ? 'unknown' : trials === 0 ? 'unmeasured' : mentions === 0 ? 'gap' : 'seen';
      const instead =
        status === 'gap'
          ? sc
              .filter((c) => c.mentions > 0)
              .sort((a, b) => b.mentions - a.mentions || (a.mean_rank ?? 99) - (b.mean_rank ?? 99))
              .slice(0, 3)
              .map((c) => ({ id: c.entity_id, name: names.get(c.entity_id)?.name ?? '', slug: names.get(c.entity_id)?.slug ?? null, mentions: c.mentions, trials: c.trials }))
          : [];
      return { surface: s.id, label: s.label, trials, mentions, meanRank: mine?.mean_rank ?? null, status, instead };
    });
    const named = new Set(cells.filter((c) => c.mentions > 0).map((c) => c.entity_id));
    const near = !r || rivalIds.size === 0 || named.has(entity.id) || [...rivalIds].some((id) => named.has(id));
    return {
      slug: q.slug, text: q.text, intent: q.intent ?? null, topic: q.topic ?? null, near,
      cells: per, gaps: per.filter((c) => c.status === 'gap').length, seen: per.filter((c) => c.status === 'seen').length,
    };
  });
  rows.sort((a, b) => Number(b.near) - Number(a.near));
  const all = rows.filter((r) => r.near).flatMap((r) => r.cells);
  const measured = all.filter((c) => c.status === 'gap' || c.status === 'seen');
  return {
    rows,
    summary: {
      measured: measured.length,
      filtered: rivalIds.size > 0,
      nearQuestions: rows.filter((r) => r.near).length,
      otherQuestions: rows.filter((r) => !r.near).length,
      gaps: measured.filter((c) => c.status === 'gap').length,
      bySurface: surfaces.map((s) => {
        const cs = measured.filter((c) => c.surface === s.id);
        return { surface: s.id, label: s.label, gaps: cs.filter((c) => c.status === 'gap').length, measured: cs.length };
      }),
    },
  };
}

// 한국어 조사: 마지막 글자에 받침이 있으면 a(이·은), 없으면 b(가·는). 영문 이름은 읽는 소리 기준
const LATIN_FINAL = { chatgpt: false, claude: false, gemini: false };
export function withJosa(word, a, b) {
  const last = word.trim().slice(-1);
  const code = last.charCodeAt(0) - 0xac00;
  const hasFinal = code >= 0 && code <= 11171 ? code % 28 !== 0 : !!LATIN_FINAL[word.trim().toLowerCase()];
  return word + (hasFinal ? a : b);
}

const SEARCH_BOTS = { googlebot: 'Googlebot', bingbot: 'Bingbot', yeti: '네이버 Yeti', daum: 'Daum' };
// 검색·사용자 요청 때 페이지를 읽는 봇(막으면 AI 답변이 사이트를 못 읽는다)
const AI_FETCH_BOTS = {
  'oai-searchbot': 'OpenAI 검색', 'chatgpt-user': 'ChatGPT 사용자 요청', 'claude-searchbot': 'Claude 검색',
  'claude-user': 'Claude 사용자 요청', 'perplexity-user': 'Perplexity 사용자 요청', perplexitybot: 'PerplexityBot',
};
// 주로 학습용 수집 봇(막는 것은 운영 선택)
const AI_TRAIN_BOTS = {
  gptbot: 'GPTBot', claudebot: 'ClaudeBot', 'google-extended': 'Google-Extended', 'applebot-extended': 'Applebot-Extended',
  'meta-externalagent': 'Meta', bytespider: 'Bytespider', ccbot: 'Common Crawl', amazonbot: 'Amazonbot', applebot: 'Applebot',
};
// robots.txt 에 쓰는 실제 User-agent 이름(허용 예시 복사용)
const UA = {
  googlebot: 'Googlebot', bingbot: 'Bingbot', yeti: 'Yeti', daum: 'Daum',
  'oai-searchbot': 'OAI-SearchBot', 'chatgpt-user': 'ChatGPT-User', 'claude-searchbot': 'Claude-SearchBot',
  'claude-user': 'Claude-User', 'perplexity-user': 'Perplexity-User', perplexitybot: 'PerplexityBot',
};
const blockedKeys = (crawlers, table) => Object.keys(table).filter((k) => crawlers?.[k] && crawlers[k] !== 'open' && UA[k]);
export const robotsAllow = (keys) => keys.map((k) => `User-agent: ${UA[k]}\nAllow: /`).join('\n\n');
const siteSearch = (domain, name) => `https://www.google.com/search?q=${encodeURIComponent(`site:${domain} "${name}"`)}`;

const blocked = (crawlers, table) =>
  Object.entries(table).filter(([k]) => crawlers?.[k] && crawlers[k] !== 'open').map(([k, label]) => `${label}(${crawlers[k] === 'partial' ? '일부' : '차단'})`);

/** ③ 개선 체크리스트: entity.site + 카테고리 인용 출처 + 공백 */
export function buildChecklist({ entity, site, citations, gaps, category }) {
  const items = [];
  const add = (level, title, detail, evidence, actions = []) => items.push({ level, title, detail, evidence, actions });
  const reading = site?.reading;

  if (!site?.host) {
    add('check', '연결된 웹사이트가 없어요', 'GenRank.com에 이 브랜드의 웹사이트가 등록돼 있지 않아 사이트 점검은 건너뛰었어요.');
  } else if (!reading) {
    add('check', '아직 사이트를 읽은 기록이 없어요', `${site.host} 의 robots.txt·사이트맵 정보가 비어 있어요.`);
  } else {
    if (reading.status && reading.status !== 200) add('important', `사이트 첫 페이지가 열리지 않았어요 (HTTP ${reading.status})`, '봇이 첫 페이지를 읽지 못하면 검색·AI 답변이 사이트 내용을 쓰기 어려워요.', site.host);
    if (reading.https === false) add('check', 'HTTPS가 아니에요', '보안 연결(HTTPS)이 아닌 사이트예요.', site.host);
    const s = blocked(reading.crawlers, SEARCH_BOTS);
    const robotsLink = { type: 'link', label: '지금 robots.txt 열어 보기', href: `https://${site.host}/robots.txt` };
    if (s.length) add('important', '검색 봇이 막혀 있어요', `robots.txt에서 ${s.join(', ')} 를 막고 있어요. 검색 노출에 직접 영향을 줘요.`, `${site.host}/robots.txt`,
      [robotsLink, { type: 'copy', label: '허용 예시 줄 복사', text: robotsAllow(blockedKeys(reading.crawlers, SEARCH_BOTS)), note: '사이트 담당자와 확인한 뒤 robots.txt에 넣으세요.' }]);
    const f = blocked(reading.crawlers, AI_FETCH_BOTS);
    if (f.length) add('important', 'AI 검색·사용자 요청 봇이 막혀 있어요', `${f.join(', ')} — 이 봇들은 AI가 답을 만들 때 페이지를 읽으러 와요. 막혀 있으면 그 AI가 답을 만들 때 사이트를 읽지 못할 수 있어요. 의도한 설정인지 확인해 보세요.`, `${site.host}/robots.txt`,
      [robotsLink, { type: 'copy', label: '허용 예시 줄 복사', text: robotsAllow(blockedKeys(reading.crawlers, AI_FETCH_BOTS)), note: '의도한 차단이 아니라면, 사이트 담당자와 확인한 뒤 robots.txt에 넣으세요.' }]);
    const t = blocked(reading.crawlers, AI_TRAIN_BOTS);
    if (t.length) add('info', '학습용 AI 봇 일부를 막고 있어요', `${t.join(', ')} — 좋고 나쁨의 문제가 아니에요. 의도한 설정인지만 확인해 보세요.`, `${site.host}/robots.txt`);
    if (!s.length && !f.length && !t.length && reading.crawlers) add('good', `검색·AI 봇 ${Object.keys(reading.crawlers).length}종 모두 열려 있어요`, 'robots.txt가 검색·AI 봇을 막지 않아요.', `${site.host}/robots.txt`);
    if (reading.sitemap === false) add('check', '사이트맵이 없어요', '사이트맵이 있으면 검색 봇이 페이지를 빠짐없이 찾기 쉬워요.', site.host);
    if (reading.robots && reading.robots !== 'found') add('info', 'robots.txt가 없어요', '없으면 모든 봇이 허용된 것으로 봐요. 막을 것이 없다면 문제는 아니에요.', site.host);
    if (reading.llms_txt === false) add('info', 'llms.txt가 없어요', 'AI용 사이트 안내 파일이에요. 아직 표준은 아니고 효과도 검증되지 않았으니 참고만 하세요.', site.host);
  }

  // AI 답변이 브랜드 사이트를 인용했는지
  if (site?.host) {
    if ((site.cited_answers ?? 0) > 0) add('good', `AI 답변 ${site.cited_answers}건이 브랜드 사이트를 인용했어요`, '최근 측정 주 기준이에요. 인용과 언급의 인과는 확인되지 않았어요.', site.host);
    else add('check', 'AI 답변이 브랜드 사이트를 인용하지 않았어요', '최근 측정 주 기준이에요. 언급되지 않은 질문에 답이 되는 내용(가격·위치·전문 분야 등)이 사이트에 있는지 확인해 보세요.', site.host);
  }

  // 공백이 많은 AI 표면마다: 그 AI가 이 업종 답변에서 인용한 출처(인용 건수 순)
  const domains = citations?.domains ?? [];
  const host = site?.host?.replace(/^www\./, '');
  for (const s of [...(gaps?.summary?.bySurface ?? [])].filter((x) => x.gaps > 0).sort((a, b) => b.gaps - a.gaps).slice(0, 3)) {
    const top = domains
      .map((d) => ({ d, n: d.by_model?.find((m) => m.model_id === s.surface)?.responses ?? 0 }))
      .filter((x) => x.n > 0)
      .sort((a, b) => b.n - a.n)
      .slice(0, 4);
    const examples = gaps.rows.filter((r) => r.near && r.cells.some((c) => c.surface === s.surface && c.status === 'gap')).slice(0, 2).map((r) => `“${r.text}”`);
    const list = top.length ? top.map(({ d, n }) => `${d.domain}(${SOURCE_TYPES[d.type] ?? d.type}, ${n}건)`).join(', ') : '인용 출처 기록 없음';
    const own = host && top.some(({ d }) => d.domain.replace(/^www\./, '') === host);
    add(
      'important',
      `${s.label}에서 최근 4주 언급되지 않은 질문 ${s.gaps}개`,
      `${withJosa(s.label, '이', '가')} ${category?.name_ko ?? '이 업종'} 답변에서 인용한 출처(인용 건수 순): ${list}.${own ? ' 브랜드 사이트도 그중 하나예요.' : ''} 인용과 언급의 인과는 확인되지 않았어요. 이곳의 브랜드 정보가 정확한지 확인해 보세요. 최근 4주 언급되지 않은 질문 예: ${examples.join(' ')}`,
      `카테고리 인용 출처 · ${citations?.week_start ?? ''}`,
      top.slice(0, 3).map(({ d }) => /(^|\.)genrank\.com$/.test(d.domain)
        ? { type: 'link', label: `GenRank.com의 ${entity.name} 페이지`, href: `https://www.genrank.com/ko-kr/e/${encodeURIComponent(entity.slug)}` }
        : { type: 'link', label: `${d.domain}에서 ${entity.name} 찾아보기`, href: siteSearch(d.domain, entity.name) }),
    );
  }

  // 빠진 질문에 답하는 FAQ 틀(답은 비워 둔다 — 지어내지 않는다)
  const faqQs = (gaps?.rows ?? []).filter((r) => r.near && r.gaps > 0).sort((a, b) => b.gaps - a.gaps).slice(0, 5);
  if (faqQs.length) {
    add('check', `빠진 질문 ${faqQs.length}개에 답하는 FAQ 틀`,
      `AI 답변에서 ${withJosa(entity.name, '이', '가')} 빠진 질문을 사이트 FAQ 틀(schema.org FAQPage)로 만들었어요. 답 자리는 비워 뒀으니 ${entity.name}에 대해 사실인 내용으로만 채우세요. 구조화 데이터가 AI 언급을 늘린다는 근거는 확인되지 않았어요 — 손님에게도 쓸모 있는 답일 때만 쓰세요.`,
      `최근 4주 공백이 많은 질문 순`,
      [{ type: 'copy', label: 'FAQ 틀 복사(JSON-LD)', text: faqDraft(entity.name, faqQs.map((r) => r.text)) }]);
  }

  const order = { important: 0, check: 1, info: 2, good: 3 };
  return items.sort((a, b) => order[a.level] - order[b.level]);
}

/** 빠진 질문용 FAQPage JSON-LD 틀. 답은 채울 자리만 표시한다 */
export function faqDraft(name, questions) {
  const json = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: questions.map((q) => ({
      '@type': 'Question',
      name: q,
      acceptedAnswer: { '@type': 'Answer', text: `[${name}에 대해 사실인 내용만 채우세요]` },
    })),
  };
  return `<script type="application/ld+json">\n${JSON.stringify(json, null, 2)}\n</script>`;
}

/** 이번 주 발견: 데이터에서 자동으로 뽑는 사실 3가지(없으면 뺀다)
 *  takers — 우리 공백 칸에 가장 자주 언급된 브랜드(같은 경쟁 구도 질문만)
 *  split  — AI끼리 언급률이 가장 크게 갈리는 곳(10%p 이상 차이일 때만)
 *  strong — 가장 많은 AI가 언급한 질문 */
export function findings({ entity, diag, gaps }) {
  const near = (gaps?.rows ?? []).filter((r) => r.near);
  const gapCells = near.flatMap((r) => r.cells.filter((c) => c.status === 'gap'));
  const by = new Map();
  for (const c of gapCells) for (const x of c.instead) {
    if (!x.name || x.id === entity.id) continue;
    const t = by.get(x.id) ?? { id: x.id, name: x.name, slug: x.slug, cells: 0, mentions: 0 };
    t.cells += 1; t.mentions += x.mentions; by.set(x.id, t);
  }
  const takers = [...by.values()].sort((a, b) => b.cells - a.cells || b.mentions - a.mentions).slice(0, 3);

  const rated = (diag?.surfaces ?? []).filter((s) => s.trials > 0 && s.rate != null);
  let split = null;
  if (rated.length >= 2) {
    const hi = rated.reduce((a, b) => (b.rate > a.rate ? b : a));
    const lo = rated.reduce((a, b) => (b.rate < a.rate ? b : a));
    if (hi.rate - lo.rate >= 0.1) split = { hi, lo };
  }

  const measured = (r) => r.cells.filter((c) => c.status === 'gap' || c.status === 'seen').length;
  const strong = near.filter((r) => r.seen > 0).sort((a, b) => b.seen - a.seen || a.gaps - b.gaps)[0] ?? null;

  return {
    gapCells: gapCells.length,
    takers,
    split,
    strong: strong ? { slug: strong.slug, text: strong.text, seen: strong.seen, of: measured(strong) } : null,
  };
}
