// 맞혀 보기 정답: '공개'를 누른 뒤에만 브라우저가 부른다(문제 페이지 HTML에는 정답이 없다).
import { loadQuestion } from '../../../../lib/question.js';
import { guessKey } from '../../../../lib/guess.js';
import { GenRankError } from '../../../../lib/genrank.js';

export async function GET(_req, { params }) {
  const { slug } = await params;
  try {
    const board = await loadQuestion(decodeURIComponent(slug));
    if (!board) return Response.json({ error: 'NOT_FOUND' }, { status: 404 });
    return Response.json({ week: board.week, key: guessKey(board) }, { headers: { 'Cache-Control': 'public, s-maxage=21600, stale-while-revalidate=3600', 'X-Robots-Tag': 'noindex' } });
  } catch (e) {
    const status = e instanceof GenRankError ? e.status : 502;
    return Response.json({ error: 'UPSTREAM', status }, { status: status === 429 ? 429 : 502 });
  }
}
