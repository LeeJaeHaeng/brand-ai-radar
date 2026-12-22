import { SlowNotice } from '../../slow.jsx';

export default function Loading() {
  return (
    <div className="loading">
      <SlowNotice what="느린 응답 안내 — 질문 하나의 AI 6곳 판정을 불러오는 중이에요" steps={['GenRank.com 질문별 최근 4주 답변 기록 1건 (questions/results)']} />
      <div className="skel" /><div className="skel short" />
    </div>
  );
}
