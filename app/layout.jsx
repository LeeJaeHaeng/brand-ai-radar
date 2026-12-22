import './globals.css';

const SITE_URL = process.env.SITE_URL || 'http://localhost:3000';

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: '브랜드 AI 레이더 — 월요일 회의 전 AI 6곳의 판정 기록', template: '%s · 브랜드 AI 레이더' },
  description:
    '프랜차이즈·병원 마케터가 월요일 주간 회의 전에 여는 AI 판정 기록. ChatGPT·네이버 AI 브리핑·Claude·Gemini 등 AI 6곳이 질문마다 어떤 브랜드를 가장 자주 언급했는지, 우리가 빠진 칸과 바로 해 볼 일을 보여 줍니다. 데이터 출처: GenRank.com',
};

export default function RootLayout({ children }) {
  return (
    <html lang="ko">
      <body>
        <header className="top">
          <a href="/" className="logo">브랜드 AI 레이더</a>
          <span className="tag">AI 6곳의 판정 기록</span>
        </header>
        <main>{children}</main>
        <footer className="foot">
          <p>
            <b>출처: <a href="https://www.genrank.com" target="_blank" rel="noopener">GenRank.com</a></b> — AI 서비스의 브랜드 추천을 매주 측정한 데이터를 씁니다.
            AI 추천 순위·언급은 품질이나 판매 순위가 아닙니다. 협찬·광고 없음.
          </p>
        </footer>
      </body>
    </html>
  );
}
