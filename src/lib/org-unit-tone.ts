const TONES = ["green", "blue", "yellow", "gray"] as const;
export type BadgeTone = (typeof TONES)[number];

// 활동단위별 배지 색 — 단위 목록이 고정돼 있지 않아(운영자가 자유롭게
// 만든다) 이름·유형처럼 미리 정해 둔 팔레트 대신, id로 4색 중 하나를
// 고정 배정한다(같은 단위는 항상 같은 색). 의미를 담은 배정이 아니라
// 그저 시각적으로 단위를 구분하기 위한 것이다.
export function orgUnitTone(orgUnitId: string): BadgeTone {
  let hash = 0;
  for (let i = 0; i < orgUnitId.length; i++) {
    hash = (hash * 31 + orgUnitId.charCodeAt(i)) % TONES.length;
  }
  return TONES[hash] ?? "gray";
}
