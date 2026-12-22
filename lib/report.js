// 브랜드 1개 리포트에 필요한 API 응답을 모은다.
// 호출: overview 1 + matrix 1 + questions 1 + citations 1 + questions/results(질문 수만큼, 최대 MAX_Q) ≈ 10~25건
import { gr } from './genrank.js';
import { pickCategory, diagnose, findGaps, buildChecklist, findings, verdicts, citeLean, crossTable, buildAgenda, dissent } from './analyze.js';
import { checkSite, normalizeHost } from './sitecheck.js';

export const MAX_Q = 20;

// 바로 해 볼 것: 버튼이 있는 점검 항목에서 앞의 3개. 복사 버튼(FAQ 틀·robots 줄) 하나를 먼저 넣어 종류가 겹치지 않게 한다
export function quickActions(checklist) {
  const withActs = checklist.filter((it) => it.actions?.length && it.todo);
  const copyFirst = withActs.find((it) => it.actions.some((a) => a.type === 'copy'));
  return [...(copyFirst ? [copyFirst] : []), ...withActs.filter((it) => it !== copyFirst)].slice(0, 3);
}

export async function loadReport(slugOrId, wantedCategory, siteInput) {
  const overview = await gr(`/entities/${encodeURIComponent(slugOrId)}/overview`);
  const entity = overview.entity;
  const categories = overview.categories ?? [];
  const category = pickCategory(categories, wantedCategory);
  if (!category) return { entity, overview, categories, category: null };

  // 브랜드 사이트: GenRank.com 에 등록된 주소가 먼저, 없으면 사용자가 넣은 주소(?site=)
  const siteHost = normalizeHost(entity.site?.host ?? '') ?? normalizeHost(siteInput ?? '');
  const sitePromise = siteHost ? checkSite(siteHost) : Promise.resolve(null);
  const [matrix, qlist, citations] = await Promise.all([
    gr(`/categories/${encodeURIComponent(category.key)}/matrix`, { pin: entity.id, limit: 15 }),
    gr(`/categories/${encodeURIComponent(category.key)}/questions`, { limit: 200 }),
    gr(`/categories/${encodeURIComponent(category.key)}/citations`, { limit: 20 }),
  ]);
  // 국가 지수의 활성 질문만(지역 질문은 region_id 가 필요해 1차 범위에서 제외)
  const questions = (qlist.questions ?? []).filter((q) => q.status !== 'retired' && !q.region_id).slice(0, MAX_Q);
  const results = questions.length ? await gr('/questions/results', { slugs: questions.map((q) => q.slug).join(',') }) : { results: [] };

  const diag = diagnose({ entity, category, matrix, overview });
  const gaps = findGaps({ entity, surfaces: diag.surfaces, questions, results: results.results ?? [], rivals: (overview.co_mentions ?? []).map((c) => c.id) });
  const checklist = buildChecklist({ entity, site: entity.site, citations, gaps, category });
  const ledger = verdicts({ entity, surfaces: diag.surfaces, questions, results: results.results ?? [], nearSlugs: new Set(gaps.rows.filter((r) => r.near).map((r) => r.slug)) });
  const lean = citeLean({ citations, surfaces: diag.surfaces });
  const found = findings({ entity, diag, gaps });
  const site = await sitePromise;
  const cross = crossTable({ ledger, surfaces: diag.surfaces, citations, site });
  const quick = quickActions(checklist);
  const odd = dissent((ledger?.rows ?? []).filter((r) => r.near));
  return {
    entity, categories, category, diag, gaps, checklist, ledger, lean, found, quick, site, siteHost,
    siteFromUser: !entity.site?.host && !!siteHost, cross,
    odd, agenda: buildAgenda({ entity, ledger, lean, found, quick, cross, site, odd }),
    computedAt: new Date().toISOString(),
    weekStart: matrix?.meta?.week_start ?? overview?.meta?.week_start ?? null,
    methodology: matrix?.meta?.methodology_version ?? null,
  };
}
