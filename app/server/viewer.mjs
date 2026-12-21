/**
 * Resolve the signed-in viewer for Express routes.
 * Identity comes only from Cursor's verified header (or the local DEV_VIEWER).
 * Never trust a client-supplied userId.
 */
export async function getViewer(req) {
  try {
    const { getIdentity } = await import("../cursor/identity.ts");
    return await getIdentity(req);
  } catch {
    return { verified: false, reason: "unavailable" };
  }
}

/** Stable per-viewer key for feedback state. */
export function viewerKey(identity) {
  if (!identity?.verified || typeof identity.sub !== "string" || !identity.sub) {
    return null;
  }
  return identity.sub.slice(0, 128);
}
