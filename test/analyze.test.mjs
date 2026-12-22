// 판정 로직 단위 테스트 — 아래 값은 sample-response.md 의 응답 "형태"만 따른 합성 데이터다(실제 측정값 아님).
import test from 'node:test';
import assert from 'node:assert/strict';
import { diagnose, findGaps, buildChecklist, pickCategory, categoryTabs, surfaceLabel, withJosa } from '../lib/analyze.js';

const ME = { id: 'me', slug: '우리치과', name: '우리치과' };
const S = ['openai/gpt-6-luna', 'serpapi/naver-ai-overview', 'anthropic/claude-haiku-5.5'];
const matrix = {
  window: { from_week: '2026-11-29', to_week: '2026-12-20' },
  surfaces: S.map((id, i) => ({ model_id: id, name: id, role: 'scored', weight: [50, 30, 20][i] })),
  rows: [
    { id: 'a', slug: 'A', name: 'A치과', rank: 1, total: { trials: 60, mentions: 30 }, cells: S.map((m) => ({ model_id: m, trials: 20, mentions: 10 })) },
    { id: 'me', slug: '우리치과', name: '우리치과', rank: 2, total: { trials: 60, mentions: 4 }, cells: [
      { model_id: S[0], trials: 20, mentions: 0 }, { model_id: S[1], trials: 20, mentions: 4 }, { model_id: S[2], trials: 20, mentions: 0 } ] },
  ],
};
const questions = [
  { slug: 'q1', text: '어린이 치과 추천해 줘', intent: 'best', topic: 'kids', status: 'active' },
  { slug: 'q2', text: '합리적인 가격의 치과는?', intent: null, topic: null, status: 'active' },
];
const results = [
  { question: { slug: 'q1' }, entities: [{ id: 'a', name: 'A치과', slug: 'A' }, { id: 'me', name: '우리치과', slug: '우리치과' }],
    cells_4w: { cells: [
      { entity_id: 'a', model_id: S[0], trials: 4, mentions: 3, mean_rank: 1.3 },
      { entity_id: 'me', model_id: S[1], trials: 4, mentions: 2, mean_rank: 2.5 },
      { entity_id: 'a', model_id: S[2], trials: 4, mentions: 4, mean_rank: 1 },
      { entity_id: 'me', model_id: S[2], trials: 4, mentions: 0, mean_rank: null },
      { entity_id: 'x', model_id: 'serpapi/bing-copilot', trials: 1, mentions: 1, mean_rank: 1 }, // 은퇴 표면 — 무시돼야 함
    ] } },
  // q2: 우리 칸이 아예 없음 → 다른 칸의 trials 로 공백 판정
  { question: { slug: 'q2' }, entities: [{ id: 'a', name: 'A치과', slug: 'A' }],
    cells_4w: { cells: S.map((m) => ({ entity_id: 'a', model_id: m, trials: 4, mentions: 1, mean_rank: 2 })) } },
];

test('표면 이름은 모델 버전이 바뀌어도 서비스 이름으로', () => {
  assert.equal(surfaceLabel('openai/gpt-7'), 'ChatGPT');
  assert.equal(surfaceLabel('serpapi/naver-ai-mode'), '네이버 AI탭');
  assert.equal(surfaceLabel('new/thing', '새 표면'), '새 표면');
});

test('카테고리는 ?c= 우선, 없으면 4주 언급 최다', () => {
  const cats = [{ key: 'implant', mentions_4w: 3, rank: 10 }, { key: 'dental', mentions_4w: 21, rank: 2 }];
  assert.equal(pickCategory(cats).key, 'dental');
  assert.equal(pickCategory(cats, 'implant').key, 'implant');
  assert.equal(pickCategory(cats, 'nope').key, 'dental');
  assert.equal(pickCategory([]), null);
});

test('카테고리: 상위 업종(언급 더 많음)보다 가장 깊은 업종 — 유디치과 실데이터 예외', () => {
  const cats = [
    { key: 'services-health-dental', level: 3, rank: 2, mentions_4w: 21 },
    { key: 'services-health-implant', level: 3, rank: 10, mentions_4w: 11 },
    { key: 'services-health', level: 2, rank: 50, mentions_4w: 32 },
    { key: 'services', level: 1, rank: 323, mentions_4w: 32 },
  ];
  assert.equal(pickCategory(cats).key, 'services-health-dental');
  assert.deepEqual(categoryTabs(cats).map((c) => c.key), ['services-health-dental', 'services-health-implant', 'services-health']);
});

