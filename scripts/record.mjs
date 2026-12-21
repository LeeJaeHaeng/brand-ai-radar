// 실제 API로 리포트 1개를 불러오면서 응답을 fixtures/ 에 기록한다(키 없이 로컬 화면 확인용).
//   GENRANK_API_KEY=grk_... node scripts/record.mjs 유디치과 [카테고리 키]
// fixtures/ 는 .gitignore — GenRank.com 데이터 재배포 금지 규칙 때문에 저장소에 올리지 않는다.
import { fileURLToPath } from 'node:url';
process.env.GENRANK_RECORD = '1';
process.env.GENRANK_FIXTURES ||= fileURLToPath(new URL('../fixtures/', import.meta.url));
const { loadReport } = await import('../lib/report.js');
const [slug, cat] = process.argv.slice(2);
if (!slug) { console.error('사용법: node scripts/record.mjs <브랜드 slug 또는 id> [카테고리 키]'); process.exit(1); }
const r = await loadReport(slug, cat);
console.log(`${r.entity.name} · ${r.category?.name_ko ?? '업종 없음'} · 언급한 AI ${r.diag?.seenOn}/${r.diag?.surfaces.length} · 공백 ${r.gaps?.summary.gaps}/${r.gaps?.summary.measured} · 점검 ${r.checklist?.length}개`);
console.log(`기록 위치: ${process.env.GENRANK_FIXTURES}`);
