// Plain ESM twin of identity.dev.ts for Node (--experimental-strip-types) resolving
// identity.ts → ./identity.dev.js. Keep in sync with identity.dev.ts.
export const DEV_VIEWER = {
  sub: "user:dev",
  email: "dev@example.com",
  name: "Dev Viewer",
  teamId: 1,
  teamRole: "admin",
};
