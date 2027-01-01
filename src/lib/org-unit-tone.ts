// 와이어프레임 시안의 활동단위 알약 4색(회색연두/파랑/호박/보라)을 그대로
// 쓴다 — 녹색은 이 앱에서 강조(버튼·활성 메뉴 등)로 이미 쓰고 있어 단위
// 구분색 순환에서는 뺐다.
const TONES = ["gray", "blue", "yellow", "purple"] as const;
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
