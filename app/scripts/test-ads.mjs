/**
 * Ads occupy 20% of Read and Watch lists, match selected topics,
 * and use titles in the first language.
 */
import assert from "node:assert/strict";
import { AD_CATALOG, adTitle } from "../src/data/ads.ts";
import { adShare, insertAds, selectAds } from "../src/lib/ads.ts";

const settings = {
  languages: ["English", "Français"],
  commonTopics: ["Politics", "Engineering - IT"],
  topicsByLanguage: { Français: ["Food"] },
  focusedLanguage: "English",
  firstLanguage: "日本語",
  customLanguages: [],
  customTopics: [],
};

const staticAds = selectAds("static", settings);
const videoAds = selectAds("video", settings);

assert.ok(staticAds.length >= 3, "expected topic-matched static ads");
assert.ok(videoAds.every((ad) => ad.kind === "video"));
assert.ok(staticAds.every((ad) => ad.kind === "static"));
assert.deepEqual(
  [...new Set(staticAds.map((ad) => ad.topic))].sort(),
  ["Engineering - IT", "Food", "Politics"],
);
assert.equal(adTitle(staticAds[0], "日本語").includes("フィード"), true);
assert.equal(
  staticAds.some((ad) => ad.topic === "Sports"),
  false,
  "unselected topic Sports should not be preferred",
);

const items = Array.from({ length: 20 }, (_, index) => ({ id: `n${index}` }));
const slots = insertAds(items, staticAds);
assert.equal(slots.filter((slot) => slot.kind === "item").length, 20);
assert.equal(slots.filter((slot) => slot.kind === "ad").length, 5);
assert.equal(adShare(slots), 0.2);
assert.equal(slots[4].kind, "ad");
assert.equal(slots[0].kind, "item");

assert.ok(AD_CATALOG.some((ad) => ad.kind === "static" && ad.topic === "Politics"));
assert.ok(AD_CATALOG.some((ad) => ad.kind === "video" && ad.videoUrl));

console.log("ads ok", {
  static: staticAds.length,
  video: videoAds.length,
  share: adShare(slots),
  title: adTitle(staticAds[0], "日本語"),
});
