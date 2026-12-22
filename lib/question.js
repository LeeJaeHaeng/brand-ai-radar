import { gr } from './genrank.js';
import { questionBoard } from './analyze.js';

/** 질문 1개의 판정(호출 1건, 6시간 캐시). 없으면 null */
export async function loadQuestion(slug) {
  const res = await gr('/questions/results', { slugs: slug });
  const r = (res.results ?? [])[0];
  return r ? questionBoard(r) : null;
}
