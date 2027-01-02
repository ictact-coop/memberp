-- AlterEnum
ALTER TYPE "LoginTokenPurpose" ADD VALUE 'PASSWORD_SETUP';

-- DropIndex
DROP INDEX "resources_status_idx";

-- AlterTable
ALTER TABLE "accounts" ADD COLUMN     "passwordHash" TEXT;
