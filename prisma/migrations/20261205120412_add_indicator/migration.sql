-- CreateEnum
CREATE TYPE "IndicatorEvidenceLevel" AS ENUM ('EXTERNAL_RECORD', 'STAFF_CONFIRMED', 'SELF_REPORTED', 'ESTIMATED');

-- CreateTable
CREATE TABLE "indicator_definitions" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "formula" TEXT NOT NULL,
    "unit" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdBy" TEXT,
    "updatedBy" TEXT,

    CONSTRAINT "indicator_definitions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "indicator_measurements" (
    "id" TEXT NOT NULL,
    "displayId" TEXT NOT NULL,
    "definitionId" TEXT NOT NULL,
    "periodStart" TIMESTAMP(3) NOT NULL,
    "periodEnd" TIMESTAMP(3) NOT NULL,
    "value" DECIMAL(14,2) NOT NULL,
    "evidenceLevel" "IndicatorEvidenceLevel" NOT NULL DEFAULT 'SELF_REPORTED',
    "scopeNote" TEXT,
    "note" TEXT,
    "formulaSnapshot" TEXT NOT NULL,
    "unitSnapshot" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdBy" TEXT,

    CONSTRAINT "indicator_measurements_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "indicator_definitions_code_key" ON "indicator_definitions"("code");

-- CreateIndex
CREATE UNIQUE INDEX "indicator_measurements_displayId_key" ON "indicator_measurements"("displayId");

-- CreateIndex
CREATE INDEX "indicator_measurements_definitionId_periodStart_idx" ON "indicator_measurements"("definitionId", "periodStart");

-- AddForeignKey
ALTER TABLE "indicator_measurements" ADD CONSTRAINT "indicator_measurements_definitionId_fkey" FOREIGN KEY ("definitionId") REFERENCES "indicator_definitions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- 기간은 시작일 이후 끝나야 한다
ALTER TABLE "indicator_measurements"
  ADD CONSTRAINT "indicator_measurements_period_order"
  CHECK ("periodEnd" >= "periodStart");