test('진단: 표면별 언급과 언급한 AI 수', () => {
  const d = diagnose({ entity: ME, category: { rank: 2, total: 216 }, matrix, overview: {} });
  assert.equal(d.seenOn, 1);
  assert.deepEqual(d.surfaces.map((s) => s.mentions), [0, 4, 0]);
  assert.equal(d.total.mentions, 4);
  assert.equal(d.rank, 2);
  assert.equal(d.competitors[0].name, 'A치과');
  assert.ok(d.inMatrix);
});

test('공백: 명시적 0과 칸 없음 모두 공백, 대신 나온 브랜드, 은퇴 표면 제외', () => {
  const d = diagnose({ entity: ME, category: {}, matrix, overview: {} });
  const g = findGaps({ entity: ME, surfaces: d.surfaces, questions, results });
  const q1 = g.rows[0].cells.map((c) => c.status);
  assert.deepEqual(q1, ['gap', 'seen', 'gap']);
  assert.equal(g.rows[0].cells[0].instead[0].name, 'A치과');
  assert.equal(g.rows[0].cells[1].meanRank, 2.5);
  assert.deepEqual(g.rows[1].cells.map((c) => c.status), ['gap', 'gap', 'gap']);
  assert.equal(g.summary.measured, 6);
  assert.equal(g.summary.gaps, 5);
  assert.equal(g.rows[0].cells.length, 3); // bing-copilot 열 없음
});

test('공백: 결과가 없는 질문은 unknown 으로 남기고 공백 수에 넣지 않는다', () => {
  const d = diagnose({ entity: ME, category: {}, matrix, overview: {} });
  const g = findGaps({ entity: ME, surfaces: d.surfaces, questions: [{ slug: 'q9', text: '?' }], results: [] });
  assert.deepEqual(g.rows[0].cells.map((c) => c.status), ['unknown', 'unknown', 'unknown']);
  assert.equal(g.summary.gaps, 0);
});

test('체크리스트: 막힌 봇·사이트맵·인용 출처를 중요도 순으로', () => {
  const d = diagnose({ entity: ME, category: {}, matrix, overview: {} });
  const gaps = findGaps({ entity: ME, surfaces: d.surfaces, questions, results });
  const site = { host: 'woori.kr', cited_answers: 0, reading: { status: 200, https: true, robots: 'found', sitemap: false, llms_txt: false,
    crawlers: { googlebot: 'open', yeti: 'closed', 'oai-searchbot': 'closed', gptbot: 'closed', claudebot: 'open' } } };
  const citations = { week_start: '2026-12-20', domains: [
    { domain: 'blog.naver.com', type: 'portal', by_model: [{ model_id: S[0], responses: 0 }, { model_id: S[1], responses: 3 }] },
    { domain: 'dentstat.com', type: 'directory', by_model: [{ model_id: S[0], responses: 5 }] },
  ] };
  const items = buildChecklist({ entity: ME, site, citations, gaps, category: { name_ko: '치과' } });
  const titles = items.map((i) => i.title);
  assert.equal(items[0].level, 'important');
  assert.ok(titles.includes('검색 봇이 막혀 있어요'));
  assert.ok(titles.includes('AI 검색·사용자 요청 봇이 막혀 있어요'));
  assert.ok(titles.includes('학습용 AI 봇 일부를 막고 있어요'));
  assert.ok(titles.includes('사이트맵이 없어요'));
  assert.ok(titles.includes('AI 답변이 브랜드 사이트를 인용하지 않았어요'));
  const chat = items.find((i) => i.title.startsWith('ChatGPT에서 최근 4주 언급되지 않은 질문'));
  assert.ok(chat && chat.detail.includes('dentstat.com'));
  assert.ok(!items.some((i) => i.level === 'good' && i.title.includes('모두 열려')));
  // 순서: important → check → info → good
  const order = { important: 0, check: 1, info: 2, good: 3 };
  assert.deepEqual(items.map((i) => order[i.level]), [...items.map((i) => order[i.level])].sort((a, b) => a - b));
});

