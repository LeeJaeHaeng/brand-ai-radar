export default function Loading() {
  return (
    <div className="loading" role="status" aria-live="polite">
      <p><b>이 질문에 대한 AI 6곳의 판정을 불러오는 중이에요…</b></p>
      <p className="muted">GenRank.com에서 최근 4주 답변 기록을 가져와요. 처음에는 몇 초 걸릴 수 있고, 6시간 동안은 바로 열려요.</p>
      <div className="skel" /><div className="skel short" />
    </div>
  );
}
