import { gr, GenRankError } from '../../lib/genrank.js';

export const metadata = { title: '브랜드 찾기', robots: { index: false } };

export default async function Search({ searchParams }) {
  const q = String((await searchParams)?.q ?? '').trim().slice(0, 100);
  if (q.length < 2) return <p className="note">두 글자 이상 입력해 주세요. <a href="/">돌아가기</a></p>;
  const isDomain = /^[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(q.replace(/^https?:\/\//, '').replace(/\/.*$/, ''));
  let entities = [];
  let error = null;
  try {
    const res = await gr('/entities/search', isDomain ? { domain: q.replace(/^https?:\/\//, '').replace(/\/.*$/, ''), limit: 10 } : { q, limit: 10 });
    entities = res.entities ?? [];
  } catch (e) {
    error = e instanceof GenRankError && e.status === 429 ? '오늘 조회 한도를 다 썼어요. 내일 다시 시도해 주세요.' : '검색 중 문제가 생겼어요. 잠시 뒤 다시 시도해 주세요.';
  }
  return (
    <section>
      <h1>“{q}” 검색 결과</h1>
      {error && <p className="note">{error}</p>}
      {!error && !entities.length && <p className="note">GenRank.com에서 찾지 못했어요. 다른 이름이나 웹사이트 주소로 찾아 보세요.</p>}
      <ul className="results">
        {entities.map((e) => (
          <li key={e.id}>
            <a href={`/b/${encodeURIComponent(e.slug)}`}><b>{e.name}</b></a>
            <span className="muted"> {e.website ?? ''} · {(e.categories ?? []).map((c) => c.name_ko ?? c.key).join(', ')}</span>
            {e.score_summary && <span className="muted"> · 4주 언급 {e.score_summary.mentions_4w}/{e.score_summary.trials_4w}</span>}
          </li>
        ))}
      </ul>
    </section>
  );
}
