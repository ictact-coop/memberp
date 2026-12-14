-- AlterTable
ALTER TABLE "contributions" ADD COLUMN     "taskId" TEXT;

-- AddForeignKey
ALTER TABLE "contributions" ADD CONSTRAINT "contributions_taskId_fkey" FOREIGN KEY ("taskId") REFERENCES "tasks"("id") ON DELETE SET NULL ON UPDATE CASCADE;
