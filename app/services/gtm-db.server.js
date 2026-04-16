import prisma from "../db.server";

export async function saveGtmContainer(shop, container) {
  // ✅ Validations
  if (!shop) throw new Error("Shop is undefined");
  if (!container) throw new Error("Container data is undefined");
  if (!container.containerId) throw new Error("Container ID is missing");

  // ✅ UPSERT INTO DATABASE
  try {
    return await prisma.ShopifyGtm.upsert({
      where: {
        shop_containerId: {
          shop,
          containerId: container.containerId,
        },
      },
      update: {
        publicId: container.publicId,
        name: container.name,
      },
      create: {
        shop,
        accountId: container.accountId || undefined,
        containerId: container.containerId,
        publicId: container.publicId,
        name: container.name,
      },
    });
  } catch (e) {
    console.error("🔥 Prisma Error:", e);
    throw e;
  }
}



export async function saveGtmWorkspace(shop, workspace) {
  if (!shop) throw new Error("Shop is undefined");
  if (!workspace) throw new Error("Workspace data is undefined");
  if (!workspace.workspaceId) throw new Error("Workspace ID is missing");

  try {
    return await prisma.GtmWorkspace.upsert({
      where: {
        shop_workspaceId: {
          shop,
          workspaceId: workspace.workspaceId,
        },
      },
      update: {
        name: workspace.name,
        path: workspace.path,
      },
      create: {
        shop,
        workspaceId: workspace.workspaceId,
        name: workspace.name,
        path: workspace.path,
      },
    });
  } catch (e) {
    console.error("🔥 Prisma Error (Workspace):", e);
    throw e;
  }
}