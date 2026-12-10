import express from "express";
import { createProxyMiddleware } from "http-proxy-middleware";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dist = path.join(__dirname, "dist");
const port = Number(process.env.PORT || 3000);

const app = express();

// Production CORS bypass for NewsAPI.org (Vite proxy only covers `npm run dev`).
app.use(
  "/newsapi",
  createProxyMiddleware({
    target: "https://newsapi.org",
    changeOrigin: true,
    pathRewrite: { "^/newsapi": "" },
    secure: true,
  }),
);

app.use(express.static(dist));
app.get(/.*/, (_req, res) => {
  res.sendFile(path.join(dist, "index.html"));
});

app.listen(port, "0.0.0.0", () => {
  console.log(`Currents listening on http://127.0.0.1:${port}`);
});
