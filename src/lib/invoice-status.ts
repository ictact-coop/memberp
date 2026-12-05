import type { InvoiceStatus } from "@prisma/client";

// 필요·활동·업무·자원과 같은 "이름 붙은 전이표" 패턴. 승인은 조합과 확인한
// 정책대로 작성자(제출)·승인자(승인/반려) 2단계로 나뉜다 — 권한 분기는
// API 라우트가 각 액션별로 preparedByAccountId/approverAccountId 중
// 어느 쪽과 비교할지 정한다(이 파일은 상태 규칙만 다룬다).
export type InvoiceTransitionAction = "submit" | "approve" | "reject" | "revise" | "cancel";

interface InvoiceTransitionRule {
  from: InvoiceStatus[];
  to: InvoiceStatus;
  reasonRequired: boolean;
}

export const INVOICE_TRANSITIONS: Record<InvoiceTransitionAction, InvoiceTransitionRule> = {
  submit: { from: ["DRAFT"], to: "PENDING_APPROVAL", reasonRequired: false },
  approve: { from: ["PENDING_APPROVAL"], to: "CONFIRMED", reasonRequired: false },
  reject: { from: ["PENDING_APPROVAL"], to: "REJECTED", reasonRequired: true },
  revise: { from: ["REJECTED"], to: "DRAFT", reasonRequired: false },
  cancel: { from: ["DRAFT", "PENDING_APPROVAL", "CONFIRMED"], to: "CANCELLED", reasonRequired: true },
};

export const INVOICE_TRANSITION_LABELS: Record<InvoiceTransitionAction, string> = {
  submit: "승인 요청",
  approve: "승인",
  reject: "반려",
  revise: "다시 작성",
  cancel: "취소",
};

export function availableInvoiceTransitions(status: InvoiceStatus): InvoiceTransitionAction[] {
  return (Object.keys(INVOICE_TRANSITIONS) as InvoiceTransitionAction[]).filter((action) =>
    INVOICE_TRANSITIONS[action].from.includes(status),
  );
}

// submit·revise·cancel은 작성자 몫, approve·reject는 승인자 몫 — 자기
// 청구를 스스로 승인할 수 없다(등록 시점에 preparedByAccountId !==
// approverAccountId를 이미 강제하므로, 이 분기 자체가 자가 승인을
// 구조적으로 차단한다).
export const PREPARER_ACTIONS: InvoiceTransitionAction[] = ["submit", "revise", "cancel"];
export const APPROVER_ACTIONS: InvoiceTransitionAction[] = ["approve", "reject"];
