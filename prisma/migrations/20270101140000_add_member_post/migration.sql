-- CreateEnum
CREATE TYPE "PostKind" AS ENUM ('NOTICE', 'EVENT', 'ACTIVITY_NEWS', 'PROGRESS', 'DECISION_SUMMARY', 'PARTICIPATION_CALL');

-- CreateEnum
CREATE TYPE "PostPublicationState" AS ENUM ('DRAFT', 'PUBLISHED', 'WITHDRAWN');

-- CreateEnum
CREATE TYPE "PostEventStatus" AS ENUM ('SCHEDULED', 'IN_PROGRESS', 'DONE', 'CHANGED_OR_CANCELLED');

-- CreateTable
CREATE TABLE "member_posts" (
    "id" TEXT NOT NULL,
    "displayId" TEXT NOT NULL,
    "kind" "PostKind" NOT NULL,
    "organizationSubjectId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "occurredAt" TIMESTAMP(3),
    "startsAt" TIMESTAMP(3),
    "endsAt" TIMESTAMP(3),
    "allDay" BOOLEAN NOT NULL DEFAULT true,
    "eventStatus" "PostEventStatus",
    "audience" "Visibility" NOT NULL DEFAULT 'TEAM',
    "publicationState" "PostPublicationState" NOT NULL DEFAULT 'DRAFT',
    "publishedAt" TIMESTAMP(3),
    "withdrawnAt" TIMESTAMP(3),
    "withdrawnReason" TEXT,
    "sourceUrl" TEXT,
    "location" TEXT,
    "relatedActivityId" TEXT,
    "relatedDecisionId" TEXT,
    "authorAccountId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "updatedBy" TEXT,
    "archivedAt" TIMESTAMP(3),

    CONSTRAINT "member_posts_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "member_posts_displayId_key" ON "member_posts"("displayId");

-- AddForeignKey
ALTER TABLE "member_posts" ADD CONSTRAINT "member_posts_organizationSubjectId_fkey" FOREIGN KEY ("organizationSubjectId") REFERENCES "subjects"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "member_posts" ADD CONSTRAINT "member_posts_relatedActivityId_fkey" FOREIGN KEY ("relatedActivityId") REFERENCES "activities"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "member_posts" ADD CONSTRAINT "member_posts_relatedDecisionId_fkey" FOREIGN KEY ("relatedDecisionId") REFERENCES "decisions"("id") ON DELETE SET NULL ON UPDATE CASCADE;
