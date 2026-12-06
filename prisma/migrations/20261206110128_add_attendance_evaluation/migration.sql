-- CreateEnum
CREATE TYPE "EvaluationTiming" AS ENUM ('PRE', 'POST');

-- CreateTable
CREATE TABLE "attendances" (
    "id" TEXT NOT NULL,
    "activityId" TEXT NOT NULL,
    "participantSubjectId" TEXT,
    "courseIdentifier" TEXT,
    "attendedAt" TIMESTAMP(3) NOT NULL,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdBy" TEXT,

    CONSTRAINT "attendances_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "evaluations" (
    "id" TEXT NOT NULL,
    "activityId" TEXT NOT NULL,
    "participantSubjectId" TEXT,
    "courseIdentifier" TEXT,
    "timing" "EvaluationTiming" NOT NULL,
    "score" DECIMAL(5,2),
    "responseText" TEXT,
    "submittedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdBy" TEXT,

    CONSTRAINT "evaluations_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "attendances" ADD CONSTRAINT "attendances_activityId_fkey" FOREIGN KEY ("activityId") REFERENCES "activities"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "attendances" ADD CONSTRAINT "attendances_participantSubjectId_fkey" FOREIGN KEY ("participantSubjectId") REFERENCES "subjects"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "evaluations" ADD CONSTRAINT "evaluations_activityId_fkey" FOREIGN KEY ("activityId") REFERENCES "activities"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "evaluations" ADD CONSTRAINT "evaluations_participantSubjectId_fkey" FOREIGN KEY ("participantSubjectId") REFERENCES "subjects"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- 참여자는 Subject 또는 과정 내 식별자 중 정확히 하나로 구분한다
-- (Contribution의 activity/need xor와 같은 원칙)
ALTER TABLE "attendances"
  ADD CONSTRAINT "attendances_participant_xor"
  CHECK (
    (("participantSubjectId" IS NOT NULL)::int + ("courseIdentifier" IS NOT NULL)::int) = 1
  );

ALTER TABLE "evaluations"
  ADD CONSTRAINT "evaluations_participant_xor"
  CHECK (
    (("participantSubjectId" IS NOT NULL)::int + ("courseIdentifier" IS NOT NULL)::int) = 1
  );

-- 과정 내 중복 출석 방지(FR-16 핵심 검수). 일반 @@unique는 NULL을 서로
-- 다르다고 보므로("익명 참여자도 과정 내 중복 방지"에 쓸모없음) 두 축
-- 각각에 WHERE 절이 있는 부분 유일 인덱스를 둔다 — Prisma 스키마 DSL로는
-- 표현할 수 없어 raw SQL로 추가한다.
CREATE UNIQUE INDEX "attendances_activity_subject_unique"
  ON "attendances"("activityId", "participantSubjectId")
  WHERE "participantSubjectId" IS NOT NULL;

CREATE UNIQUE INDEX "attendances_activity_identifier_unique"
  ON "attendances"("activityId", "courseIdentifier")
  WHERE "courseIdentifier" IS NOT NULL;

-- 같은 참여자가 같은 과정에 같은 시점(PRE/POST) 평가를 두 번 내는 것도
-- 같은 원칙으로 막는다 — "학습 변화" 지표가 참여자당 PRE 1건·POST 1건을
-- 전제로 짝짓기 때문이다.
CREATE UNIQUE INDEX "evaluations_activity_subject_timing_unique"
  ON "evaluations"("activityId", "participantSubjectId", "timing")
  WHERE "participantSubjectId" IS NOT NULL;

CREATE UNIQUE INDEX "evaluations_activity_identifier_timing_unique"
  ON "evaluations"("activityId", "courseIdentifier", "timing")
  WHERE "courseIdentifier" IS NOT NULL;
