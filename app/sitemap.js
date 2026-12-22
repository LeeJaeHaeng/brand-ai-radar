import { gr } from '../lib/genrank.js';

const SITE_URL = process.env.SITE_URL || 'http://localhost:3000';
export const revalidate = 86400;

// 업종 1위 브랜드 리포트를 최대 MAX 개만 검색엔진에 알린다 — 호출 1건.
// 리포트 1개가 API 10~25건을 쓰므로(하루 한도 1,000) 크롤링이 한도를 다 쓰지 않게 작게 둔다.
const MAX = 20;
const Q_CATEGORIES = ['services-restaurant-brands', 'services-health-dental'];
export default async function sitemap() {
  const pages = [{ url: `${SITE_URL}/`, changeFrequency: 'weekly', priority: 1 }];
  try {
    const { categories = [] } = await gr('/categories', { limit: 1000 }, { revalidate });
    const seen = new Set();
    for (const c of categories) {
      if (seen.size >= MAX) break;
      for (const l of (c.leaders ?? []).slice(0, 1)) {
        if (!l.slug || seen.has(l.slug)) continue;
        seen.add(l.slug);
        pages.push({ url: `${SITE_URL}/b/${encodeURIComponent(l.slug)}`, changeFrequency: 'weekly', priority: 0.6 });
      }
    }
  } catch {
    // 키·한도 문제면 첫 페이지만 낸다
  }
  // 질문별 판정 페이지: 첫 화면 예시 업종 2곳의 활성 질문(호출 2건)
  for (const key of Q_CATEGORIES) {
    pages.push({ url: `${SITE_URL}/c/${encodeURIComponent(key)}`, changeFrequency: 'weekly', priority: 0.7 });
    try {
      const { questions = [] } = await gr(`/categories/${encodeURIComponent(key)}/questions`, { limit: 200 }, { revalidate });
      for (const q of questions.filter((x) => x.status !== 'retired' && !x.region_id).slice(0, 20)) {
        pages.push({ url: `${SITE_URL}/q/${encodeURIComponent(q.slug)}`, changeFrequency: 'weekly', priority: 0.5 });
        pages.push({ url: `${SITE_URL}/g/${encodeURIComponent(q.slug)}`, changeFrequency: 'weekly', priority: 0.5 });
      }
    } catch {
      // 건너뛴다
    }
  }
  return pages;
}
