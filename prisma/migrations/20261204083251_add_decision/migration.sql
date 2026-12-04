-- CreateTable
CREATE TABLE "decisions" (
    "id" TEXT NOT NULL,
    "displayId" TEXT NOT NULL,
    "agenda" TEXT NOT NULL,
    "resolution" TEXT NOT NULL,
    "basis" TEXT,
    "decisionBodySubjectId" TEXT,
    "decidedAt" TIMESTAMP(3) NOT NULL,
    "activityId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdBy" TEXT,
    "updatedBy" TEXT,
    "archivedAt" TIMESTAMP(3),

    CONSTRAINT "decisions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "decisions_displayId_key" ON "decisions"("displayId");

-- AddForeignKey
ALTER TABLE "decisions" ADD CONSTRAINT "decisions_decisionBodySubjectId_fkey" FOREIGN KEY ("decisionBodySubjectId") REFERENCES "subjects"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "decisions" ADD CONSTRAINT "decisions_activityId_fkey" FOREIGN KEY ("activityId") REFERENCES "activities"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AlterTable: 결정에도 업무가 달릴 수 있도록 activityId를 선택으로 바꾸고
-- decisionId를 추가한다. activityId가 필수였을 때 만든 기존 FK(RESTRICT)를
-- 선택 필드의 Prisma 기본값(SET NULL)으로 다시 맞춘다(Contribution의
-- activityId/needId FK와 같은 패턴).
ALTER TABLE "tasks" DROP CONSTRAINT "tasks_activityId_fkey";
ALTER TABLE "tasks" ALTER COLUMN "activityId" DROP NOT NULL;
ALTER TABLE "tasks" ADD COLUMN "decisionId" TEXT;

-- CreateIndex
CREATE INDEX "tasks_decisionId_status_idx" ON "tasks"("decisionId", "status");

-- AddForeignKey
ALTER TABLE "tasks" ADD CONSTRAINT "tasks_activityId_fkey" FOREIGN KEY ("activityId") REFERENCES "activities"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tasks" ADD CONSTRAINT "tasks_decisionId_fkey" FOREIGN KEY ("decisionId") REFERENCES "decisions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- 업무는 활동 또는 결정 중 정확히 하나에 속한다 (Contribution의 activity/need
-- xor 체크, 20260916095244_add_contribution_activity_need_xor_check와 같은 원칙)
ALTER TABLE "tasks"
  ADD CONSTRAINT "tasks_activity_or_decision_xor"
  CHECK (
    (("activityId" IS NOT NULL)::int + ("decisionId" IS NOT NULL)::int) = 1
  );
