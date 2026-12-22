// 순수 함수 — API 응답을 화면 3개(진단·공백·개선 체크리스트)용 값으로 바꾼다.
// 규칙: AI별 "순위"라고 말하지 않는다. 언급 횟수·언급률·평균 순위만 쓴다.
import { botsFor, robotsVerdict } from './sitecheck.js';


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
  const add = (level, title, detail, evidence, actions = [], todo = null) => items.push({ level, title, detail, evidence, actions, todo });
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
      [robotsLink, { type: 'copy', label: '허용 예시 줄 복사', text: robotsAllow(blockedKeys(reading.crawlers, SEARCH_BOTS)), note: '사이트 담당자와 확인한 뒤 robots.txt에 넣으세요.' }], 'robots.txt에서 막힌 검색 봇 확인하기');
    const f = blocked(reading.crawlers, AI_FETCH_BOTS);
    if (f.length) add('important', 'AI 검색·사용자 요청 봇이 막혀 있어요', `${f.join(', ')} — 이 봇들은 AI가 답을 만들 때 페이지를 읽으러 와요. 막혀 있으면 그 AI가 답을 만들 때 사이트를 읽지 못할 수 있어요. 의도한 설정인지 확인해 보세요.`, `${site.host}/robots.txt`,
      [robotsLink, { type: 'copy', label: '허용 예시 줄 복사', text: robotsAllow(blockedKeys(reading.crawlers, AI_FETCH_BOTS)), note: '의도한 차단이 아니라면, 사이트 담당자와 확인한 뒤 robots.txt에 넣으세요.' }], 'robots.txt에서 막힌 AI 검색 봇 확인하기');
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
      `${withJosa(s.label, '이', '가')} 인용한 출처에서 ${entity.name} 정보가 맞는지 확인하기 (빠진 질문 ${s.gaps}개)`,
    );
    items[items.length - 1].surface = s.surface;
  }

  // 빠진 질문에 답하는 FAQ 틀(답은 비워 둔다 — 지어내지 않는다)
  const faqQs = (gaps?.rows ?? []).filter((r) => r.near && r.gaps > 0).sort((a, b) => b.gaps - a.gaps).slice(0, 5);
  if (faqQs.length) {
    add('check', `빠진 질문 ${faqQs.length}개에 답하는 FAQ 틀`,
      `AI 답변에서 ${withJosa(entity.name, '이', '가')} 빠진 질문을 사이트 FAQ 틀(schema.org FAQPage)로 만들었어요. 답 자리는 비워 뒀으니 ${entity.name}에 대해 사실인 내용으로만 채우세요. 구조화 데이터가 AI 언급을 늘린다는 근거는 확인되지 않았어요 — 손님에게도 쓸모 있는 답일 때만 쓰세요.`,
      `최근 4주 공백이 많은 질문 순`,
      [{ type: 'copy', label: 'FAQ 틀 복사(JSON-LD)', text: faqDraft(entity.name, faqQs.map((r) => r.text)) }],
      `빠진 질문 ${faqQs.length}개로 사이트 FAQ 틀 만들기 (답은 사실만 채우기)`);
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

/** 판정 기록: 질문 × AI 칸마다 그 AI가 가장 자주 언급한 브랜드(언급 수, 같으면 평균 위치가 앞선 쪽).
 *  "순위"가 아니라 "가장 자주 언급"이다. 언급이 하나도 없는 칸은 top:null.
 *  rows 는 findGaps 와 같은 질문 순서(near 먼저)를 따른다. */
export function verdicts({ entity, surfaces, questions = [], results = [], nearSlugs }) {
  const byQ = new Map(results.map((r) => [r.question?.slug, r]));
  const rows = questions.map((q) => {
    const r = byQ.get(q.slug);
    const cells = r?.cells_4w?.cells ?? [];
    const names = new Map((r?.entities ?? []).map((e) => [e.id, e]));
    const per = surfaces.map((s) => {
      const sc = cells.filter((c) => c.model_id === s.id && c.mentions > 0)
        .sort((a, b) => b.mentions - a.mentions || (a.mean_rank ?? 99) - (b.mean_rank ?? 99));
      const t = sc[0];
      const top = t ? { id: t.entity_id, name: names.get(t.entity_id)?.name ?? '', slug: names.get(t.entity_id)?.slug ?? null, mentions: t.mentions, trials: t.trials } : null;
      const mine = cells.find((c) => c.model_id === s.id && c.entity_id === entity.id);
      return { surface: s.id, label: s.label, top, ours: top?.id === entity.id, mentioned: (mine?.mentions ?? 0) > 0 };
    });
    const tops = per.filter((c) => c.top);
    const distinct = [...new Map(tops.map((c) => [c.top.id, c.top])).values()];
    return {
      slug: q.slug, text: q.text, near: nearSlugs ? nearSlugs.has(q.slug) : true, cells: per,
      decided: tops.length, distinct: distinct.length,
      unanimous: tops.length >= 2 && distinct.length === 1 ? distinct[0] : null,
    };
  });
  rows.sort((a, b) => Number(b.near) - Number(a.near));
  const near = rows.filter((r) => r.near);
  const decided = near.flatMap((r) => r.cells.filter((c) => c.top));
  const tally = new Map();
  for (const c of decided) {
    const t = tally.get(c.top.id) ?? { ...c.top, cells: 0 };
    t.cells += 1; tally.set(c.top.id, t);
  }
  const leaders = [...tally.values()].sort((a, b) => b.cells - a.cells);
  // 의견이 가장 갈린 질문: 서로 다른 브랜드를 꼽은 수가 가장 많은 질문(3곳 이상 갈릴 때만)
  const split = near.filter((r) => r.distinct >= 3).sort((a, b) => b.distinct - a.distinct || b.decided - a.decided)[0] ?? null;
  // 경쟁사 독점: 같은 경쟁사 한 곳이 측정된 AI 모두에서 언급됐는데, 이 브랜드는 그중 절반 이상에서 빠진 질문
  let lockout = null;
  for (const r of near) {
    const res = byQ.get(r.slug);
    const cells = res?.cells_4w?.cells ?? [];
    const measured = surfaces.filter((s) => cells.some((c) => c.model_id === s.id && (c.trials ?? 0) > 0));
    if (measured.length < 3) continue;
    const missing = measured.filter((s) => !cells.some((c) => c.model_id === s.id && c.entity_id === entity.id && c.mentions > 0)).length;
    if (missing * 2 < measured.length) continue;
    const names = new Map((res?.entities ?? []).map((e) => [e.id, e]));
    const ids = new Set(cells.filter((c) => c.mentions > 0 && c.entity_id !== entity.id).map((c) => c.entity_id));
    for (const id of ids) {
      const hit = measured.filter((s) => cells.some((c) => c.model_id === s.id && c.entity_id === id && c.mentions > 0)).length;
      if (hit !== measured.length) continue;
      const total = cells.filter((c) => c.entity_id === id).reduce((n, c) => n + (c.mentions ?? 0), 0);
      const cand = { slug: r.slug, text: r.text, rival: { id, name: names.get(id)?.name ?? '', slug: names.get(id)?.slug ?? null }, of: measured.length, missing, total };
      if (!lockout || cand.missing > lockout.missing || (cand.missing === lockout.missing && cand.total > lockout.total)) lockout = cand;
    }
  }
  return {
    rows,
    summary: {
      cells: decided.length,
      ours: decided.filter((c) => c.ours).length,
      leaders: leaders.slice(0, 3),
      unanimous: near.filter((r) => r.unanimous).length,
      questions: near.length,
    },
    split, lockout,
  };
}

/** 인용 쏠림: 같은 주 같은 업종 질문에 답하면서 AI마다 어떤 출처 유형을 인용했나.
 *  분모는 그 AI의 답변 수(citations.answers). 유형 하나에서 AI 간 차이가 가장 큰 것을 고른다. */
export function citeLean({ citations, surfaces }) {
  const ans = new Map((citations?.answers ?? []).map((a) => [a.model_id, a.answers ?? 0]));
  let best = null;
  for (const t of citations?.types ?? []) {
    const per = surfaces
      .map((s) => ({ ...s, n: t.by_model?.find((m) => m.model_id === s.id)?.responses ?? 0, answers: ans.get(s.id) ?? 0 }))
      .filter((x) => x.answers > 0);
    if (per.length < 2) continue;
    const hi = per.reduce((a, b) => (b.n / b.answers > a.n / a.answers ? b : a));
    const lo = per.reduce((a, b) => (b.n / b.answers < a.n / a.answers ? b : a));
    const gap = hi.n / hi.answers - lo.n / lo.answers;
    if (gap >= 0.4 && (!best || gap > best.gap)) best = { type: t.type, label: SOURCE_TYPES[t.type] ?? t.type, hi, lo, gap };
  }
  if (!best) return null;
  // 그 유형에서 가장 많이 인용된 도메인(예시)
  const dom = (citations?.domains ?? []).filter((d) => d.type === best.type).sort((a, b) => (b.responses ?? 0) - (a.responses ?? 0))[0];
  return { ...best, domain: dom?.domain ?? null, week: citations?.week_start ?? null };
}

/** 질문 한 개의 판정판: AI마다 가장 자주 언급한 브랜드 상위 n개(언급 수/질문 수) */
export function questionBoard(result, n = 5) {
  const cells = result?.cells_4w?.cells ?? [];
  const names = new Map((result?.entities ?? []).map((e) => [e.id, e]));
  const models = (result?.models ?? []).slice().sort((a, b) => (b.weight ?? 0) - (a.weight ?? 0)).map((m) => ({ id: m.model_id, label: surfaceLabel(m.model_id, m.name) }));
  const boards = models.map((m) => {
    const sc = cells.filter((c) => c.model_id === m.id);
    const trials = Math.max(0, ...sc.map((c) => c.trials ?? 0));
    const picks = sc.filter((c) => c.mentions > 0)
      .sort((a, b) => b.mentions - a.mentions || (a.mean_rank ?? 99) - (b.mean_rank ?? 99))
      .slice(0, n)
      .map((c) => ({ id: c.entity_id, name: names.get(c.entity_id)?.name ?? '', slug: names.get(c.entity_id)?.slug ?? null, mentions: c.mentions, trials: c.trials, meanRank: c.mean_rank ?? null }));
    return { ...m, trials, picks };
  });
  const tops = boards.filter((b) => b.picks[0]).map((b) => b.picks[0]);
  const distinct = new Set(tops.map((t) => t.id)).size;
  // AI 여러 곳에서 함께 언급된 브랜드(몇 곳에서 언급됐나)
  const reach = new Map();
  for (const b of boards) for (const p of b.picks) {
    const r = reach.get(p.id) ?? { ...p, ais: 0 };
    r.ais += 1; reach.set(p.id, r);
  }
  return {
    question: result?.question ?? null,
    week: result?.week_start ?? null,
    boards,
    decided: tops.length,
    unanimous: tops.length >= 2 && distinct === 1 ? tops[0] : null,
    distinct,
    widest: [...reach.values()].sort((a, b) => b.ais - a.ais || b.mentions - a.mentions).slice(0, 3),
  };
}

/** 교차표: AI 6곳 × (판정 기록 칸, 그 AI가 페이지를 읽는 봇의 robots 판정, 그 AI가 가장 많이 인용한 출처 유형).
 *  site 는 lib/sitecheck.js checkSite() 결과(브랜드 사이트를 직접 읽은 것). 인과는 단정하지 않는다. */
export function crossTable({ ledger, surfaces, citations, site }) {
  const near = (ledger?.rows ?? []).filter((r) => r.near);
  const ans = new Map((citations?.answers ?? []).map((a) => [a.model_id, a.answers ?? 0]));
  const groups = site?.robots?.groups ?? [];
  return surfaces.map((s) => {
    const cells = near.map((r) => r.cells.find((c) => c.surface === s.id)).filter(Boolean);
    const decided = cells.filter((c) => c.top).length;
    const answers = ans.get(s.id) ?? 0;
    let cite = null;
    if (answers > 0) {
      // '기타'는 뜻이 없어서, 다른 유형이 있으면 그쪽을 먼저 고른다
      for (const t of [...(citations?.types ?? [])].sort((x, y) => Number(x.type === 'other') - Number(y.type === 'other'))) {
        const n = t.by_model?.find((m) => m.model_id === s.id)?.responses ?? 0;
        if (n > 0 && (!cite || (n > cite.n && !(t.type === 'other' && cite.type !== 'other')))) cite = { type: t.type, label: SOURCE_TYPES[t.type] ?? t.type, n, answers };
      }
    }
    const bots = site ? botsFor(s.id).map((ua) => ({ ua, verdict: site.robots?.found ? robotsVerdict(groups, ua) : 'open' })) : [];
    return {
      surface: s.id, label: s.label, questions: near.length, decided,
      ours: cells.filter((c) => c.ours).length, mentioned: cells.filter((c) => c.mentioned).length,
      bots, cite,
    };
  });
}

/** 회의 안건 후보: 이번 주 발견·교차표·바로 해 볼 것을 "결정할 일" 한 줄씩으로 바꾼다.
 *  metrics 는 다음 주에 다시 열었을 때 비교할 숫자(키 → { label, value, of }). */
export function buildAgenda({ entity, ledger, lean, found, quick = [], cross = [], site, odd }) {
  const items = [];
  const metrics = {};
  const name = entity.name;
  const near = (ledger?.rows ?? []).filter((r) => r.near);
  if (ledger?.summary?.cells) metrics.all = { label: `판정 기록에서 ${withJosa(name, '이', '가')} 가장 자주 언급된 칸`, value: ledger.summary.ours, of: ledger.summary.cells };
  for (const r of near) {
    metrics[`q:${r.slug}`] = { label: `“${r.text}”에서 ${withJosa(name, '을', '를')} 언급한 AI`, value: r.cells.filter((c) => c.mentioned).length, of: r.decided };
  }
  for (const x of cross) {
    metrics[`ai:${x.surface}`] = { label: `${x.label}에서 ${withJosa(name, '이', '가')} 언급된 질문`, value: x.mentioned, of: x.questions };
  }
  if (ledger?.lockout) {
    const l = ledger.lockout;
    items.push({
      id: `lockout:${l.slug}`, kind: '경쟁사 독점',
      title: `“${l.text}” — ${withJosa(l.rival.name, '이', '가')} AI ${l.of}곳 모두에서 언급, ${withJosa(name, '은', '는')} ${l.missing}곳에서 빠짐. 이 질문에 답이 되는 내용이 우리 사이트·FAQ에 있는지 확인`,
      why: `GenRank.com 최근 4주 · AI ${l.of}곳 기준`, metric: `q:${l.slug}`,
    });
  }
  if (ledger?.split) {
    const s = ledger.split;
    items.push({
      id: `split:${s.slug}`, kind: '의견 갈림',
      title: `“${s.text}” — AI ${s.decided}곳이 브랜드 ${s.distinct}곳으로 갈림. 공략할 질문으로 둘지 결정`,
      why: `GenRank.com 최근 4주 · AI ${s.decided}곳 기준`, metric: `q:${s.slug}`,
    });
  }
  if (lean) {
    items.push({
      id: `lean:${lean.type}`, kind: '인용 쏠림',
      title: `${withJosa(lean.hi.label, '이', '가')} ${lean.label} 출처를 많이 인용(답변 ${lean.hi.answers}개 중 ${lean.hi.n}개)${lean.domain ? ` — ${lean.domain}의 ${name} 정보 점검 담당 정하기` : ''}`,
      why: `GenRank.com 인용 기록 · 기준 주 ${lean.week ?? '—'} · 인과는 확인되지 않음`, metric: `ai:${lean.hi.id}`,
    });
  }
  // 혼자 다른 AI 가 우리를 꼽았거나, 다수가 우리인데 한 AI 만 다른 브랜드를 꼽은 질문
  for (const l of (odd?.loners ?? []).filter((x) => x.odd.top.id === entity.id || x.majority.id === entity.id).slice(0, 2)) {
    const mine = l.odd.top.id === entity.id;
    items.push({
      id: `odd:${l.slug}`, kind: '혼자 다른 AI',
      title: mine
        ? `“${l.text}” — AI ${l.of}곳 중 ${l.odd.label}만 ${withJosa(name, '을', '를')} 가장 자주 언급. ${withJosa(l.odd.label, '이', '가')} 인용한 출처가 무엇인지 확인`
        : `“${l.text}” — ${l.majN}곳이 ${withJosa(name, '을', '를')} 꼽았는데 ${l.odd.label}만 ${withJosa(l.odd.top.name, '을', '를')} 꼽음. 그 AI 답변 원문 확인`,
      why: `GenRank.com 최근 4주 · AI ${l.of}곳 기준 · 다수와 다르다는 것은 틀렸다는 뜻이 아님`, metric: `q:${l.slug}`,
    });
  }
  for (const t of (found?.takers ?? []).slice(0, 1)) {
    items.push({
      id: `taker:${t.id}`, kind: '빈칸의 브랜드',
      title: `우리가 빠진 칸에서 ${withJosa(t.name, '이', '가')} ${t.cells}칸 언급 — 그 질문들의 AI 답변 원문을 함께 읽어 보기`,
      why: `같은 경쟁 구도 질문의 공백 ${found.gapCells}칸 기준`, metric: null,
    });
  }
  // 교차표: 우리가 많이 빠진 AI 인데 그 AI 의 봇이 막혀 있으면 안건으로
  for (const x of cross) {
    const bad = x.bots.filter((b) => b.verdict === 'blocked');
    if (!bad.length) continue;
    items.push({
      id: `bot:${x.surface}`, kind: '사이트 신호',
      title: `${site?.host ?? '사이트'} robots.txt가 ${bad.map((b) => b.ua).join('·')}를 막고 있음(${x.label}이 페이지를 읽는 봇) — 의도한 설정인지 사이트 담당자 확인`,
      why: `브랜드 사이트 직접 확인 · ${x.label}에서 언급된 질문 ${x.mentioned}/${x.questions}`, metric: `ai:${x.surface}`,
    });
  }
  if (site && !site.sitemap?.found) {
    items.push({ id: 'site:sitemap', kind: '사이트 신호', title: `${site.host}에 사이트맵이 보이지 않음 — 사이트 담당자와 확인`, why: '브랜드 사이트 직접 확인(/sitemap.xml, robots.txt의 Sitemap 줄)', metric: null });
  }
  for (const q of quick) {
    // AI 하나에 걸린 할 일만 그 AI 숫자를 붙인다(같은 숫자를 여러 안건에 반복하지 않는다)
    items.push({ id: `todo:${q.todo}`, kind: '바로 해 볼 것', title: q.todo, why: q.evidence ?? '리포트 ③ 점검', metric: q.surface ? `ai:${q.surface}` : null });
  }
  const seen = new Set();
  return { items: items.filter((it) => (seen.has(it.id) ? false : seen.add(it.id))), metrics };
}

/** 혼자 다른 AI: 질문마다 AI 다수가 가장 자주 언급한 브랜드(과반)를 정하고,
 *  ① 한 곳만 다른 브랜드를 꼽은 질문(5:1 같은) ② AI마다 다수와 다른 답을 한 비율을 센다.
 *  rows: [{ slug, text, cells: [{ surface, label, top: { id, name, slug } | null }] }] */
export function dissent(rows = []) {
  const per = new Map();
  const loners = [];
  let counted = 0;
  for (const r of rows) {
    const tops = r.cells.filter((c) => c.top);
    if (tops.length < 3) continue;
    const cnt = new Map();
    for (const c of tops) cnt.set(c.top.id, (cnt.get(c.top.id) ?? 0) + 1);
    const sorted = [...cnt.entries()].sort((a, b) => b[1] - a[1]);
    const [majId, majN] = sorted[0];
    if (majN * 2 <= tops.length || (sorted[1] && sorted[1][1] === majN)) continue; // 과반이 없으면 세지 않는다
    counted += 1;
    const majority = tops.find((c) => c.top.id === majId).top;
    for (const c of tops) {
      const p = per.get(c.surface) ?? { surface: c.surface, label: c.label, with: 0, against: 0 };
      if (c.top.id === majId) p.with += 1; else p.against += 1;
      per.set(c.surface, p);
    }
    if (majN === tops.length - 1) {
      const odd = tops.find((c) => c.top.id !== majId);
      loners.push({ slug: r.slug, text: r.text, majority, majN, of: tops.length, odd: { surface: odd.surface, label: odd.label, top: odd.top } });
    }
  }
  const bySurface = [...per.values()].map((p) => ({ ...p, of: p.with + p.against }))
    .sort((a, b) => b.against / b.of - a.against / a.of || b.against - a.against);
  // 가장 자주 혼자 다른 답을 한 AI(외톨이 질문 수 기준)
  const lonerCount = new Map();
  for (const l of loners) lonerCount.set(l.odd.surface, (lonerCount.get(l.odd.surface) ?? 0) + 1);
  return { questions: counted, loners, bySurface, lonerCount: Object.fromEntries(lonerCount) };
}

/** 업종 판정 지도: 업종 질문마다 AI별 가장 자주 언급한 브랜드 + 만장일치/갈림 + 혼자 다른 AI */
export function categoryBoard({ questions = [], results = [] }) {
  const byQ = new Map(results.map((r) => [r.question?.slug, r]));
  const rows = questions.map((q) => {
    const b = questionBoard(byQ.get(q.slug), 3);
    return {
      slug: q.slug, text: q.text, intent: q.intent ?? null,
      cells: b.boards.map((x) => ({ surface: x.id, label: x.label, top: x.picks[0] ?? null, trials: x.trials })),
      decided: b.decided, distinct: b.distinct, unanimous: b.unanimous,
    };
  }).filter((r) => r.cells.length);
  const surfaces = rows[0]?.cells.map((c) => ({ id: c.surface, label: c.label })) ?? [];
  const tally = new Map();
  for (const r of rows) for (const c of r.cells) if (c.top) {
    const t = tally.get(c.top.id) ?? { ...c.top, cells: 0, questions: new Set() };
    t.cells += 1; t.questions.add(r.slug); tally.set(c.top.id, t);
  }
  const leaders = [...tally.values()].map((t) => ({ id: t.id, name: t.name, slug: t.slug, cells: t.cells, questions: t.questions.size }))
    .sort((a, b) => b.cells - a.cells).slice(0, 5);
  return {
    rows, surfaces, leaders,
    cells: rows.reduce((n, r) => n + r.cells.filter((c) => c.top).length, 0),
    unanimous: rows.filter((r) => r.unanimous).length,
    split: rows.filter((r) => !r.unanimous && r.decided >= 2).length,
    week: results[0]?.week_start ?? null,
    dissent: dissent(rows),
  };
}
