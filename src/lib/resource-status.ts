import type { ResourceStatus } from "@prisma/client";

// 필요·활동·업무와 같은 "이름 붙은 전이표" 패턴. 폐기(DISPOSED)는 실제로
// 물리적으로 없어진 상태를 뜻하므로(업무의 "다시 열기"와 달리) 되돌리는
// 전이를 두지 않는다 — 잘못 등록했다면 감사기록으로 드러나되, 운영상
// "폐기 취소"는 의미가 없다고 보고 범위에서 뺐다.
export type ResourceTransitionAction = "lend" | "return" | "repair" | "repair_done" | "dispose";

interface ResourceTransitionRule {
  from: ResourceStatus[];
  to: ResourceStatus;
  reasonRequired: boolean;
}

export const RESOURCE_TRANSITIONS: Record<ResourceTransitionAction, ResourceTransitionRule> = {
  lend: { from: ["AVAILABLE"], to: "LENT", reasonRequired: false },
  return: { from: ["LENT"], to: "AVAILABLE", reasonRequired: false },
  repair: { from: ["AVAILABLE"], to: "IN_REPAIR", reasonRequired: false },
  repair_done: { from: ["IN_REPAIR"], to: "AVAILABLE", reasonRequired: false },
  dispose: { from: ["AVAILABLE", "IN_REPAIR"], to: "DISPOSED", reasonRequired: true },
};

export const RESOURCE_TRANSITION_LABELS: Record<ResourceTransitionAction, string> = {
  lend: "대여",
  return: "반납",
  repair: "수리 시작",
  repair_done: "수리 완료",
  dispose: "폐기",
};

export function availableResourceTransitions(status: ResourceStatus): ResourceTransitionAction[] {
  return (Object.keys(RESOURCE_TRANSITIONS) as ResourceTransitionAction[]).filter((action) =>
    RESOURCE_TRANSITIONS[action].from.includes(status),
  );
}
