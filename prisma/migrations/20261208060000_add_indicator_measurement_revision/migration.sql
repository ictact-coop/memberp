-- AlterTable
ALTER TABLE "indicator_measurements" ADD COLUMN     "revisionOfId" TEXT,
ADD COLUMN     "supersededById" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "indicator_measurements_supersededById_key" ON "indicator_measurements"("supersededById");

-- AddForeignKey
ALTER TABLE "indicator_measurements" ADD CONSTRAINT "indicator_measurements_revisionOfId_fkey" FOREIGN KEY ("revisionOfId") REFERENCES "indicator_measurements"("id") ON DELETE SET NULL ON UPDATE CASCADE;