test('체크리스트: 웹사이트 없음', () => {
  const items = buildChecklist({ entity: ME, site: null, citations: {}, gaps: { rows: [], summary: { bySurface: [] } } });
  assert.equal(items[0].title, '연결된 웹사이트가 없어요');
});

test('공백: 이 브랜드도 함께 언급되던 브랜드도 안 나온 질문은 공백 수에서 뺀다 — 교촌치킨 실데이터 예외', () => {
  const entity = { id: 'me' };
  const surfaces = [{ id: 'm1', label: 'A' }];
  const questions = [{ slug: 'chicken', text: '치킨' }, { slug: 'burger', text: '버거' }, { slug: 'general', text: '프랜차이즈' }];
  const results = [
    { question: { slug: 'chicken' }, cells_4w: { cells: [{ model_id: 'm1', entity_id: 'me', trials: 4, mentions: 4 }] } },
    { question: { slug: 'burger' }, cells_4w: { cells: [{ model_id: 'm1', entity_id: 'bk', trials: 4, mentions: 4 }] } },
    { question: { slug: 'general' }, cells_4w: { cells: [{ model_id: 'm1', entity_id: 'rival', trials: 4, mentions: 2 }] } },
  ];
  const g = findGaps({ entity, surfaces, questions, results, rivals: ['rival'] });
  assert.deepEqual(g.rows.map((r) => [r.slug, r.near]), [['chicken', true], ['general', true], ['burger', false]]);
  assert.equal(g.summary.measured, 2);
  assert.equal(g.summary.gaps, 1);
  assert.equal(g.summary.otherQuestions, 1);
  // 함께 언급 기록이 없으면 전부 포함(기존 동작)
  assert.equal(findGaps({ entity, surfaces, questions, results }).summary.gaps, 2);
});

test('조사: 받침 유무와 영문 AI 이름', () => {
  assert.equal(withJosa('네이버 AI 브리핑', '이', '가'), '네이버 AI 브리핑이');
  assert.equal(withJosa('구글 AI 개요', '이', '가'), '구글 AI 개요가');
  assert.equal(withJosa('네이버 AI탭', '이', '가'), '네이버 AI탭이');
  assert.equal(withJosa('ChatGPT', '이', '가'), 'ChatGPT가');
  assert.equal(withJosa('Claude', '이', '가'), 'Claude가');
});

// ---- 3차: 이번 주 발견, FAQ 틀, robots 허용 줄
import { findings, faqDraft, robotsAllow } from '../lib/analyze.js';

test('findings: 빠진 칸에서 가장 자주 언급된 브랜드는 칸 수 기준, 자기 자신 제외', () => {
  const cell = (status, instead = []) => ({ status, instead });
  const gaps = { rows: [
    { near: true, slug: 'q1', text: '질문1', seen: 0, gaps: 2, cells: [cell('gap', [{ id: 'b', name: 'B', slug: 'b', mentions: 4 }, { id: 'c', name: 'C', slug: 'c', mentions: 9 }]), cell('gap', [{ id: 'b', name: 'B', slug: 'b', mentions: 1 }])] },
    { near: true, slug: 'q2', text: '질문2', seen: 2, gaps: 0, cells: [cell('seen'), cell('seen')] },
    { near: false, slug: 'q3', text: '다른 분야', seen: 0, gaps: 2, cells: [cell('gap', [{ id: 'z', name: 'Z', mentions: 9 }]), cell('gap', [{ id: 'z', name: 'Z', mentions: 9 }])] },
  ] };
  const diag = { surfaces: [{ label: 'Claude', trials: 32, mentions: 7, rate: 7 / 32 }, { label: 'ChatGPT', trials: 32, mentions: 4, rate: 4 / 32 }] };
  const f = findings({ entity: { id: 'a' }, diag, gaps });
  assert.equal(f.gapCells, 2);
  assert.deepEqual(f.takers.map((t) => [t.name, t.cells]), [['B', 2], ['C', 1]]);
  assert.equal(f.split, null); // 22% vs 13%: 10%p 미만이면 말하지 않는다
  assert.equal(f.strong.slug, 'q2');
  assert.equal(f.strong.of, 2);
});

