-- CreateEnum
CREATE TYPE "InvoiceStatus" AS ENUM ('DRAFT', 'PENDING_APPROVAL', 'CONFIRMED', 'REJECTED', 'CANCELLED');

-- CreateTable
CREATE TABLE "contracts" (
    "id" TEXT NOT NULL,
    "displayId" TEXT NOT NULL,
    "counterpartSubjectId" TEXT NOT NULL,
    "activityId" TEXT,
    "title" TEXT NOT NULL,
    "contractAmount" DECIMAL(14,2) NOT NULL,
    "startDate" TIMESTAMP(3),
    "endDate" TIMESTAMP(3),
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdBy" TEXT,
    "updatedBy" TEXT,

    CONSTRAINT "contracts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "invoices" (
    "id" TEXT NOT NULL,
    "displayId" TEXT NOT NULL,
    "contractId" TEXT NOT NULL,
    "amount" DECIMAL(14,2) NOT NULL,
    "dueDate" TIMESTAMP(3) NOT NULL,
    "status" "InvoiceStatus" NOT NULL DEFAULT 'DRAFT',
    "preparedByAccountId" TEXT NOT NULL,
    "approverAccountId" TEXT NOT NULL,
    "rejectReason" TEXT,
    "cancelReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdBy" TEXT,
    "updatedBy" TEXT,

    CONSTRAINT "invoices_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "contracts_displayId_key" ON "contracts"("displayId");

-- CreateIndex
CREATE UNIQUE INDEX "invoices_displayId_key" ON "invoices"("displayId");

-- CreateIndex
CREATE INDEX "invoices_contractId_status_idx" ON "invoices"("contractId", "status");

-- AddForeignKey
ALTER TABLE "contracts" ADD CONSTRAINT "contracts_counterpartSubjectId_fkey" FOREIGN KEY ("counterpartSubjectId") REFERENCES "subjects"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "contracts" ADD CONSTRAINT "contracts_activityId_fkey" FOREIGN KEY ("activityId") REFERENCES "activities"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "invoices" ADD CONSTRAINT "invoices_contractId_fkey" FOREIGN KEY ("contractId") REFERENCES "contracts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- 금액은 부동소수점으로 저장하지 않는다는 원칙과 별개로, 0 미만 금액은
-- 데이터 오류로 본다 (contributions_minutes_non_negative와 같은 원칙)
ALTER TABLE "contracts"
  ADD CONSTRAINT "contracts_contract_amount_non_negative"
  CHECK ("contractAmount" >= 0);

ALTER TABLE "invoices"
  ADD CONSTRAINT "invoices_amount_non_negative"
  CHECK ("amount" >= 0);

-- 청구 승인은 작성자·승인자 2단계다 — 작성자가 자기 청구를 승인하는 걸
-- 구조적으로 막는다(애플리케이션 검증과 별개로 DB에서도 보강)
ALTER TABLE "invoices"
  ADD CONSTRAINT "invoices_preparer_not_approver"
  CHECK ("preparedByAccountId" != "approverAccountId");
