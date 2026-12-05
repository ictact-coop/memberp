-- CreateEnum
CREATE TYPE "ResourceStatus" AS ENUM ('AVAILABLE', 'LENT', 'IN_REPAIR', 'DISPOSED');

-- CreateTable
CREATE TABLE "resources" (
    "id" TEXT NOT NULL,
    "displayId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "status" "ResourceStatus" NOT NULL DEFAULT 'AVAILABLE',
    "currentHolderSubjectId" TEXT,
    "expectedReturnDate" TIMESTAMP(3),
    "acquiredAt" TIMESTAMP(3),
    "disposedAt" TIMESTAMP(3),
    "disposeReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdBy" TEXT,
    "updatedBy" TEXT,

    CONSTRAINT "resources_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "resources_displayId_key" ON "resources"("displayId");

-- CreateIndex
CREATE INDEX "resources_status_idx" ON "resources"("status");

-- AddForeignKey
ALTER TABLE "resources" ADD CONSTRAINT "resources_currentHolderSubjectId_fkey" FOREIGN KEY ("currentHolderSubjectId") REFERENCES "subjects"("id") ON DELETE SET NULL ON UPDATE CASCADE;
