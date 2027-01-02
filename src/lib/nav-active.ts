// 내비게이션에서 "지금 보고 있는 화면"을 표시할 때 쓴다. 단순히 각 링크를
// 독립적으로 "pathname이 이 href로 시작하는가"로 판정하면, /my/contributions
// (내 기여)와 /my/contributions/new(기록하기)처럼 URL이 우연히 겹치는
// 서로 다른 화면 둘 다 동시에 활성화되는 문제가 생긴다. 후보 href 전체
// 중 가장 길게(가장 구체적으로) 일치하는 것 하나만 고른다.
export function pickActiveHref(pathname: string, hrefs: string[]): string | null {
  let best: string | null = null;
  for (const href of hrefs) {
    const matches = href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
    if (matches && (best === null || href.length > best.length)) {
      best = href;
    }
  }
  return best;
}