test('findings: 10%p 이상 갈리면 split', () => {
  const diag = { surfaces: [{ label: 'A', trials: 10, mentions: 5, rate: 0.5 }, { label: 'B', trials: 10, mentions: 1, rate: 0.1 }] };
  const f = findings({ entity: { id: 'x' }, diag, gaps: { rows: [] } });
  assert.equal(f.split.hi.label, 'A');
  assert.equal(f.split.lo.label, 'B');
  assert.equal(f.strong, null);
});

test('faqDraft: 답은 지어내지 않고 채울 자리만', () => {
  const t = faqDraft('교촌치킨', ['치킨 어디가 맛있어?']);
  const json = JSON.parse(t.replace(/^<script[^>]*>\n/, '').replace(/\n<\/script>$/, ''));
  assert.equal(json['@type'], 'FAQPage');
  assert.equal(json.mainEntity[0].name, '치킨 어디가 맛있어?');
  assert.match(json.mainEntity[0].acceptedAnswer.text, /사실인 내용만 채우세요/);
});

test('robotsAllow: 실제 User-agent 이름으로', () => {
  assert.equal(robotsAllow(['oai-searchbot', 'claude-user']), 'User-agent: OAI-SearchBot\nAllow: /\n\nUser-agent: Claude-User\nAllow: /');
});

// ── 4차: 판정 기록 · 인용 쏠림 · 질문 판정판 ──
import { verdicts, citeLean, questionBoard } from '../lib/analyze.js';

const S6 = ['a', 'b', 'c'].map((id) => ({ id, label: id.toUpperCase() }));
const R1 = {
  question: { slug: 'q1', text: '질문1' },
  entities: [{ id: 'me', name: '우리', slug: 'me' }, { id: 'x', name: '경쟁', slug: 'x' }, { id: 'y', name: '다른', slug: 'y' }],
  cells_4w: { cells: [
    { entity_id: 'x', model_id: 'a', trials: 4, mentions: 4, mean_rank: 1 },
    { entity_id: 'x', model_id: 'b', trials: 4, mentions: 3, mean_rank: 2 },
    { entity_id: 'x', model_id: 'c', trials: 4, mentions: 2, mean_rank: 1 },
    { entity_id: 'y', model_id: 'c', trials: 4, mentions: 3, mean_rank: 3 },
    { entity_id: 'me', model_id: 'b', trials: 4, mentions: 0 },
  ] },
};
const R2 = {
  question: { slug: 'q2', text: '질문2' },
  entities: [{ id: 'me', name: '우리', slug: 'me' }, { id: 'x', name: '경쟁', slug: 'x' }, { id: 'y', name: '다른', slug: 'y' }, { id: 'z', name: '셋째', slug: 'z' }],
  cells_4w: { cells: [
    { entity_id: 'me', model_id: 'a', trials: 4, mentions: 2, mean_rank: 1 },
    { entity_id: 'y', model_id: 'b', trials: 4, mentions: 2, mean_rank: 1 },
    { entity_id: 'z', model_id: 'c', trials: 4, mentions: 1, mean_rank: 1 },
    { entity_id: 'me', model_id: 'c', trials: 4, mentions: 1, mean_rank: 2 },
  ] },
};

test('verdicts: 칸마다 가장 자주 언급된 브랜드, 경쟁사 독점·갈린 질문', () => {
  const v = verdicts({ entity: { id: 'me' }, surfaces: S6, questions: [{ slug: 'q1', text: '질문1' }, { slug: 'q2', text: '질문2' }], results: [R1, R2] });
  const q1 = v.rows.find((r) => r.slug === 'q1');
  assert.deepEqual(q1.cells.map((c) => c.top.name), ['경쟁', '경쟁', '다른']); // c는 언급 3 > 2
  assert.equal(q1.unanimous, null);
  assert.equal(v.summary.cells, 6);
  assert.equal(v.summary.ours, 1); // q2 의 a 칸
  assert.equal(v.lockout.rival.name, '경쟁'); // q1: 경쟁이 3곳 모두, 우리는 3곳 모두 빠짐
  assert.equal(v.lockout.missing, 3);
  assert.equal(v.split.slug, 'q2'); // 3곳이 서로 다른 브랜드
  const q2 = v.rows.find((r) => r.slug === 'q2');
  assert.equal(q2.cells[2].mentioned, true); // c 칸: 셋째가 1위지만 우리도 언급
});

