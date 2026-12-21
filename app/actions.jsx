'use client';
// 점검 항목에서 바로 이어서 하는 일: 복사 버튼, 리포트 링크 공유
import { useState } from 'react';

async function copy(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch { return false; }
}

export function CopyButton({ text, label, note }) {
  const [done, setDone] = useState(null);
  return (
    <span className="act-wrap">
      <button type="button" className="act" onClick={async () => setDone(await copy(text))}>
        {done === true ? '✓ 복사됐어요' : done === false ? '복사 실패 — 아래 내용을 직접 복사하세요' : `⧉ ${label}`}
      </button>
      {note && <small className="muted"> {note}</small>}
      {done === false && <pre className="copybox">{text}</pre>}
    </span>
  );
}

export function ShareButton({ title }) {
  const [msg, setMsg] = useState('');
  const onClick = async () => {
    const url = location.href;
    if (navigator.share) {
      try { await navigator.share({ title, url }); return; } catch { /* 취소하면 복사로 */ }
    }
    setMsg((await copy(url)) ? '링크를 복사했어요' : url);
  };
  return (
    <span className="share">
      <button type="button" onClick={onClick}>🔗 리포트 링크 공유</button>
      {msg && <small className="muted"> {msg}</small>}
    </span>
  );
}
