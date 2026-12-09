import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // Browser CORS bypass for NewsAPI.ai (Event Registry) during web / live-reload.
    proxy: {
      "/er-api": {
        target: "https://eventregistry.org",
        changeOrigin: true,
        secure: true,
        rewrite: (path) => path.replace(/^\/er-api/, ""),
      },
    },
  },
});
