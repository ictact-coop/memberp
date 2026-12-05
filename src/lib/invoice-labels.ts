import type { InvoiceStatus } from "@prisma/client";

export const INVOICE_STATUS_LABELS: Record<InvoiceStatus, string> = {
  DRAFT: "작성중",
  PENDING_APPROVAL: "승인 대기",
  CONFIRMED: "승인됨",
  REJECTED: "반려됨",
  CANCELLED: "취소됨",
};

export const INVOICE_STATUS_BADGE_TONE: Record<InvoiceStatus, string> = {
  DRAFT: "badge-gray",
  PENDING_APPROVAL: "badge-yellow",
  CONFIRMED: "badge-green",
  REJECTED: "badge-red",
  CANCELLED: "badge-gray",
};
