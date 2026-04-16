/*
  Warnings:

  - Added the required column `updatedAt` to the `ShopifyGtm` table without a default value. This is not possible if the table is not empty.

*/
-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_ShopifyGtm" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "shop" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "containerId" TEXT NOT NULL,
    "publicId" TEXT NOT NULL,
    "name" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);
INSERT INTO "new_ShopifyGtm" ("accountId", "containerId", "createdAt", "id", "name", "publicId", "shop") SELECT "accountId", "containerId", "createdAt", "id", "name", "publicId", "shop" FROM "ShopifyGtm";
DROP TABLE "ShopifyGtm";
ALTER TABLE "new_ShopifyGtm" RENAME TO "ShopifyGtm";
CREATE UNIQUE INDEX "ShopifyGtm_shop_containerId_key" ON "ShopifyGtm"("shop", "containerId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
