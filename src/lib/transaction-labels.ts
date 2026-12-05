import type { TransactionDirection } from "@prisma/client";

export const TRANSACTION_DIRECTION_LABELS: Record<TransactionDirection, string> = {
  INCOMING: "수납(입금)",
  OUTGOING: "지급(출금)",
};
