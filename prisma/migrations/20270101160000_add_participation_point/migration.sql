-- CreateTable
CREATE TABLE "participation_points" (
    "id" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "postId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "participation_points_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "participation_points_accountId_postId_key" ON "participation_points"("accountId", "postId");

-- AddForeignKey
ALTER TABLE "participation_points" ADD CONSTRAINT "participation_points_postId_fkey" FOREIGN KEY ("postId") REFERENCES "member_posts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
