import { countByLanguage, mixFeed } from "../server/mixer.mjs";

function make(language, n) {
  return Array.from({ length: n }, (_, i) => ({
    id: `${language}-${i}`,
    language,
    source: `${language}-pub-${i % 4}`,
  }));
}

const mixed = mixFeed(
  {
    English: make("English", 20),
    简体中文: make("简体中文", 20),
    Français: make("Français", 20),
    Español: make("Español", 20),
  },
  ["English", "简体中文", "Français", "Español"],
  40,
  0,
);

const counts = countByLanguage(mixed);
const ok =
  mixed.length === 40 &&
  counts.English === 10 &&
  counts["简体中文"] === 10 &&
  counts["Français"] === 10 &&
  counts["Español"] === 10;

if (!ok) {
  console.error("language balance failed", counts, mixed.length);
  process.exit(1);
}
console.log("language balance ok", counts);
