'use client';
// 느린 응답 안내: 기다린 시간을 초 단위로 보여 주고, 단계별로 무엇을 기다리는지와 언제 다시 시도하면 되는지 알려 준다.
import { useEffect, useState } from 'react';

export function SlowNotice({ steps = [], what }) {
  const [sec, setSec] = useState(0);
  useEffect(() => {
    const t0 = Date.now();
    const id = setInterval(() => setSec(Math.floor((Date.now() - t0) / 1000)), 500);
    return () => clearInterval(id);
  }, []);
  const stage = sec < 4 ? 0 : sec < 12 ? 1 : 2;
  return (
    <div className="slow" role="status" aria-live="polite">
      <p><b>{what}</b> <span className="muted">· {sec}초 기다리는 중</span></p>
      <ol className="slow-steps">
        {steps.map((s, i) => <li key={i}>{s}</li>)}
      </ol>
      <p className={stage === 2 ? 'note' : 'muted'}>
        {stage === 0 && '보통 5~10초 걸려요. 한 번 계산한 브랜드는 6시간 동안 바로 열려요.'}
        {stage === 1 && '처음 여는 브랜드라 GenRank.com 답변 기록을 모으는 중이에요. 새로고침하지 말고 조금만 기다려 주세요.'}
        {stage === 2 && '평소보다 오래 걸리고 있어요. GenRank.com 호출 하나가 12초를 넘기면 끊고 안내 화면을 보여 드려요 — 1~2분 뒤 다시 열어 주세요.'}
      </p>
    </div>
  );
}
