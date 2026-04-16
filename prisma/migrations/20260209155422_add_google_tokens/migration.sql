-- AlterTable
ALTER TABLE "Session" ADD COLUMN "googleAccessToken" TEXT;
ALTER TABLE "Session" ADD COLUMN "googleRefreshToken" TEXT;
ALTER TABLE "Session" ADD COLUMN "googleTokenExpiry" DATETIME;
