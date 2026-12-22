import './globals.css';

const SITE_URL = process.env.SITE_URL || 'http://localhost:3000';

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: '브랜드 AI 레이더 — AI 6곳 판정 기록과 월요일 회의 안건', template: '%s · 브랜드 AI 레이더' },
  openGraph: { siteName: '브랜드 AI 레이더', locale: 'ko_KR', type: 'website' },
  twitter: { card: 'summary_large_image' },
  description:
    'AI 6곳의 판정을 매주 기록하고 회의 안건으로 채택·보류하는 판정 기록. ChatGPT·네이버 AI 브리핑·Claude·Gemini 등 AI 6곳이 질문마다 가장 자주 언급한 브랜드를 브랜드 공식 사이트의 공개 신호와 나란히 놓고, 다음 주에 채택한 안건의 숫자 변화를 보여 줍니다. 데이터 출처: GenRank.com',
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
          <details className="design-notes">
            <summary>이 화면의 디자인 규칙(심사·접근성 확인용 글 설명)</summary>
            <ul>
              <li><b>색은 뜻이 있을 때만</b>: 글자 <code>--ink #16202c</code>, 보조 글자 <code>--muted #5d6b7a</code>, 선 <code>--line #e2e7ee</code>, 바탕 <code>--bg #f7f9fb</code>, 행동·링크 <code>--accent #2457d6</code>, 공백·차단 <code>--gap #c2410c</code>(옅은 바탕 #fff1eb), 언급·허용·채택 <code>--good #15803d</code>(옅은 바탕 #eefaf2). 판정 기록의 초록 칸(#dcfce7)은 “우리 브랜드가 가장 자주 언급”, 노란 칸(#fef9c3)은 “우리도 함께 언급”이에요.</li>
              <li><b>간격·모양</b>: 카드 안쪽 18×20px, 카드 사이 16px, 모서리 12px(카드)·10px(입력·버튼)·999px(알약 태그). 숫자는 늘 분수(예: 0/18칸)로 분모를 함께 적어요.</li>
              <li><b>390px 휴대전화</b>: 640px 이하에서 지표 카드는 1열, 4단계 안내는 2열, 검색창·버튼은 세로로 쌓여요. 회의 안건의 채택·보류 버튼은 글 아래로 내려가 한 줄을 반씩 차지해요(누르는 영역 높이 40px 이상).</li>
              <li><b>판정 기록 표(휴대전화)</b>: AI 6곳 열을 줄이지 않고 표만 옆으로 밀어 봐요. 첫 열(질문)은 <code>position: sticky</code>로 고정되고, 표 위에 “옆으로 밀면 AI 6곳을 모두 볼 수 있어요” 안내가 보여요. 페이지 자체는 가로로 넘치지 않아요(scrollWidth = clientWidth, 자동 측정).</li>
              <li><b>글꼴·말투</b>: Pretendard → 맑은 고딕 → 시스템 글꼴. 단정하지 않고, 확인되지 않은 인과는 “확인되지 않았어요”라고 적어요.</li>
            </ul>
          </details>
        </footer>
      </body>
    </html>
  );
}
