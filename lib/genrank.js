// GenRank.com API v2 호출 — 서버에서만 쓴다(CORS 없음, 키는 환경변수).
//  GENRANK_API_KEY   : grk_… 키 (필수, 저장소에 넣지 않음)
//  GENRANK_FIXTURES  : 폴더 경로. 키 없이 기록해 둔 응답으로 돌릴 때(로컬 개발·테스트)
//  GENRANK_RECORD=1  : 실제 호출하면서 응답을 GENRANK_FIXTURES 에 기록
import { createHash } from 'node:crypto';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';

const BASE = 'https://www.genrank.com/api/v2';
export const SITE = 'https://www.genrank.com';
export const REVALIDATE = 6 * 60 * 60; // 한국 지수는 주 1회 갱신 — 6시간 캐시로 하루 한도를 아낀다

export class GenRankError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export const fixtureName = (full) => createHash('sha1').update(full).digest('hex').slice(0, 16) + '.json';

export function buildPath(p, params = {}) {
  const clean = Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== '');
  return `${p}?${new URLSearchParams({ language: 'ko', ...Object.fromEntries(clean) })}`;
}

export async function gr(p, params = {}, { revalidate = REVALIDATE } = {}) {
  const full = buildPath(p, params);
  const fx = process.env.GENRANK_FIXTURES;
  if (fx && !process.env.GENRANK_RECORD) {
    try {
      return JSON.parse(await readFile(path.join(fx, fixtureName(full)), 'utf8')).body;
    } catch {
      throw new GenRankError(404, 'NO_FIXTURE', `기록된 응답 없음: ${full}`);
    }
  }
  const key = process.env.GENRANK_API_KEY;
  if (!key) throw new GenRankError(500, 'NO_KEY', 'GENRANK_API_KEY 가 설정되지 않았습니다.');
  const res = await fetch(BASE + full, { headers: { Authorization: `Bearer ${key}` }, next: { revalidate } });
  const body = await res.json().catch(() => null);
  if (process.env.GENRANK_RECORD && fx) {
    await mkdir(fx, { recursive: true });
    await writeFile(path.join(fx, fixtureName(full)), JSON.stringify({ path: full, status: res.status, body }));
  }
  if (!res.ok) throw new GenRankError(res.status, body?.code ?? 'HTTP', body?.error ?? `HTTP ${res.status}`);
  return body;
}

// GenRank.com 웹페이지 주소 (sample-response.md §9 에서 확인한 형식)
export const genrankUrl = {
  entity: (slug) => `${SITE}/ko-kr/e/${encodeURIComponent(slug)}`,
  category: (key) => `${SITE}/ko-kr/c/${encodeURIComponent(key)}`,
  question: (slug) => `${SITE}/ko-kr/q/${encodeURIComponent(slug)}`,
  methodology: () => `${SITE}/methodology`,
};
