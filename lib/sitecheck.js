// GenRank.com 바깥의 두 번째 데이터: 브랜드 공식 사이트가 공개한 신호를 서버가 직접 읽는다.
// 읽는 것: /robots.txt, /llms.txt, /sitemap.xml, 첫 화면의 JSON-LD 종류. 쓰지 않고 읽기만 한다.
// 순수 함수(parseRobots·robotsVerdict·jsonLdTypes·normalizeHost·botsFor)는 테스트로 확인한다.

// AI 서비스가 답을 만들 때 페이지를 읽으러 오는 봇(각 회사 공개 문서 기준)
const SURFACE_BOTS = [
  [/openai|chatgpt|gpt/i, ['OAI-SearchBot', 'ChatGPT-User']],
  [/anthropic|claude/i, ['Claude-SearchBot', 'Claude-User']],
  [/google-ai-overview/i, ['Googlebot']],
  [/gemini/i, ['Googlebot', 'Google-Extended']],
  [/naver/i, ['Yeti']],
];
export const botsFor = (surfaceId) => SURFACE_BOTS.find(([re]) => re.test(surfaceId))?.[1] ?? [];

/** robots.txt → [{ agents: ['*', 'gptbot'], rules: [{ allow, path }] }] */
export function parseRobots(text = '') {
  const groups = [];
  let cur = null;
  let lastWasAgent = false;
  for (const raw of String(text).split(/\r?\n/)) {
    const line = raw.replace(/#.*/, '').trim();
    const m = line.match(/^([A-Za-z-]+)\s*:\s*(.*)$/);
    if (!m) continue;
    const key = m[1].toLowerCase();
    const val = m[2].trim();
    if (key === 'user-agent') {
      if (!lastWasAgent || !cur) { cur = { agents: [], rules: [] }; groups.push(cur); }
      cur.agents.push(val.toLowerCase());
      lastWasAgent = true;
    } else if (key === 'allow' || key === 'disallow') {
      if (cur) cur.rules.push({ allow: key === 'allow', path: val });
      lastWasAgent = false;
    } else {
      lastWasAgent = false;
    }
  }
  return groups;
}

/** 봇 하나의 판정: 'blocked'(사이트 전체 차단) | 'partial'(일부 경로 제외) | 'open' */
export function robotsVerdict(groups, ua) {
  const u = ua.toLowerCase();
  let mine = groups.filter((g) => g.agents.some((a) => a !== '*' && (a === u || u.startsWith(a))));
  if (!mine.length) mine = groups.filter((g) => g.agents.includes('*'));
  const rules = mine.flatMap((g) => g.rules).filter((r) => r.path !== '' || r.allow);
  const rootBlock = rules.some((r) => !r.allow && r.path === '/');
  const rootAllow = rules.some((r) => r.allow && (r.path === '/' || r.path === '/*'));
  if (rootBlock && !rootAllow) return 'blocked';
  if (rules.some((r) => !r.allow && r.path)) return 'partial';
  return 'open';
}

/** HTML 안의 <script type="application/ld+json"> 에서 @type 모으기 */
export function jsonLdTypes(html = '') {
  const types = new Set();
  const re = /<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let m;
  const walk = (v) => {
    if (Array.isArray(v)) return v.forEach(walk);
    if (!v || typeof v !== 'object') return;
    const t = v['@type'];
    if (typeof t === 'string') types.add(t);
    else if (Array.isArray(t)) t.forEach((x) => typeof x === 'string' && types.add(x));
    if (v['@graph']) walk(v['@graph']);
  };
  while ((m = re.exec(html))) {
    try { walk(JSON.parse(m[1].trim())); } catch { /* 깨진 JSON-LD 는 건너뛴다 */ }
  }
  return [...types];
}

/** 사용자가 넣은 주소 → 검증된 호스트(공개 도메인만). 아니면 null */
export function normalizeHost(input) {
  if (typeof input !== 'string') return null;
  let s = input.trim().toLowerCase();
  if (!s) return null;
  s = s.replace(/^https?:\/\//, '').split(/[/?#]/)[0].replace(/:\d+$/, '').replace(/\.$/, '');
  if (s.length > 253) return null;
  if (!/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/.test(s)) return null; // IP·localhost·밑줄 거절
  if (/(^|\.)(local|localhost|internal|lan|home|corp|test|invalid|example)$/.test(s)) return null;
  return s;
}

const UA = 'BrandAIRadar/1.0 (+https://brand-ai-radar.vercel.app; read-only robots/llms/sitemap check)';

async function getText(url, limit = 400_000) {
  try {
    const res = await fetch(url, {
      headers: { 'user-agent': UA, accept: 'text/plain,text/html,application/xml;q=0.9,*/*;q=0.5' },
      redirect: 'follow',
      signal: AbortSignal.timeout(6000),
      next: { revalidate: 21600 },
    });
    const type = res.headers.get('content-type') ?? '';
    const text = res.ok ? (await res.text()).slice(0, limit) : '';
    return { status: res.status, type, text };
  } catch {
    return { status: 0, type: '', text: '' };
  }
}

/** 브랜드 사이트 공개 신호를 한 번에 읽는다(요청 4건, 6시간 캐시) */
export async function checkSite(host) {
  const h = normalizeHost(host);
  if (!h) return null;
  const base = `https://${h}`;
  const [robots, llms, sitemap, home] = await Promise.all([
    getText(`${base}/robots.txt`, 200_000),
    getText(`${base}/llms.txt`, 20_000),
    getText(`${base}/sitemap.xml`, 20_000),
    getText(`${base}/`),
  ]);
  const robotsFound = robots.status === 200 && !/html/i.test(robots.type) && !/^\s*</.test(robots.text);
  const groups = robotsFound ? parseRobots(robots.text) : [];
  const sitemapInRobots = robotsFound && /^\s*sitemap\s*:/im.test(robots.text);
  const sitemapFound = sitemap.status === 200 && /<(urlset|sitemapindex)[\s>]/i.test(sitemap.text);
  return {
    host: h,
    checkedAt: new Date().toISOString(),
    reachable: home.status > 0,
    home: { status: home.status },
    robots: { status: robots.status, found: robotsFound, groups },
    llms: { status: llms.status, found: llms.status === 200 && !/html/i.test(llms.type) && !/^\s*</.test(llms.text) && llms.text.trim().length > 0 },
    sitemap: { found: sitemapFound || sitemapInRobots, via: sitemapFound ? 'sitemap.xml' : sitemapInRobots ? 'robots.txt' : null },
    jsonld: { types: home.status === 200 ? jsonLdTypes(home.text) : [] },
  };
}