test('citeLean: 유형별 AI 간 인용 비율 차이가 40%p 이상일 때만', () => {
  const citations = {
    week_start: '2026-12-20',
    answers: [{ model_id: 'a', answers: 8 }, { model_id: 'b', answers: 8 }],
    types: [
      { type: 'portal', by_model: [{ model_id: 'a', responses: 7 }, { model_id: 'b', responses: 0 }] },
      { type: 'media', by_model: [{ model_id: 'a', responses: 3 }, { model_id: 'b', responses: 2 }] },
    ],
    domains: [{ domain: 'blog.naver.com', type: 'portal', responses: 7 }],
  };
  const l = citeLean({ citations, surfaces: S6.slice(0, 2) });
  assert.equal(l.label, '포털');
  assert.equal(l.hi.id, 'a'); assert.equal(l.hi.n, 7); assert.equal(l.lo.n, 0);
  assert.equal(l.domain, 'blog.naver.com');
  citations.types[0].by_model[0].responses = 2;
  assert.equal(citeLean({ citations, surfaces: S6.slice(0, 2) }), null);
});

test('questionBoard: AI별 상위 브랜드와 만장일치', () => {
  const r = { ...R1, models: [{ model_id: 'a', name: 'GPT' }, { model_id: 'b', name: 'B' }] };
  const q = questionBoard(r);
  assert.equal(q.boards[0].label, 'GPT');
  assert.equal(q.boards[0].picks[0].name, '경쟁');
  assert.equal(q.unanimous.name, '경쟁');
  assert.equal(q.widest[0].ais, 2);
});

// ---- 5차: 사이트 신호·교차표·회의 안건 ----
import { parseRobots, robotsVerdict, jsonLdTypes, normalizeHost, botsFor } from '../lib/sitecheck.js';
import { crossTable, buildAgenda } from '../lib/analyze.js';
import { agendaMarkdown, compareMetric } from '../lib/agenda.js';

test('robots.txt: 봇별 그룹이 있으면 그 그룹, 없으면 * 그룹', () => {
  const g = parseRobots('User-agent: *\nDisallow: /admin\n\nUser-agent: GPTBot\nUser-agent: OAI-SearchBot\nDisallow: /\n\nUser-agent: Yeti\nAllow: /');
  assert.equal(robotsVerdict(g, 'OAI-SearchBot'), 'blocked');
  assert.equal(robotsVerdict(g, 'Claude-SearchBot'), 'partial');
  assert.equal(robotsVerdict(g, 'Yeti'), 'open');
  assert.equal(robotsVerdict(parseRobots('User-agent: Yeti\nAllow: /'), 'Googlebot'), 'open');
  assert.equal(robotsVerdict(parseRobots('User-agent: *\nDisallow:'), 'Googlebot'), 'open');
});

test('JSON-LD 종류: @graph·배열까지, 깨진 JSON은 건너뜀', () => {
  const html = '<script type="application/ld+json">{"@context":"https://schema.org","@graph":[{"@type":"Organization"},{"@type":["WebSite","Thing"]}]}</script><script type="application/ld+json">{oops</script>';
  assert.deepEqual(jsonLdTypes(html).sort(), ['Organization', 'Thing', 'WebSite']);
});

test('주소 검증: 공개 도메인만 받는다', () => {
  assert.equal(normalizeHost('https://www.Kyochon.com/menu?x=1'), 'www.kyochon.com');
  for (const bad of ['localhost', '127.0.0.1', 'http://10.0.0.1/', 'a.local', 'foo', 'x_y.com', '']) assert.equal(normalizeHost(bad), null, bad);
  assert.deepEqual(botsFor('openai/gpt-6-luna'), ['OAI-SearchBot', 'ChatGPT-User']);
  assert.deepEqual(botsFor('serpapi/naver-ai-mode'), ['Yeti']);
});

