import { ImageResponse } from 'next/og';
import { loadCategory } from '../../../lib/category.js';
import { koreanFont, OG_SIZE } from '../../../lib/og.js';

export const size = OG_SIZE;
export const contentType = 'image/png';
export const revalidate = 21600;
export const alt = '브랜드 AI 레이더 — 업종 판정 지도';

export default async function Image({ params }) {
  const { key } = await params;
  const { category, board } = await loadCategory(decodeURIComponent(key));
  const name = category.name_ko ?? category.key;
  const lead = board.leaders.slice(0, 3).map((l) => `${l.name} ${l.cells}칸`).join(' · ');
  const top = board.dissent.bySurface[0];
  const odd = top ? `다수와 다른 답이 가장 잦은 AI: ${top.label} ${top.against}/${top.of}` : '';
  const lines = [name, `질문 ${board.rows.length}개 · 만장일치 ${board.unanimous} · 갈림 ${board.split}`, lead, odd, `기준 주 ${board.week ?? ''} · 최근 4주 · 출처: GenRank.com`, '브랜드 AI 레이더 · 업종 판정 지도', '가장 많은 칸'];
  const font = await koreanFont(lines.join('') + '0123456789/·:');
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', padding: 60, background: '#f6f7f9', fontFamily: 'KR', color: '#111827' }}>
        <div style={{ fontSize: 28, color: '#2457d6' }}>브랜드 AI 레이더 · 업종 판정 지도</div>
        <div style={{ fontSize: 76, marginTop: 16 }}>{name}</div>
        <div style={{ fontSize: 34, marginTop: 14, color: '#374151' }}>{lines[1]}</div>
        <div style={{ fontSize: 30, marginTop: 22, display: 'flex' }}><span style={{ color: '#6b7280', marginRight: 12 }}>가장 많은 칸</span>{lead}</div>
        {odd && <div style={{ fontSize: 30, marginTop: 14, color: '#c2410c' }}>{odd}</div>}
        <div style={{ fontSize: 24, color: '#6b7280', marginTop: 'auto' }}>{lines[4]}</div>
      </div>
    ),
    { ...OG_SIZE, fonts: [{ name: 'KR', data: font, weight: 700, style: 'normal' }] },
  );
}
