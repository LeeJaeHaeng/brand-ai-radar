// 업종 판정 지도 1장에 필요한 호출: questions 1 + questions/results 1 (6시간 캐시)
import { gr } from './genrank.js';
import { categoryBoard } from './analyze.js';
import { MAX_Q } from './report.js';

export async function loadCategory(key) {
  const qlist = await gr(`/categories/${encodeURIComponent(key)}/questions`, { limit: 200 });
  const questions = (qlist.questions ?? []).filter((q) => q.status !== 'retired' && !q.region_id).slice(0, MAX_Q);
  const results = questions.length ? await gr('/questions/results', { slugs: questions.map((q) => q.slug).join(',') }) : { results: [] };
  return { category: qlist.category ?? { key }, total: qlist.total ?? questions.length, board: categoryBoard({ questions, results: results.results ?? [] }) };
}