const S2 = [{ id: 'openai/x', label: 'ChatGPT' }, { id: 'serpapi/naver-ai-overview', label: '네이버 AI 브리핑' }];
const LEDGER = {
  summary: { cells: 4, ours: 1 },
  rows: [
    { slug: 'q1', text: '질문1', near: true, decided: 2, cells: [{ surface: 'openai/x', top: { id: 'b' }, ours: false, mentioned: true }, { surface: 'serpapi/naver-ai-overview', top: { id: 'me' }, ours: true, mentioned: true }] },
    { slug: 'q2', text: '질문2', near: true, decided: 2, cells: [{ surface: 'openai/x', top: { id: 'b' }, ours: false, mentioned: false }, { surface: 'serpapi/naver-ai-overview', top: { id: 'c' }, ours: false, mentioned: false }] },
  ],
};

test('교차표: AI별 판정 칸 + 봇 판정 + 인용 유형(기타보다 다른 유형 먼저)', () => {
  const site = { host: 'x.com', robots: { found: true, groups: parseRobots('User-agent: OAI-SearchBot\nDisallow: /') } };
  const citations = { answers: [{ model_id: 'openai/x', answers: 8 }], types: [{ type: 'other', by_model: [{ model_id: 'openai/x', responses: 7 }] }, { type: 'portal', by_model: [{ model_id: 'openai/x', responses: 3 }] }] };
  const [gpt, naver] = crossTable({ ledger: LEDGER, surfaces: S2, citations, site });
  assert.deepEqual([gpt.mentioned, gpt.questions, gpt.ours, gpt.decided], [1, 2, 0, 2]);
  assert.equal(gpt.bots.find((b) => b.ua === 'OAI-SearchBot').verdict, 'blocked');
  assert.equal(gpt.cite.type, 'portal');
  assert.equal(naver.ours, 1);
  const ag = buildAgenda({ entity: { name: '테스트' }, ledger: LEDGER, cross: [gpt, naver], site, quick: [{ todo: 'FAQ 틀 만들기' }] });
  assert.ok(ag.items.some((i) => i.id === 'bot:openai/x'));
  assert.ok(ag.items.some((i) => i.id === 'site:sitemap'));
  assert.deepEqual(ag.metrics['q:q1'], { label: '“질문1”에서 테스트를 언급한 AI', value: 2, of: 2 });
});

