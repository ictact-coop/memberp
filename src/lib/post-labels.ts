import type { PostEventStatus, PostKind, PostPublicationState } from "@prisma/client";

// v1.1 §4.1 "유형" 선택지
export const POST_KIND_LABELS: Record<PostKind, string> = {
  NOTICE: "공지",
  EVENT: "일정",
  ACTIVITY_NEWS: "활동 소식",
  PROGRESS: "진행상황",
  DECISION_SUMMARY: "결정 요약",
  PARTICIPATION_CALL: "참여 제안",
};

export const POST_PUBLICATION_STATE_LABELS: Record<PostPublicationState, string> = {
  DRAFT: "임시저장",
  PUBLISHED: "게시됨",
  WITHDRAWN: "철회됨",
};

export const POST_PUBLICATION_STATE_BADGE_TONE: Record<PostPublicationState, string> = {
  DRAFT: "badge-gray",
  PUBLISHED: "badge-green",
  WITHDRAWN: "badge-red",
};

// v1.1 §3.3 "예정/진행 중(실제 운영 상황이 확인될 때)/완료/변경·취소"
export const POST_EVENT_STATUS_LABELS: Record<PostEventStatus, string> = {
  SCHEDULED: "예정",
  IN_PROGRESS: "진행 중",
  DONE: "완료",
  CHANGED_OR_CANCELLED: "변경·취소",
};

export const POST_EVENT_STATUS_BADGE_TONE: Record<PostEventStatus, string> = {
  SCHEDULED: "badge-gray",
  IN_PROGRESS: "badge-blue",
  DONE: "badge-green",
  CHANGED_OR_CANCELLED: "badge-red",
};
