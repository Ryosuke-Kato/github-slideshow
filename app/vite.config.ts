import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const root = dirname(fileURLToPath(import.meta.url));
const androidVersion = JSON.parse(readFileSync(join(root, "android-version.json"), "utf8")) as {
  versionCode: number;
  versionName: string;
};

export default defineConfig({
  plugins: [react()],
  define: {
    __CURRENTS_VERSION_NAME__: JSON.stringify(androidVersion.versionName),
    __CURRENTS_VERSION_CODE__: JSON.stringify(androidVersion.versionCode),
  },
  server: {
    proxy: {
      "/api": {
        target: "http://127.0.0.1:8787",
        changeOrigin: true,
      },
    },
  },
});