test('회의 안건 Markdown: 채택·보류·미정, 담당, 다음 주 숫자', () => {
  const items = [{ id: 'a', kind: '경쟁사 독점', title: '안건A', why: '근거A', metric: 'all' }, { id: 'b', kind: '의견 갈림', title: '안건B', why: '근거B', metric: 'x' }, { id: 'c', kind: '바로 해 볼 것', title: '안건C', why: '근거C', metric: 'all' }];
  const md = agendaMarkdown({ brand: '테스트', week: '2026-12-20', items, decisions: { a: 'adopt', b: 'hold' }, owners: { a: '브랜드팀' }, metrics: { all: { label: '우리 칸', value: 0, of: 18 } }, now: new Date('2026-12-21T00:00:00Z') });
  assert.match(md, /## 채택 \(1\)\n1\. \[ \] \*\*\[경쟁사 독점\]\*\* 안건A/);
  assert.match(md, /담당: 브랜드팀/);
  assert.match(md, /다음 주에 다시 볼 숫자: 우리 칸 0\/18/);
  assert.match(md, /## 보류 \(1\)\n- \[의견 갈림\] 안건B/);
  assert.match(md, /## 아직 정하지 않음 \(1\)/);
  assert.match(md, /인과는 확인되지 않았습니다/);
  assert.equal(compareMetric({ value: 0, of: 6 }, { value: 2, of: 6 }).dir, 1);
  assert.equal(compareMetric({ value: 0, of: 6 }, { value: 2, of: 5 }).dir, 0);
});

// ---- 7차: 혼자 다른 AI · 업종 판정 지도 ----
import { dissent, categoryBoard } from '../lib/analyze.js';

test('혼자 다른 AI: 5:1 질문과 AI별 다수와 다른 비율, 과반 없으면 제외', () => {
  const S = ['a', 'b', 'c', 'd', 'e', 'f'];
  const row = (slug, picks) => ({ slug, text: slug, cells: S.map((s, i) => ({ surface: s, label: s.toUpperCase(), top: picks[i] ? { id: picks[i], name: picks[i] } : null })) });
  const d = dissent([
    row('q1', ['X', 'X', 'X', 'X', 'X', 'Y']), // f 혼자 다름
    row('q2', ['X', 'X', 'Y', 'Y', 'Z', 'Z']), // 과반 없음 → 제외
    row('q3', ['Z', 'Z', 'Z', 'W', 'Z', 'V']), // 과반 Z(4/6), d·f 다름
  ]);
  assert.equal(d.questions, 2);
  assert.equal(d.loners.length, 1);
  assert.equal(d.loners[0].odd.label, 'F');
  assert.equal(d.loners[0].majority.id, 'X');
  assert.deepEqual(d.bySurface[0], { surface: 'f', label: 'F', with: 0, against: 2, of: 2 });
  assert.equal(d.lonerCount.f, 1);
});

test('업종 판정 지도: 질문별 판정·만장일치 수·가장 많은 칸', () => {
  const models = [{ model_id: 'm1', name: 'GPT' }, { model_id: 'm2', name: 'GPT' }, { model_id: 'm3', name: 'GPT' }];
  const res = (slug, ids) => ({ question: { slug }, week_start: '2026-12-20', models, entities: [{ id: 'x', name: 'X' }, { id: 'y', name: 'Y' }],
    cells_4w: { cells: ids.map((id, i) => ({ model_id: `m${i + 1}`, entity_id: id, mentions: 3, trials: 4 })) } });
  const b = categoryBoard({ questions: [{ slug: 'q1', text: '질문1' }, { slug: 'q2', text: '질문2' }], results: [res('q1', ['x', 'x', 'x']), res('q2', ['x', 'y', 'y'])] });
  assert.equal(b.unanimous, 1);
  assert.equal(b.split, 1);
  assert.equal(b.leaders[0].name, 'X');
  assert.equal(b.leaders[0].cells, 4);
  assert.equal(b.dissent.loners.length, 1);
  assert.equal(b.week, '2026-12-20');
});

// ---- 9차: 먼저 맞혀 보기 ----
import { guessSetup, guessKey, scoreGuess, guessMarkdown } from '../lib/guess.js';

test('맞혀 보기: 보기는 가나다순·정답 포함, 동률/언급 없음은 분모 제외, 틀린 칸이 안건', () => {
  const p = (id, name, m) => ({ id, name, slug: id, mentions: m, trials: 4 });
  const board = {
    question: { slug: 'q1', text: '치킨 순위', categories: ['c'] }, week: '2026-12-20',
    boards: [
      { id: 'a', label: 'ChatGPT', picks: [p('x', '비비큐', 4), p('y', 'bhc', 2)] },
      { id: 'b', label: 'Gemini', picks: [p('y', 'bhc', 4), p('x', '비비큐', 3)] },
      { id: 'c', label: 'Claude', picks: [p('x', '비비큐', 3), p('z', '교촌', 3)] }, // 동률
      { id: 'd', label: '네이버', picks: [] }, // 언급 없음
    ],
  };
  const s = guessSetup(board);
  assert.deepEqual(s.options.map((o) => o.name), ['교촌', '비비큐', 'bhc']);
  assert.equal(JSON.stringify(s).includes('mentions'), false); // 문제에는 언급 수·정답 연결이 없다
  const key = guessKey(board);
  assert.equal(key.c.status, 'tie');
  assert.equal(key.d.status, 'none');
  const sc = scoreGuess(s.surfaces, key, { a: 'x', b: 'x', c: 'x' });
  assert.deepEqual([sc.hit, sc.miss, sc.of, sc.excluded, sc.skip], [1, 1, 2, 2, 0]);
  const md = guessMarkdown({ question: s.question, week: s.week, score: sc, options: s.options, decisions: { b: 'adopt' } });
  assert.match(md, /2칸 중 1칸 맞힘 \(동률·언급 없음 2칸은 분모에서 제외\)/);
  assert.match(md, /## 채택\n- “치킨 순위” — Gemini는 \*\*bhc\*\*를/);
});
