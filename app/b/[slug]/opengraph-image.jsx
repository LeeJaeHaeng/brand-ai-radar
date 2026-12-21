import { ImageResponse } from 'next/og';
import { loadSummary } from '../../../lib/summary.js';
import { koreanFont, OG_SIZE } from '../../../lib/og.js';

export const size = OG_SIZE;
export const contentType = 'image/png';
export const revalidate = 21600;
export const alt = '브랜드 AI 레이더 — AI 추천 공백 진단';

export default async function Image({ params }) {
  const { slug } = await params;
  const s = await loadSummary(decodeURIComponent(slug));
  const lines = [
    `${s.name}`,
    `${s.category ?? ''} · 기준 주 ${s.week ?? ''}`,
    `AI ${s.surfaces}곳 중 ${s.seenOn}곳 언급`,
    `최근 4주 ${s.trials}번 중 ${s.mentions}번`,
    `공백 ${s.gaps}/${s.measured}칸`,
    '브랜드 AI 레이더 · AI 추천 공백 진단 · 출처: GenRank.com',
  ];
  const font = await koreanFont(lines.join('') + '0123456789/·:칸언급한최근4주공백출처');
  const box = { display: 'flex', flexDirection: 'column', border: '2px solid #e5e7eb', borderRadius: 18, padding: '22px 26px', marginRight: 18, background: '#fff' };
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', padding: 60, background: '#f6f7f9', fontFamily: 'KR', color: '#111827' }}>
        <div style={{ fontSize: 30, color: '#2563eb' }}>브랜드 AI 레이더 · AI 추천 공백 진단</div>
        <div style={{ fontSize: 76, marginTop: 18 }}>{lines[0]}</div>
        <div style={{ fontSize: 30, color: '#6b7280', marginTop: 6 }}>{lines[1]}</div>
        <div style={{ display: 'flex', marginTop: 40 }}>
          <div style={box}><span style={{ fontSize: 56 }}>{`${s.seenOn}/${s.surfaces}`}</span><span style={{ fontSize: 26, color: '#6b7280' }}>언급한 AI</span></div>
          <div style={box}><span style={{ fontSize: 56 }}>{`${s.mentions}/${s.trials}`}</span><span style={{ fontSize: 26, color: '#6b7280' }}>최근 4주 언급</span></div>
          <div style={box}><span style={{ fontSize: 56, color: '#c2410c' }}>{`${s.gaps}/${s.measured}칸`}</span><span style={{ fontSize: 26, color: '#6b7280' }}>공백</span></div>
        </div>
        <div style={{ fontSize: 24, color: '#6b7280', marginTop: 'auto' }}>출처: GenRank.com</div>
      </div>
    ),
    { ...OG_SIZE, fonts: [{ name: 'KR', data: font, weight: 700, style: 'normal' }] },
  );
}
