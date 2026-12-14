-- 모든 결정은 회의(domain="ACTIVITY_MEETING" 분류가 붙은 Activity)와 반드시
-- 연결되어야 한다(회의 분류 라운드). Decision.activityId를 NOT NULL로 좁히기
-- 전에, 이미 activityId가 비어 있는 기존 결정이 있다면 "미상 회의(소급 등록)"
-- 라는 자리표시 활동 하나를 만들어 전부 그 활동에 연결한다 — 운영 중인
-- 배포(Vercel 빌드 때 이 마이그레이션이 그대로 실행된다)에서 기존 데이터가
-- 있어도 깨지지 않게 하기 위한 안전장치다. 그런 결정이 하나도 없으면 DO
-- 블록 전체가 아무 일도 하지 않는다.
DO $$
DECLARE
  v_manager_id TEXT;
  v_activity_id TEXT;
  v_classification_id TEXT;
  v_seq INTEGER;
  v_display_id TEXT;
BEGIN
  IF EXISTS (SELECT 1 FROM "decisions" WHERE "activityId" IS NULL) THEN
    -- 책임자로 쓸 계정: 비어 있던 결정들을 만든 사람 중 하나, 없으면 가장
    -- 먼저 만들어진 활성 계정.
    SELECT COALESCE(
      (SELECT "createdBy" FROM "decisions" WHERE "activityId" IS NULL AND "createdBy" IS NOT NULL LIMIT 1),
      (SELECT "id" FROM "accounts" WHERE "status" = 'ACTIVE' ORDER BY "createdAt" ASC LIMIT 1)
    ) INTO v_manager_id;

    -- 활동 표시번호는 nextDisplayId()와 같은 규칙(접두사별 원자적 채번)으로 맞춘다.
    INSERT INTO "display_sequences" ("prefix", "lastValue") VALUES ('ACT', 1)
      ON CONFLICT ("prefix") DO UPDATE SET "lastValue" = "display_sequences"."lastValue" + 1
      RETURNING "lastValue" INTO v_seq;
    v_display_id := 'ACT-' || LPAD(v_seq::text, 4, '0');

    v_activity_id := gen_random_uuid()::text;
    INSERT INTO "activities" (
      "id", "displayId", "title", "managementType", "missions", "purpose",
      "managerAccountId", "status", "visibility", "createdAt", "updatedAt"
    ) VALUES (
      v_activity_id, v_display_id, '미상 회의(소급 등록)', 'ORG_ACTIVITY', ARRAY[]::"Mission"[],
      '회의-결정 연결을 의무화하기 전에 등록된 결정을 소급으로 연결하기 위해 자동 생성된 활동입니다. 실제 회의가 아닙니다.',
      v_manager_id, 'CLOSED', 'RESTRICTED', now(), now()
    );

    INSERT INTO "classifications" ("id", "domain", "code", "label", "active")
    VALUES (gen_random_uuid()::text, 'ACTIVITY_MEETING', 'RETROACTIVE_UNKNOWN', '미상 회의(소급 등록)', false)
    ON CONFLICT ("domain", "code") DO NOTHING;

    SELECT "id" INTO v_classification_id FROM "classifications"
      WHERE "domain" = 'ACTIVITY_MEETING' AND "code" = 'RETROACTIVE_UNKNOWN';

    INSERT INTO "activity_classifications" ("id", "activityId", "classificationId")
    VALUES (gen_random_uuid()::text, v_activity_id, v_classification_id);

    UPDATE "decisions" SET "activityId" = v_activity_id WHERE "activityId" IS NULL;
  END IF;
END $$;

-- DropForeignKey
ALTER TABLE "decisions" DROP CONSTRAINT "decisions_activityId_fkey";

-- AlterTable
ALTER TABLE "decisions" ALTER COLUMN "activityId" SET NOT NULL;

-- AddForeignKey
ALTER TABLE "decisions" ADD CONSTRAINT "decisions_activityId_fkey" FOREIGN KEY ("activityId") REFERENCES "activities"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
