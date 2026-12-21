import { ImageResponse } from 'next/og';
import { koreanFont, OG_SIZE } from '../lib/og.js';

export const size = OG_SIZE;
export const contentType = 'image/png';
export const alt = '브랜드 AI 레이더 — AI가 우리 브랜드를 추천하나요?';

export default async function Image() {
  const t1 = 'AI가 우리 브랜드를 추천하나요?';
  const t2 = 'ChatGPT · 네이버 AI 브리핑 · Claude · Gemini · 구글 AI 개요 · 네이버 AI탭';
  const t3 = '① 진단  ② 공백(빠진 질문 × AI, 대신 나온 브랜드)  ③ 점검';
  const t4 = '브랜드 AI 레이더 · 출처: GenRank.com';
  const font = await koreanFont(t1 + t2 + t3 + t4);
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: 70, background: '#f6f7f9', fontFamily: 'KR', color: '#111827' }}>
        <div style={{ fontSize: 32, color: '#2563eb' }}>브랜드 AI 레이더</div>
        <div style={{ fontSize: 72, marginTop: 16 }}>{t1}</div>
        <div style={{ fontSize: 28, color: '#374151', marginTop: 28 }}>{t2}</div>
        <div style={{ fontSize: 30, marginTop: 18 }}>{t3}</div>
        <div style={{ fontSize: 24, color: '#6b7280', marginTop: 48 }}>{t4}</div>
      </div>
    ),
    { ...OG_SIZE, fonts: [{ name: 'KR', data: font, weight: 700, style: 'normal' }] },
  );
}
