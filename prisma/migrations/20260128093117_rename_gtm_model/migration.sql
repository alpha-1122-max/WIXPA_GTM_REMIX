/*
  Warnings:

  - You are about to drop the `GtmContainer` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropTable
PRAGMA foreign_keys=off;
DROP TABLE "GtmContainer";
PRAGMA foreign_keys=on;

-- CreateTable
CREATE TABLE "ShopifyGtm" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "shop" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "containerId" TEXT NOT NULL,
    "publicId" TEXT NOT NULL,
    "name" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateIndex
CREATE UNIQUE INDEX "ShopifyGtm_shop_containerId_key" ON "ShopifyGtm"("shop", "containerId");
