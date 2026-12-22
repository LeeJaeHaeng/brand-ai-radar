// 브랜드 1개 리포트에 필요한 API 응답을 모은다.
// 호출: overview 1 + matrix 1 + questions 1 + citations 1 + questions/results(질문 수만큼, 최대 MAX_Q) ≈ 10~25건
import { gr } from './genrank.js';
import { pickCategory, diagnose, findGaps, buildChecklist, findings, verdicts, citeLean } from './analyze.js';

export const MAX_Q = 20;

export async function loadReport(slugOrId, wantedCategory) {
  const overview = await gr(`/entities/${encodeURIComponent(slugOrId)}/overview`);
  const entity = overview.entity;
  const categories = overview.categories ?? [];
  const category = pickCategory(categories, wantedCategory);
  if (!category) return { entity, overview, categories, category: null };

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
  return {
    entity, categories, category, diag, gaps, checklist, ledger, lean: citeLean({ citations, surfaces: diag.surfaces }),
    found: findings({ entity, diag, gaps }), computedAt: new Date().toISOString(),
    weekStart: matrix?.meta?.week_start ?? overview?.meta?.week_start ?? null,
    methodology: matrix?.meta?.methodology_version ?? null,
  };
}
