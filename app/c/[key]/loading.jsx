import { SlowNotice } from '../../slow.jsx';

export default function Loading() {
  return (
    <div className="loading">
      <SlowNotice what="느린 응답 안내 — 업종 판정 지도를 불러오는 중이에요"
        steps={['GenRank.com 업종 질문 목록 1건 (categories/{key}/questions)', '질문별 최근 4주 답변 기록 1건, 질문 최대 20개 (questions/results)']} />
      <div className="skel" /><div className="skel" /><div className="skel short" />
    </div>
  );
}
