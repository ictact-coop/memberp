import type { IndicatorEvidenceLevel } from "@prisma/client";

// v1.0 §9: "증거 수준은 외부 자료·객관 기록, 담당자 확인, 참여자 자기보고,
// 추정으로 구분한다." ESTIMATED만 "확정 실적"이 아니다(AT-11).
export const INDICATOR_EVIDENCE_LEVEL_LABELS: Record<IndicatorEvidenceLevel, string> = {
  EXTERNAL_RECORD: "외부 자료·객관 기록",
  STAFF_CONFIRMED: "담당자 확인",
  SELF_REPORTED: "참여자 자기보고",
  ESTIMATED: "추정",
};

export const INDICATOR_EVIDENCE_LEVEL_BADGE_TONE: Record<IndicatorEvidenceLevel, string> = {
  EXTERNAL_RECORD: "badge-green",
  STAFF_CONFIRMED: "badge-blue",
  SELF_REPORTED: "badge-gray",
  ESTIMATED: "badge-yellow",
};
