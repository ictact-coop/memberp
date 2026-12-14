-- AlterTable
ALTER TABLE "activities" ADD COLUMN     "referenceUrls" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- AlterTable
ALTER TABLE "contributions" ADD COLUMN     "referenceUrls" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- CreateTable
CREATE TABLE "contribution_classifications" (
    "id" TEXT NOT NULL,
    "contributionId" TEXT NOT NULL,
    "classificationId" TEXT NOT NULL,

    CONSTRAINT "contribution_classifications_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "contribution_classifications_contributionId_classificationI_key" ON "contribution_classifications"("contributionId", "classificationId");

-- AddForeignKey
ALTER TABLE "contribution_classifications" ADD CONSTRAINT "contribution_classifications_contributionId_fkey" FOREIGN KEY ("contributionId") REFERENCES "contributions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "contribution_classifications" ADD CONSTRAINT "contribution_classifications_classificationId_fkey" FOREIGN KEY ("classificationId") REFERENCES "classifications"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
