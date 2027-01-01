-- AlterEnum
ALTER TYPE "NotificationType" ADD VALUE 'POST_COMMENTED';

-- CreateTable
CREATE TABLE "member_comments" (
    "id" TEXT NOT NULL,
    "postId" TEXT NOT NULL,
    "authorAccountId" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "archivedAt" TIMESTAMP(3),
    "archivedBy" TEXT,

    CONSTRAINT "member_comments_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "member_comments" ADD CONSTRAINT "member_comments_postId_fkey" FOREIGN KEY ("postId") REFERENCES "member_posts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
