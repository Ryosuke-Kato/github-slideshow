import assert from "node:assert/strict";
import {
  applyFlashAnswer,
  cardFromItem,
  dueCardsForLanguage,
  isMastered,
  languageStats,
} from "../src/lib/flashcards.ts";

const items = [
  {
    id: "a1",
    type: "news",
    title: "Hello world politics",
    description: "A short lead about elections.",
    language: "English",
    topic: "Politics",
    imageUrl: "",
    source: "BBC",
    publishedAt: new Date().toISOString(),
    url: "https://example.com/a1",
  },
  {
    id: "a2",
    type: "video",
    title: "Clip title",
    description: "",
    language: "English",
    topic: "Politics",
    imageUrl: "",
    source: "CNN",
    publishedAt: new Date().toISOString(),
    url: "https://example.com/a2",
  },
  {
    id: "f1",
    type: "news",
    title: "Bonjour",
    description: "Une phrase.",
    language: "Français",
    topic: "Politics",
    imageUrl: "",
    source: "France 24",
    publishedAt: new Date().toISOString(),
    url: "https://example.com/f1",
  },
];

let mastery = {};
assert.equal(languageStats(items, mastery).find((row) => row.language === "English")?.due, 2);
assert.equal(dueCardsForLanguage(items, "English", mastery, 10).length, 2);

mastery = applyFlashAnswer(mastery, "a1", true);
assert.equal(mastery.a1.correctStreak, 1);
assert.equal(isMastered(mastery, "a1"), false);
mastery = applyFlashAnswer(mastery, "a1", true);
assert.equal(isMastered(mastery, "a1"), true);
mastery = applyFlashAnswer(mastery, "a1", false);
assert.equal(mastery.a1.correctStreak, 0);

const card = cardFromItem(items[0]);
assert.equal(card?.phrase.includes("elections") || card?.phrase.includes("Hello"), true);
console.log("flashcards ok");
