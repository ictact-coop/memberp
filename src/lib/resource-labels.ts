import type { ResourceStatus } from "@prisma/client";

export const RESOURCE_STATUS_LABELS: Record<ResourceStatus, string> = {
  AVAILABLE: "보유(사용 가능)",
  LENT: "대여 중",
  IN_REPAIR: "수리 중",
  DISPOSED: "폐기됨",
};

export const RESOURCE_STATUS_BADGE_TONE: Record<ResourceStatus, string> = {
  AVAILABLE: "badge-green",
  LENT: "badge-blue",
  IN_REPAIR: "badge-yellow",
  DISPOSED: "badge-gray",
};
