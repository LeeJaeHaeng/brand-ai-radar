import { notFound } from 'next/navigation';
import { loadQuestion } from '../../../lib/question.js';
import { guessSetup } from '../../../lib/guess.js';
import { GenRankError } from '../../../lib/genrank.js';
import { Guess } from '../../guess.jsx';

export const revalidate = 21600;

async function load(params) {
  const { slug } = await params;
  try {
    const board = await loadQuestion(decodeURIComponent(slug));
    if (!board || !board.boards.length) notFound();
    return guessSetup(board);
  } catch (e) {
    if (e instanceof GenRankError && (e.status === 404 || e.status === 410)) notFound();
    throw e;
  }
}

// 메타데이터에도 정답(브랜드 이름)을 넣지 않는다
export async function generateMetadata({ params }) {
  try {
    const s = await load(params);
    const url = `/g/${encodeURIComponent(s.question.slug)}`;
    const title = `“${s.question.text}” — AI ${s.surfaces.length}곳은 누구를 꼽았을까? 먼저 맞혀 보기`;
    const description = `AI ${s.surfaces.length}곳이 이 질문에 가장 자주 언급한 브랜드를 30초 안에 먼저 맞혀 보고, 틀린 칸을 회의 안건으로 가져가세요. 기준 주 ${s.week ?? '—'}, 출처: GenRank.com`;
    return { title, description, alternates: { canonical: url }, openGraph: { type: 'article', url, title, description, locale: 'ko_KR', siteName: '브랜드 AI 레이더' }, twitter: { card: 'summary_large_image' } };
  } catch {
    return { title: '먼저 맞혀 보기' };
  }
}

export default async function GuessPage({ params }) {
  let s;
  try {
    s = await load(params);
  } catch (e) {
    if (e?.digest?.startsWith?.('NEXT_')) throw e; // notFound() 등은 그대로 넘긴다
    const msg = e instanceof GenRankError && e.status === 429 ? '오늘 GenRank.com 조회 한도를 다 썼어요. 내일 다시 열어 주세요.'
      : e instanceof GenRankError && e.status === 504 ? 'GenRank.com 응답이 12초 안에 오지 않아 멈췄어요. 1~2분 뒤 다시 열어 주세요.'
      : '데이터를 불러오지 못했어요. 잠시 뒤 다시 시도해 주세요.';
    return <p className="note">{msg}</p>;
  }
  return <Guess {...s} />;
}
