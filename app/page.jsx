export default function Home() {
  return (
    <section className="hero">
      <h1>AI가 우리 브랜드를 추천하나요?</h1>
      <p className="lead">
        ChatGPT, 네이버 AI 브리핑, Claude, Gemini, 구글 AI 개요, 네이버 AI탭 — AI 6곳의 실제 답변을 매주 측정한 GenRank.com 데이터로
        <b> 어디서 언급되는지</b>, <b>어떤 질문에서 빠지는지</b>, <b>무엇을 점검하면 되는지</b> 보여 드려요.
      </p>
      <form action="/search" method="get" className="search">
        <input name="q" placeholder="브랜드 이름 또는 웹사이트 주소 (예: 유디치과, udh.co.kr)" required minLength={2} maxLength={100} aria-label="브랜드 이름 또는 웹사이트 주소" />
        <button type="submit">진단하기</button>
      </form>
      <ol className="steps">
        <li><b>① 진단</b> — 업종 안에서 AI별 언급 횟수와 경쟁 브랜드</li>
        <li><b>② 공백</b> — 질문 × AI 표에서 우리 브랜드가 빠진 칸과, 그 자리에 대신 나온 브랜드</li>
        <li><b>③ 점검</b> — robots.txt·사이트맵과 그 AI가 많이 인용한 출처로 만든 체크리스트</li>
      </ol>
    </section>
  );
}
