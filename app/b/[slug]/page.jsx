import { Fragment } from 'react';
import { notFound } from 'next/navigation';
import { loadReport } from '../../../lib/report.js';
import { categoryTabs, withJosa } from '../../../lib/analyze.js';
import { GenRankError, genrankUrl } from '../../../lib/genrank.js';
import { summarize } from '../../../lib/summary.js';
import { WatchButton } from '../../watch.jsx';
import { CopyButton, ShareButton } from '../../actions.jsx';
import { Agenda } from '../../agenda.jsx';

export const revalidate = 21600; // 6시간 (lib/genrank.js REVALIDATE 와 같게)

const pct = (r) => (r == null ? '—' : `${Math.round(r * 100)}%`);
const LEVEL = { important: ['중요', 'lv-imp'], check: ['확인', 'lv-chk'], info: ['참고', 'lv-info'], good: ['좋음', 'lv-good'] };
const INTENT = { best: '추천', compare: '비교', choose: '선택', transactional: '구매' };

async function get(params, searchParams) {
  const { slug } = await params;
  const sp = (await searchParams) ?? {};
  const c = sp.c;
  const site = sp.site;
  try {
    return await loadReport(decodeURIComponent(slug), typeof c === 'string' ? c : undefined, typeof site === 'string' ? site : undefined);
  } catch (e) {
    if (e instanceof GenRankError && (e.status === 404 || e.status === 410)) notFound();
    throw e;
  }
}

export async function generateMetadata({ params, searchParams }) {
  try {
    const r = await get(params, searchParams);
    const d = r.diag;
    return {
      title: `${r.entity.name} AI 추천 진단${r.category ? ` — ${r.category.name_ko}` : ''}`,
      description: r.category
        ? `${withJosa(r.entity.name, '은', '는')} AI 6곳 중 ${d.seenOn}곳에서 언급됐고(4주 ${d.total.mentions}/${d.total.trials}회), 질문×AI ${r.gaps.summary.measured}칸 중 ${r.gaps.summary.gaps}칸에서 빠졌어요. 출처: GenRank.com`
        : `${r.entity.name} AI 추천 진단. 출처: GenRank.com`,
      alternates: { canonical: `/b/${encodeURIComponent(r.entity.slug)}` },
      openGraph: { type: 'article', url: `/b/${encodeURIComponent(r.entity.slug)}`, title: `${r.entity.name} — AI 6곳의 판정 기록과 회의 안건`, locale: 'ko_KR', siteName: '브랜드 AI 레이더' },
      twitter: { card: 'summary_large_image' },
    };
  } catch {
    return { title: 'AI 추천 진단' };
  }
}

