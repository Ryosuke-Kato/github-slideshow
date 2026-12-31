/**
 * Pack chrome-extension/ into app/public/polyjournal-save.zip for download.
 */
import { cpSync, mkdirSync, rmSync } from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const appRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const repoRoot = path.resolve(appRoot, "..");
const source = path.join(repoRoot, "chrome-extension");
const staging = path.join(appRoot, ".chrome-extension-pack");
const folder = path.join(staging, "polyjournal-save");
const zipPath = path.join(appRoot, "public", "polyjournal-save.zip");
const files = [
  "manifest.json",
  "background.js",
  "currents-bridge.js",
  "popup.html",
  "popup.js",
  "popup.css",
  "README.md",
  "icons",
];

rmSync(staging, { recursive: true, force: true });
mkdirSync(folder, { recursive: true });
for (const name of files) {
  cpSync(path.join(source, name), path.join(folder, name), { recursive: true });
}
rmSync(zipPath, { force: true });
execFileSync("zip", ["-r", "-X", zipPath, "polyjournal-save"], {
  cwd: staging,
  stdio: "inherit",
});
rmSync(staging, { recursive: true, force: true });
console.log(`Packed ${zipPath}`);
