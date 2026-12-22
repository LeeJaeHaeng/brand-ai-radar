// 리포트 한 장에서 첫 화면 카드·공유 그림·관심 브랜드 저장에 쓰는 요약만 뽑는다
import { loadReport } from './report.js';

export function summarize(r) {
  const g = r.gaps.summary;
  const near = r.gaps.rows.filter((q) => q.near && q.gaps > 0).sort((a, b) => b.gaps - a.gaps);
  const top = near[0];
  const insteadOf = (row) => {
    const names = new Map();
    for (const c of row?.cells ?? []) for (const x of c.instead) names.set(x.name, (names.get(x.name) ?? 0) + x.mentions);
    return [...names.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([n]) => n);
  };
  const first = r.checklist.find((c) => c.level === 'important') ?? r.checklist[0];
  return {
    slug: r.entity.slug,
    name: r.entity.name,
    category: r.category?.name_ko ?? null,
    categoryKey: r.category?.key ?? null,
    week: r.weekStart ?? null,
    seenOn: r.diag.seenOn,
    surfaces: r.diag.surfaces.length,
    mentions: r.diag.total.mentions,
    trials: r.diag.total.trials,
    rank: r.diag.rank ?? null,
    totalBrands: r.diag.totalBrands ?? null,
    gaps: g.gaps,
    measured: g.measured,
    nearQuestions: g.nearQuestions,
    otherQuestions: g.otherQuestions,
    topGap: top ? { slug: top.slug, text: top.text, gaps: top.gaps, of: top.cells.filter((c) => c.status === 'gap' || c.status === 'seen').length, instead: insteadOf(top) } : null,
    taker: r.found?.takers?.[0] ? { name: r.found.takers[0].name, slug: r.found.takers[0].slug, cells: r.found.takers[0].cells, of: r.found.gapCells } : null,
    firstCheck: first ? { level: first.level, title: first.title } : null,
    siteFact: siteFact(r),
    ledger: r.ledger?.summary?.cells ? { cells: r.ledger.summary.cells, ours: r.ledger.summary.ours, leader: r.ledger.summary.leaders.find((l) => l.id !== r.entity.id) ?? null, lockout: r.ledger.lockout ? { text: r.ledger.lockout.text, slug: r.ledger.lockout.slug, rival: r.ledger.lockout.rival.name, of: r.ledger.lockout.of } : null } : null,
  };
}

/** GenRank 판정 × 공식 사이트 공개 신호 한 줄에 필요한 것(사이트를 읽지 못했으면 null) */
export function siteFact(r) {
  const site = r.site;
  if (!site?.reachable) return null;
  const signals = [
    ['robots.txt', site.robots?.found],
    ['사이트맵', site.sitemap?.found],
    ['구조화 데이터', (site.jsonld?.types ?? []).length > 0],
    ['llms.txt', site.llms?.found],
  ].map(([label, ok]) => ({ label, ok: !!ok }));
  const cross = r.cross ?? [];
  return {
    host: site.host,
    fromUser: !!r.siteFromUser,
    checkedAt: site.checkedAt,
    signals,
    found: signals.filter((s) => s.ok).length,
    blocked: cross.filter((x) => x.bots.some((b) => b.verdict === 'blocked')).map((x) => x.label),
    ais: cross.length,
  };
}

export async function loadSummary(slug, category, site) {
  return summarize(await loadReport(slug, category, site));
}
