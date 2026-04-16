-- CreateTable
CREATE TABLE "ServerTracking" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "shop" TEXT NOT NULL,
    "platform" TEXT NOT NULL,
    "measurementId" TEXT,
    "pixelId" TEXT,
    "accessToken" TEXT,
    "apiSecret" TEXT,
    "enabled" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateIndex
CREATE INDEX "ServerTracking_shop_enabled_idx" ON "ServerTracking"("shop", "enabled");

-- CreateIndex
CREATE UNIQUE INDEX "ServerTracking_shop_platform_key" ON "ServerTracking"("shop", "platform");
