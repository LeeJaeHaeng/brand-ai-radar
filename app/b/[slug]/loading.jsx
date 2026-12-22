export default function Loading() {
  return (
    <div className="loading" role="status" aria-live="polite">
      <p><b>AI 6곳의 판정 기록을 불러오는 중이에요…</b></p>
      <p className="muted">GenRank.com에서 이 업종 질문 최대 20개의 최근 4주 답변 기록을 가져와요. 처음 여는 브랜드는 5~10초쯤 걸릴 수 있고, 한 번 계산하면 6시간 동안은 바로 열려요.</p>
      <div className="skel" /><div className="skel" /><div className="skel short" />
    </div>
  );
}