export default async function Report({ params, searchParams }) {
  let r;
  try {
    r = await get(params, searchParams);
  } catch (e) {
    const msg = !(e instanceof GenRankError) ? '데이터를 불러오지 못했어요. 잠시 뒤 다시 시도해 주세요.'
      : e.status === 429 ? '오늘 GenRank.com 조회 한도를 다 썼어요. 내일 다시 열어 주세요(한 번 계산한 리포트는 6시간 동안 그대로 열려요).'
      : e.status === 504 ? 'GenRank.com 응답이 12초 안에 오지 않아 멈췄어요. 1~2분 뒤 다시 열어 주세요. 이미 계산된 다른 브랜드는 바로 열려요.'
      : e.status === 502 ? 'GenRank.com에 연결하지 못했어요. 잠시 뒤 다시 열어 주세요.'
      : '데이터를 불러오지 못했어요. 잠시 뒤 다시 시도해 주세요.';
    return <p className="note">{msg}</p>;
  }
  const { entity, category, diag, gaps, checklist, categories, found, ledger, lean, quick, site, cross, agenda, odd } = r;
  const cHref = category ? `/c/${encodeURIComponent(category.key)}` : null;
  const myOdd = (odd?.loners ?? []).find((l) => l.odd.top.id === entity.id || l.majority.id === entity.id) ?? odd?.loners?.[0] ?? null;
  const kst = (iso) => new Date(iso).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul', dateStyle: 'short', timeStyle: 'short' });
  const BOT = { open: ['허용', 'ok'], partial: ['허용(일부 경로 제외)', 'ok'], blocked: ['차단', 'bad'] };
  const computed = r.computedAt ? new Date(r.computedAt).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul', dateStyle: 'short', timeStyle: 'short' }) : null;
  const qHref = (slug) => `/q/${encodeURIComponent(slug)}?b=${encodeURIComponent(entity.slug)}`;

  return (
    <article>
      <header className="rep-head">
        <h1>{entity.name} <span className="muted">AI 추천 진단</span></h1>
        <p className="muted">
          {entity.website && <>{entity.website} · </>}
          기준 주 {r.weekStart ?? '—'} (매주 일요일 갱신) ·{' '}
          <a href={genrankUrl.entity(entity.slug)} target="_blank" rel="noopener">GenRank.com에서 {entity.name} 보기 ↗</a>
        </p>
        {computed && <p className="muted small">이 화면은 {computed}에 GenRank.com 데이터로 계산했어요 · 6시간마다 다시 계산해요.</p>}
        {categoryTabs(categories).length > 1 && (
          <nav className="tabs" aria-label="업종 선택">
            {categoryTabs(categories).map((c) => (
              <a key={c.key} href={`?c=${encodeURIComponent(c.key)}`} aria-current={c.key === category?.key ? 'page' : undefined}>{c.name_ko ?? c.key}</a>
            ))}
          </nav>
        )}
        {cHref && <p className="small"><a href={cHref}>{category.name_ko} 업종 판정 지도 — 질문 전체에서 AI 6곳이 누구를 꼽았나 →</a></p>}
        {category && <div className="head-acts"><WatchButton snap={summarize(r)} /><ShareButton title={`${entity.name} AI 추천 진단`} /></div>}
      </header>

      {!category ? (
        <p className="note">이 브랜드는 아직 측정된 업종이 없어요.</p>
      ) : (
        <>
          {found && (found.takers.length > 0 || found.split || found.strong || ledger?.lockout || ledger?.split || lean || myOdd) && (
            <section className="found">
              <h2>이번 주 발견 <span className="muted">— 데이터에서 자동으로 뽑은 사실</span></h2>
              <ol>
                {found.takers.length > 0 && (
                  <li>
                    <b>{withJosa(entity.name, '이', '가')} 빠진 칸에서 가장 자주 언급된 브랜드</b>:{' '}
                    {found.takers.map((t, i) => (
                      <span key={t.id}>{i > 0 && ' · '}{t.slug ? <a href={`/b/${encodeURIComponent(t.slug)}?c=${encodeURIComponent(category.key)}`}>{t.name}</a> : t.name} <b>{t.cells}칸</b>{t.slug && <> <a className="gr" href={genrankUrl.entity(t.slug)} target="_blank" rel="noopener" aria-label={`GenRank.com에서 ${t.name} 보기`}>GenRank ↗</a></>}</span>
                    ))}
                    <br /><small className="muted">같은 경쟁 구도 질문의 공백 {found.gapCells}칸 중, 그 칸에서 언급된 횟수 기준이에요. 순위·품질 평가가 아니에요.</small>
                  </li>
                )}
                {found.split && (
                  <li>
                    <b>AI끼리 가장 크게 갈리는 곳</b>: {withJosa(found.split.hi.label, '은', '는')} {found.split.hi.trials}번 중 {found.split.hi.mentions}번({pct(found.split.hi.rate)}),{' '}
                    {withJosa(found.split.lo.label, '은', '는')} {found.split.lo.trials}번 중 {found.split.lo.mentions}번({pct(found.split.lo.rate)}) 언급했어요.
                    <br /><small className="muted">같은 업종 질문인데도 AI마다 {withJosa(entity.name, '을', '를')} 언급하는 정도가 달라요. 아래 ① 표에서 6곳을 모두 볼 수 있어요.</small>
                  </li>
                )}
                {ledger?.lockout && (
                  <li>
                    <b>경쟁사 한 곳이 AI 전부에서 언급된 질문</b>: “<a href={qHref(ledger.lockout.slug)}>{ledger.lockout.text}</a>”에서는 {ledger.lockout.rival.slug ? <a href={`/b/${encodeURIComponent(ledger.lockout.rival.slug)}?c=${encodeURIComponent(category.key)}`}>{ledger.lockout.rival.name}</a> : ledger.lockout.rival.name}{withJosa(ledger.lockout.rival.name, '이', '가').slice(-1)} AI {ledger.lockout.of}곳 모두에서 언급됐는데, {withJosa(entity.name, '은', '는')} {ledger.lockout.of}곳 중 {ledger.lockout.missing}곳에서 빠졌어요.
                    <br /><small className="muted">같은 경쟁 구도로 분류된 질문이에요. 최근 4주 기준이고, 순위·품질 평가가 아니에요.</small>
                  </li>
                )}
                {ledger?.split && (
                  <li>
                    <b>AI 의견이 가장 갈린 질문</b>: “<a href={qHref(ledger.split.slug)}>{ledger.split.text}</a>”에서는 AI {ledger.split.decided}곳이 가장 자주 언급한 브랜드가 <b>{ledger.split.distinct}곳</b>으로 나뉘었어요.
                    <br /><small className="muted">분모는 이 질문을 측정한 AI {ledger.split.decided}곳, 최근 4주 기준이에요. 한 브랜드로 모이지 않은 질문이라 AI마다 다르게 답하는 자리예요. 순위·품질 평가가 아니에요.</small>
                  </li>
                )}
                {lean && (
                  <li>
                    <b>AI마다 다른 곳을 인용해요</b>: 같은 주 {category.name_ko} 질문에 답하면서 {withJosa(lean.hi.label, '은', '는')} 답변 {lean.hi.answers}개 중 <b>{lean.hi.n}개</b>에서 {lean.label} 출처{lean.domain && <>(예: {lean.domain})</>}를 인용했고, {withJosa(lean.lo.label, '은', '는')} {lean.lo.answers}개 중 <b>{lean.lo.n}개</b>였어요.
                    <br /><small className="muted">출처 유형(포털·언론·커뮤니티·지도·쇼핑 등)은 GenRank.com이 인용 도메인마다 붙인 분류를 그대로 썼고, 분모는 그 주 그 AI의 답변 수예요. 어느 AI에서 빠졌느냐에 따라 확인할 곳이 달라요. 인용과 언급의 인과는 확인되지 않았어요. 기준 주 {lean.week ?? '—'}.</small>
                  </li>
                )}
                {myOdd && (
                  <li>
                    <b>혼자 다른 AI</b>: “<a href={qHref(myOdd.slug)}>{myOdd.text}</a>”에서 AI {myOdd.of}곳 중 {myOdd.majN}곳이 {withJosa(myOdd.majority.name, '을', '를')} 가장 자주 언급했는데, <b>{myOdd.odd.label}만</b> {withJosa(myOdd.odd.top.name, '을', '를')} 꼽았어요.
                    {odd.bySurface[0] && <> 같은 경쟁 구도 질문 {odd.questions}개에서 다수와 다른 답이 가장 잦은 AI는 {odd.bySurface[0].label}(다수와 다름 {odd.bySurface[0].against}/{odd.bySurface[0].of})예요.</>}
                    <br /><small className="muted">과반이 한 브랜드로 모인 질문만 셌어요. 다수와 다르다는 것은 틀렸다는 뜻이 아니라 다른 출처·기준으로 답한다는 신호예요. <a href={cHref}>업종 전체의 혼자 다른 AI 보기 →</a></small>
                  </li>
                )}
                {found.strong && (
                  <li>
                    <b>가장 강한 질문</b>: “<a href={qHref(found.strong.slug)}>{found.strong.text}</a>”에서는 AI {found.strong.of}곳 중 {found.strong.seen}곳이 {withJosa(entity.name, '을', '를')} 언급했어요.
                  </li>
                )}
              </ol>
              <p className="muted">기준 주 {r.weekStart ?? '—'} · 최근 4주 · 출처: <a href={genrankUrl.category(category.key)} target="_blank" rel="noopener">GenRank.com {category.name_ko}</a></p>
            </section>
          )}

          {agenda?.items?.length > 0 && (
            <Agenda slug={entity.slug} brand={entity.name} week={r.weekStart} category={category.name_ko} items={agenda.items} metrics={agenda.metrics}
              site={site ? { host: site.host, checkedAt: site.checkedAt } : null} ledger={ledger ? { cells: ledger.summary.cells, ours: ledger.summary.ours } : null} />
          )}

          {quick.length > 0 && (
            <section className="quick-acts">
              <h2>바로 해 볼 것 {quick.length}가지 <span className="muted">— 월요일 회의 전에 5분이면 돼요</span></h2>
              <ol>
                {quick.map((it, i) => (
                  <li key={i}>
                    <b>{it.todo}</b>
                    <div className="acts">
                      {it.actions.map((a, j) => a.type === 'link'
                        ? <a key={j} className="act" href={a.href} target="_blank" rel="noopener">{a.label} ↗</a>
                        : <CopyButton key={j} text={a.text} label={a.label} note={a.note} />)}
                    </div>
                  </li>
                ))}
              </ol>
              <p className="muted">버튼은 복사·검색 링크만 만들어요. 사이트를 대신 바꾸지 않아요. 이유와 근거는 아래 ③ 점검에 있어요.</p>
            </section>
          )}

          {ledger && ledger.summary.cells > 0 && (
            <section className="ledger-sec">
              <h2>AI 6곳의 판정 기록 <span className="muted">— 질문마다 각 AI가 가장 자주 언급한 브랜드</span></h2>
              <p>
                최근 4주, 같은 경쟁 구도 질문 {ledger.summary.questions}개에서 AI가 브랜드를 언급한 <b>{ledger.summary.cells}칸</b> 중{' '}
                {withJosa(entity.name, '이', '가')} 가장 자주 언급된 칸은 <b className={ledger.summary.ours ? '' : 'gapnum'}>{ledger.summary.ours}칸</b>이에요.
                {ledger.summary.leaders.filter((l) => l.id !== entity.id).length > 0 && (
                  <> 가장 많은 칸을 가져간 브랜드는 {ledger.summary.leaders.filter((l) => l.id !== entity.id).slice(0, 2).map((l) => `${l.name}(${l.cells}칸)`).join(', ')}예요.</>
                )}
                {ledger.summary.unanimous > 0 && <> AI 6곳이 같은 브랜드를 꼽은 만장일치 질문은 {ledger.summary.unanimous}개예요.</>}
              </p>
              <p className="swipe">← 표를 옆으로 밀면 AI 6곳을 모두 볼 수 있어요 →</p>
              <div className="scroll">
                <table className="grid ledger">
                  <thead>
                    <tr><th>질문</th>{diag.surfaces.map((s) => <th key={s.id}>{s.label}</th>)}<th>판정<br /><small>(AI {diag.surfaces.length}곳)</small></th></tr>
                  </thead>
                  <tbody>
                    {ledger.rows.map((q, i) => (
                      <Fragment key={q.slug}>
                        {!q.near && (i === 0 || ledger.rows[i - 1].near) && (
                          <tr className="divider"><td colSpan={diag.surfaces.length + 2}>같은 경쟁 구도가 아닐 수 있는 질문</td></tr>
                        )}
                        <tr className={q.near ? undefined : 'other'}>
                          <th scope="row"><a href={qHref(q.slug)}>{q.text}</a></th>
                          {q.cells.map((c) => (
                            <td key={c.surface} className={`cell ${c.ours ? 'ours' : c.top ? (c.mentioned ? 'also' : 'other-top') : 'none'}`}>
                              {c.top ? <>{c.top.name}<small> {c.top.mentions}/{c.top.trials}</small>{!c.ours && c.mentioned && <small className="also-tag"> · {entity.name}도 언급</small>}</> : <span className="muted">언급 없음</span>}
                            </td>
                          ))}
                          <td className="verdict">{q.unanimous ? <><b>만장일치</b><br /><small>AI {q.decided}곳 중 {q.decided}곳</small></> : q.decided ? <>갈림 · <b>{q.distinct}개 브랜드</b><br /><small>AI {q.decided}곳 기준</small></> : '—'}</td>
                        </tr>
                      </Fragment>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="muted">칸마다 그 AI가 최근 4주 동안 가장 자주 언급한 브랜드(언급 횟수/질문 횟수)예요. 초록 칸은 {entity.name}, 노란 칸은 {entity.name}도 함께 언급된 칸이에요. 질문을 누르면 AI별 상위 5곳을 볼 수 있어요. 순위·품질 평가가 아니에요.</p>
              <p className="muted">기준 주 {r.weekStart ?? '—'} · 최근 4주 · AI {diag.surfaces.length}곳 · 출처: <a href={genrankUrl.category(category.key)} target="_blank" rel="noopener">GenRank.com {category.name_ko}</a> 질문별 답변 기록(<code>questions/results</code>)</p>
            </section>
          )}

          <section className="cross-sec" id="site">
            <h2>판정 기록 × 우리 사이트 <span className="muted">— GenRank.com 기록과, 브랜드 사이트를 직접 읽은 결과를 나란히</span></h2>
            {!site ? (
              <form className="site-form" method="get">
                <p>이 브랜드는 GenRank.com에 공식 사이트가 등록돼 있지 않아요. 주소를 넣으면 <b>robots.txt·llms.txt·사이트맵·첫 화면 구조화 데이터</b>를 서버가 직접 읽어, AI별 판정 기록 옆에 놓아 드려요(읽기만 해요).</p>
                {category && <input type="hidden" name="c" value={category.key} />}
                <input name="site" inputMode="url" placeholder="공식 사이트 주소 (예: kyochon.com)" aria-label="공식 사이트 주소" defaultValue={r.siteHost ?? ''} />
                <button type="submit">사이트 함께 보기</button>
              </form>
            ) : (
              <>
                <ul className="signals">
                  <li className={site.robots.found ? 'ok' : 'mid'}><b>robots.txt</b> {site.robots.found ? `있음(규칙 묶음 ${site.robots.groups.length}개)` : '없음 — 모든 봇 허용으로 봐요'}</li>
                  <li className={site.sitemap.found ? 'ok' : 'bad'}><b>사이트맵</b> {site.sitemap.found ? `있음(${site.sitemap.via})` : '안 보임'}</li>
                  <li className={site.jsonld.types.length ? 'ok' : 'mid'}><b>첫 화면 구조화 데이터</b> {site.jsonld.types.length ? site.jsonld.types.slice(0, 4).join(', ') : '없음'}</li>
                  <li className={site.llms.found ? 'ok' : 'mid'}><b>llms.txt</b> {site.llms.found ? '있음' : '없음(아직 표준 아님)'}</li>
                </ul>
                <p className="muted small">
                  {site.host}{r.siteFromUser && ' (직접 입력한 주소)'} · 확인 시각 {kst(site.checkedAt)} · 6시간 동안 같은 결과를 보여 줘요
                  {!site.reachable && ' · 첫 화면이 열리지 않았어요'}. “없음”은 404이거나, 파일 대신 일반 웹페이지(HTML)가 돌아온 경우예요.
                </p>
                <div className="scroll">
                  <table className="grid cross">
                    <thead>
                      <tr><th>AI</th><th>판정 기록<br /><small>{withJosa(entity.name, '이', '가')} 언급된 질문 · 가장 자주 언급된 칸</small></th><th>이 AI가 페이지를 읽는 봇<br /><small>{site.host}/robots.txt</small></th><th>이 AI가 가장 많이 인용한 출처 유형<br /><small>같은 주 {category.name_ko} 답변 수 기준 · “기타” 제외</small></th></tr>
                    </thead>
                    <tbody>
                      {cross.map((x) => (
                        <tr key={x.surface}>
                          <th scope="row">{x.label}</th>
                          <td className={x.mentioned ? '' : 'cell gap'}>{x.mentioned}/{x.questions}개 · {x.ours}/{x.decided}칸</td>
                          <td>{x.bots.map((b) => <span key={b.ua} className={`bot ${BOT[b.verdict][1]}`}>{b.ua} {BOT[b.verdict][0]}</span>)}</td>
                          <td>{x.cite ? <>{x.cite.label} <small className="muted">{x.cite.n}/{x.cite.answers}</small></> : <span className="muted">기록 없음</span>}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="muted">
                  봇 이름은 각 회사가 공개한 문서 기준이에요(ChatGPT: OAI-SearchBot·ChatGPT-User, Claude: Claude-SearchBot·Claude-User, 구글 AI 개요·Gemini: Googlebot·Google-Extended, 네이버: Yeti).
                  봇이 허용돼 있어도 AI가 언급한다는 뜻은 아니고, 막혀 있어도 언급될 수 있어요 — 판정 기록과 사이트 설정 사이의 인과는 확인되지 않았어요. 함께 놓고 회의에서 확인할 곳을 고르는 용도예요.
                </p>
                {r.siteFromUser && (
                  <form className="site-form inline" method="get">
                    {category && <input type="hidden" name="c" value={category.key} />}
                    <input name="site" inputMode="url" aria-label="다른 공식 사이트 주소" defaultValue={site.host} />
                    <button type="submit">다른 주소로 보기</button>
                  </form>
                )}
              </>
            )}
          </section>

          <section>
            <h2>① 진단 — {category.name_ko}에서 AI가 얼마나 언급하나</h2>
            <div className="kpis">
              <div><b>{diag.seenOn}<small>/{diag.surfaces.length}</small></b><span>언급한 AI</span></div>
              <div><b>{diag.total.mentions}<small>/{diag.total.trials}</small></b><span>최근 4주 AI 6곳에 이 업종 질문을 {diag.total.trials}번 던져 {diag.total.mentions}번 언급</span></div>
              <div><b>{diag.rank ?? '—'}<small>{diag.totalBrands ? `/${diag.totalBrands}` : ''}</small></b><span>GenRank.com 업종 순위 · 기준 주 {r.weekStart ?? '—'} · AI 언급 기준(품질·판매 순위 아님)</span></div>
            </div>
            <table className="bars">
              <thead><tr><th>AI</th><th>언급</th><th>언급률</th><th>가중치</th></tr></thead>
              <tbody>
                {diag.surfaces.map((s) => (
                  <tr key={s.id}>
                    <td>{s.label}</td>
                    <td>{s.mentions}/{s.trials}</td>
                    <td><span className="bar" style={{ '--w': `${Math.round((s.rate ?? 0) * 100)}%` }} />{pct(s.rate)}</td>
                    <td className="muted">{s.weight}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!diag.inMatrix && <p className="note">이 업종 상위 표에 없어 AI별 언급을 가져오지 못했어요.</p>}
            {diag.competitors.length > 0 && (
              <p>
                같은 업종 상위 브랜드:{' '}
                {diag.competitors.map((c, i) => (
                  <span key={c.id}>{i > 0 && ' · '}<a href={`/b/${encodeURIComponent(c.slug)}?c=${encodeURIComponent(category.key)}`}>{c.rank}위 {c.name}</a> <span className="muted">({c.mentions}/{c.trials})</span></span>
                ))}{' '}
                <a href={genrankUrl.category(category.key)} target="_blank" rel="noopener" className="muted">GenRank.com {category.name_ko} 순위 ↗</a>
                <br /><small className="muted">순위는 GenRank.com 점수 기준(AI별 가중치 반영, 자세한 건 측정 방법 참고)이라 괄호 속 언급 횟수 순서와 다를 수 있어요.</small>
              </p>
            )}
          </section>

          <section>
            <h2>② 공백 — 어떤 질문, 어떤 AI에서 빠지나</h2>
            <p>
              최근 4주, 질문 {gaps.summary.nearQuestions}개 × AI {diag.surfaces.length}곳 = <b>{gaps.summary.measured}칸</b> 중{' '}
              <b className="gapnum">{gaps.summary.gaps}칸</b>에서 {withJosa(entity.name, '이', '가')} 한 번도 언급되지 않았어요.
              {gaps.summary.otherQuestions > 0 && (
                <span className="muted"> 이 업종의 다른 질문 {gaps.summary.otherQuestions}개에서는 {entity.name}도, 함께 자주 언급되던 브랜드도 나오지 않았어요. 같은 경쟁 구도의 질문이 아닐 수 있어서 이 수에서는 따로 뺐고(분모가 질문 {gaps.summary.nearQuestions}개 기준인 이유), 표 아래쪽 흐린 줄에 그 칸에서 AI가 언급한 이름과 함께 보여 드려요.</span>
              )}
              {!gaps.summary.filtered && gaps.rows.length > 1 && (
                <span className="muted"> 함께 언급된 브랜드 기록이 없어 이 업종 질문을 모두 셌어요. 다른 세부 분야 질문이 섞여 있으면 공백이 실제보다 많아 보일 수 있어요.</span>
              )}
            </p>
            <p className="swipe">← 표를 옆으로 밀면 AI 6곳을 모두 볼 수 있어요 →</p>
            <div className="scroll">
              <table className="grid">
                <thead>
                  <tr><th>질문</th>{diag.surfaces.map((s) => <th key={s.id}>{s.label}</th>)}</tr>
                </thead>
                <tbody>
                  {gaps.rows.map((q, i) => (
                    <Fragment key={q.slug}>
                    {!q.near && (i === 0 || gaps.rows[i - 1].near) && (
                      <tr className="divider"><td colSpan={diag.surfaces.length + 1}>같은 경쟁 구도가 아닐 수 있는 질문 — 공백 수에서 제외</td></tr>
                    )}
                    <tr className={q.near ? undefined : 'other'}>
                      <th scope="row">
                        <a href={qHref(q.slug)}>{q.text}</a>
                        {q.intent && <span className="chip">{INTENT[q.intent] ?? q.intent}</span>}
                        <a className="gr" href={genrankUrl.question(q.slug)} target="_blank" rel="noopener" aria-label="GenRank.com 원문 답변">↗</a>
                      </th>
                      {q.cells.map((c) => (
                        <td key={c.surface} className={`cell ${c.status}`}>
                          {c.status === 'seen' && <><b>●</b> {c.mentions}/{c.trials}{c.meanRank != null && <small> 평균 {Math.round(c.meanRank * 10) / 10}번째</small>}</>}
                          {c.status === 'gap' && <><b>○ 공백</b>{c.instead.length > 0 && <small> 이 칸 언급: {c.instead.map((x) => x.name).join(', ')}</small>}</>}
                          {(c.status === 'unmeasured' || c.status === 'unknown') && <span className="muted">측정 없음</span>}
                        </td>
                      ))}
                    </tr>
                    </Fragment>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="muted">● 언급(언급 횟수/질문 횟수, 언급됐을 때 답변 속 평균 위치) · ○ 4주 동안 한 번도 언급되지 않음. 질문을 누르면 AI별 판정을, ↗를 누르면 GenRank.com 원문 답변을 볼 수 있어요.</p>
          </section>

          <section>
            <h2>③ 점검 — 무엇부터 확인하고, 바로 해 볼 것</h2>
            <p className="muted">버튼은 복사·검색 링크만 만들어요. 사이트를 대신 바꾸지 않아요.</p>
            <ul className="checklist">
              {checklist.map((it, i) => (
                <li key={i} className={LEVEL[it.level][1]}>
                  <span className="lv">{LEVEL[it.level][0]}</span>
                  <div>
                    <b>{it.title}</b><p>{it.detail}</p>{it.evidence && <small className="muted">근거: {it.evidence}</small>}
                    {it.actions?.length > 0 && (
                      <div className="acts">
                        {it.actions.map((a, j) => a.type === 'link'
                          ? <a key={j} className="act" href={a.href} target="_blank" rel="noopener">{a.label} ↗</a>
                          : <CopyButton key={j} text={a.text} label={a.label} note={a.note} />)}
                      </div>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </section>
        </>
      )}

      <p className="source">
        <b>출처: GenRank.com</b> — <a href={genrankUrl.entity(entity.slug)} target="_blank" rel="noopener">{entity.name}</a>
        {category && <> · <a href={genrankUrl.category(category.key)} target="_blank" rel="noopener">{category.name_ko} 순위</a></>}
        {' '}· <a href={genrankUrl.methodology()} target="_blank" rel="noopener">측정 방법</a>
        {r.methodology && <> · 방법론 {r.methodology}</>}. 수치는 GenRank.com 응답을 그대로 셌고, 언급률만 직접 나눠 계산했어요.
      </p>
    </article>
  );
}
