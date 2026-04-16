-- CreateTable
CREATE TABLE "GtmWorkspace" (
    "shop" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "path" TEXT NOT NULL,

    PRIMARY KEY ("shop", "workspaceId")
);
