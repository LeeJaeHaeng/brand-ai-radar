import { ImageResponse } from 'next/og';
import { gr } from '../../../lib/genrank.js';
import { questionBoard } from '../../../lib/analyze.js';
import { koreanFont, OG_SIZE } from '../../../lib/og.js';

export const size = OG_SIZE;
export const contentType = 'image/png';
export const revalidate = 21600;
export const alt = '브랜드 AI 레이더 — 질문 하나의 AI 6곳 판정';

export default async function Image({ params }) {
  const { slug } = await params;
  const res = await gr('/questions/results', { slugs: decodeURIComponent(slug) });
  const q = questionBoard((res.results ?? [])[0]);
  const text = q.question?.text ?? '';
  const verdict = q.unanimous ? `만장일치 · AI ${q.decided}곳 모두 ${q.unanimous.name}` : `갈림 · AI ${q.decided}곳이 브랜드 ${q.distinct}곳으로`;
  const wide = q.widest.map((w) => `${w.name} AI ${w.ais}곳`);
  const lines = [text, verdict, ...wide, `기준 주 ${q.week ?? ''} · 최근 4주`, '브랜드 AI 레이더 · 질문 하나의 판정 · 출처: GenRank.com'];
  const font = await koreanFont(lines.join('') + '“”0123456789·가장많은에이름이오른브랜드');
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', padding: 60, background: '#f6f7f9', fontFamily: 'KR', color: '#111827' }}>
        <div style={{ fontSize: 28, color: '#2457d6' }}>브랜드 AI 레이더 · 질문 하나의 판정</div>
        <div style={{ fontSize: text.length > 24 ? 52 : 62, marginTop: 18 }}>{`“${text}”`}</div>
        <div style={{ fontSize: 36, marginTop: 24, color: q.unanimous ? '#15803d' : '#c2410c' }}>{verdict}</div>
        <div style={{ display: 'flex', marginTop: 28, fontSize: 28, color: '#374151' }}>
          <span style={{ marginRight: 12 }}>가장 많은 AI에 이름이 오른 브랜드:</span>
          <span>{wide.join(' · ')}</span>
        </div>
        <div style={{ fontSize: 24, color: '#6b7280', marginTop: 'auto' }}>{`기준 주 ${q.week ?? ''} · 최근 4주 · 출처: GenRank.com`}</div>
      </div>
    ),
    { ...OG_SIZE, fonts: [{ name: 'KR', data: font, weight: 700, style: 'normal' }] },
  );
}
