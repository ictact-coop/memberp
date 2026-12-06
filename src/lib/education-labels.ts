import type { EvaluationTiming } from "@prisma/client";

export const EVALUATION_TIMING_LABELS: Record<EvaluationTiming, string> = {
  PRE: "사전",
  POST: "사후",
};
