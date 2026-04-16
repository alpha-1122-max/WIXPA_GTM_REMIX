import { json } from "@remix-run/node";
import { publishWorkspace } from "../services/gtm.server";

export const action = async ({ request }) => {
  try {
    const { accessToken, accountId, containerId, workspaceId } = await request.json();
    
    if (!accessToken || !accountId || !containerId || !workspaceId) {
      return json({ 
        success: false, 
        error: "Missing required parameters" 
      }, { status: 400 });
    }

    const result = await publishWorkspace(accessToken, accountId, containerId, workspaceId);
    
    // Check if publish failed due to scopes
    if (result.status === 'unpublished' && result.error?.includes('scope')) {
      console.warn("⚠️ Publish scope missing - continuing with unpublished workspace");
      return json({ 
        success: true, 
        workspaceId, 
        status: 'unpublished',
        warning: 'GTM container created but not published. Tags will still work in preview mode.'
      });
    }
    
    return json({ 
      success: true, 
      workspaceId, 
      status: result.status || 'published' 
    });
    
  } catch (error) {
    console.error("❌ Publish action error:", error);
    return json({ 
      success: false, 
      error: error.message 
    }, { status: 500 });
  }
};