// 공유 그림(og:image)용 한국어 글꼴: Google Fonts 에서 그림에 쓰는 글자만 담은 Noto Sans KR 을 받아 온다
export async function koreanFont(text) {
  const css = await (await fetch(`https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@700&text=${encodeURIComponent(text)}`, { next: { revalidate: 86400 } })).text();
  const url = css.match(/src: url\((.+?)\) format\('(?:opentype|truetype)'\)/)?.[1];
  if (!url) throw new Error('글꼴 주소를 찾지 못함');
  return (await fetch(url, { next: { revalidate: 86400 } })).arrayBuffer();
}
export const OG_SIZE = { width: 1200, height: 630 };
