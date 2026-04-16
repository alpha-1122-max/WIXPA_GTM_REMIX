-- CreateTable
CREATE TABLE "GtmContainer" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "shop" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "containerId" TEXT NOT NULL,
    "publicId" TEXT NOT NULL,
    "name" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateIndex
CREATE UNIQUE INDEX "GtmContainer_shop_containerId_key" ON "GtmContainer"("shop", "containerId");
