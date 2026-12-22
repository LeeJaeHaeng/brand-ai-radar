import { SlowNotice } from '../../slow.jsx';

// 리포트 첫 계산은 GenRank.com 호출 10~25건 + 브랜드 사이트 4건이 필요하다 — 무엇을 기다리는지 먼저 보여 준다
export default function Loading() {
  return (
    <div className="loading">
      <SlowNotice
        what="느린 응답 안내 — AI 6곳의 판정 기록과 회의 안건을 계산하는 중이에요"
        steps={[
          'GenRank.com 브랜드 정보 1건 (entities/{slug}/overview)',
          '업종 순위·질문 목록·인용 출처 3건 (categories/{key}/matrix · questions · citations)',
          '질문별 최근 4주 답변 기록 1건, 질문 최대 20개 (questions/results)',
          '브랜드 공식 사이트 공개 신호 4건 (robots.txt · sitemap.xml · llms.txt · 첫 화면)',
        ]}
      />
      <div className="skel" /><div className="skel" /><div className="skel short" />
    </div>
  );
}
