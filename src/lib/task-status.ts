import type { TaskStatus } from "@prisma/client";

// 활동/필요 상태 전이와 같은 구조(need-status.ts 참고) — 업무는 그 둘보다
// 흐름이 단순해 예정→진행중→완료 또는 취소, 완료·취소에서 다시 열기만 둔다.
export type TaskTransitionAction = "start" | "complete" | "cancel" | "reopen";

interface TaskTransitionRule {
  from: TaskStatus[];
  to: TaskStatus;
  reasonRequired: boolean;
}

export const TASK_TRANSITIONS: Record<TaskTransitionAction, TaskTransitionRule> = {
  start: { from: ["OPEN"], to: "IN_PROGRESS", reasonRequired: false },
  complete: { from: ["OPEN", "IN_PROGRESS"], to: "DONE", reasonRequired: false },
  cancel: { from: ["OPEN", "IN_PROGRESS"], to: "CANCELLED", reasonRequired: true },
  reopen: { from: ["DONE", "CANCELLED"], to: "OPEN", reasonRequired: false },
};

export const TASK_TRANSITION_LABELS: Record<TaskTransitionAction, string> = {
  start: "시작",
  complete: "완료",
  cancel: "취소",
  reopen: "다시 열기",
};

export function availableTaskTransitions(status: TaskStatus): TaskTransitionAction[] {
  return (Object.keys(TASK_TRANSITIONS) as TaskTransitionAction[]).filter((action) =>
    TASK_TRANSITIONS[action].from.includes(status),
  );
}

// 담당자 본인이 책임자/DECISION_ROLES 없이도 직접 할 수 있는 전이. "시작"·
// "완료"는 본인이 할 일을 스스로 처리하는 것뿐이라 열어 두지만, "취소"(사유가
// 남는 종료 처리)와 "다시 열기"(완료·취소를 되돌리는 것)는 책임자류의 판단이
// 필요해 여전히 제외한다(Task 모델 주석 참고).
export const SELF_SERVICE_TASK_ACTIONS: TaskTransitionAction[] = ["start", "complete"];
