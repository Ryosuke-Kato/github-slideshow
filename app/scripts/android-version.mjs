#!/usr/bin/env node
/**
 * Read or bump the Android test version in android-version.json.
 *
 *   node scripts/android-version.mjs           # print JSON
 *   node scripts/android-version.mjs print     # print "versionName versionCode"
 *   node scripts/android-version.mjs bump      # +1 versionCode, patch versionName
 */
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const file = path.join(root, "android-version.json");

function load() {
  const data = JSON.parse(readFileSync(file, "utf8"));
  const versionCode = Number(data.versionCode);
  const versionName = String(data.versionName ?? "").trim();
  if (!Number.isInteger(versionCode) || versionCode < 1) {
    throw new Error(`android-version.json versionCode must be an integer >= 1`);
  }
  if (!/^\d+\.\d+\.\d+$/.test(versionName)) {
    throw new Error(`android-version.json versionName must look like 1.0.1`);
  }
  return { versionCode, versionName };
}

function save(next) {
  writeFileSync(file, `${JSON.stringify(next, null, 2)}\n`);
}

function bumpPatch(versionName) {
  const [major, minor, patch] = versionName.split(".").map(Number);
  return `${major}.${minor}.${patch + 1}`;
}

const cmd = process.argv[2] ?? "json";
const current = load();

if (cmd === "json") {
  process.stdout.write(`${JSON.stringify(current)}\n`);
} else if (cmd === "print") {
  process.stdout.write(`${current.versionName} ${current.versionCode}\n`);
} else if (cmd === "bump") {
  const next = {
    versionCode: current.versionCode + 1,
    versionName: bumpPatch(current.versionName),
  };
  save(next);
  process.stdout.write(`${next.versionName} ${next.versionCode}\n`);
} else {
  console.error(`Unknown command: ${cmd}`);
  process.exit(1);
}
