import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // Browser CORS bypass for NewsAPI.org during web / live-reload.
    proxy: {
      "/newsapi": {
        target: "https://newsapi.org",
        changeOrigin: true,
        secure: true,
        rewrite: (path) => path.replace(/^\/newsapi/, ""),
      },
    },
  },
});
