-- CreateTable
CREATE TABLE "deliverables" (
    "id" TEXT NOT NULL,
    "displayId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "typeClassificationId" TEXT NOT NULL,
    "authorSubjectId" TEXT NOT NULL,
    "activityId" TEXT,
    "version" TEXT NOT NULL,
    "description" TEXT,
    "licenseNote" TEXT,
    "visibility" "Visibility" NOT NULL DEFAULT 'PENDING_REVIEW',
    "previousVersionId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdBy" TEXT,
    "updatedBy" TEXT,
    "archivedAt" TIMESTAMP(3),

    CONSTRAINT "deliverables_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "deliverable_reuses" (
    "id" TEXT NOT NULL,
    "deliverableId" TEXT NOT NULL,
    "activityId" TEXT NOT NULL,
    "reusedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdBy" TEXT,

    CONSTRAINT "deliverable_reuses_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "deliverables_displayId_key" ON "deliverables"("displayId");

-- CreateIndex
CREATE UNIQUE INDEX "deliverable_reuses_deliverableId_activityId_key" ON "deliverable_reuses"("deliverableId", "activityId");

-- AddForeignKey
ALTER TABLE "deliverables" ADD CONSTRAINT "deliverables_typeClassificationId_fkey" FOREIGN KEY ("typeClassificationId") REFERENCES "classifications"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "deliverables" ADD CONSTRAINT "deliverables_authorSubjectId_fkey" FOREIGN KEY ("authorSubjectId") REFERENCES "subjects"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "deliverables" ADD CONSTRAINT "deliverables_activityId_fkey" FOREIGN KEY ("activityId") REFERENCES "activities"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "deliverables" ADD CONSTRAINT "deliverables_previousVersionId_fkey" FOREIGN KEY ("previousVersionId") REFERENCES "deliverables"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "deliverable_reuses" ADD CONSTRAINT "deliverable_reuses_deliverableId_fkey" FOREIGN KEY ("deliverableId") REFERENCES "deliverables"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "deliverable_reuses" ADD CONSTRAINT "deliverable_reuses_activityId_fkey" FOREIGN KEY ("activityId") REFERENCES "activities"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
