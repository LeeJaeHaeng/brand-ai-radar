import './globals.css';

const SITE_URL = process.env.SITE_URL || 'http://localhost:3000';

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: '브랜드 AI 레이더 — AI 추천에서 빠진 곳 찾기', template: '%s · 브랜드 AI 레이더' },
  description:
    'ChatGPT·네이버 AI 브리핑·Claude·Gemini 등 AI 6곳이 우리 브랜드를 언급하는지, 어떤 질문에서 빠지는지, 무엇을 고치면 되는지 보여 줍니다. 데이터 출처: GenRank.com',
};

export default function RootLayout({ children }) {
  return (
    <html lang="ko">
      <body>
        <header className="top">
          <a href="/" className="logo">브랜드 AI 레이더</a>
          <span className="tag">AI 추천 공백 진단</span>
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
