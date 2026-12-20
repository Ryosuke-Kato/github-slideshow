import assert from "node:assert/strict";
import {
  applyFlashAnswer,
  cardFromItem,
  dueCardsForLanguage,
  isMastered,
  languageStats,
  makePhraseId,
  upsertSavedPhrase,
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
let phrases = [];
assert.equal(languageStats(items, phrases, mastery).find((row) => row.language === "English")?.due, 2);
assert.equal(dueCardsForLanguage(items, phrases, "English", mastery, 10).length, 2);

phrases = upsertSavedPhrase(phrases, {
  phrase: "Stocks rose after the vote.",
  translation: "Las acciones subieron después de la votación.",
  language: "English",
  firstLanguage: "Español",
  sourceItemId: "a1",
  sourceTitle: "Hello world politics",
});
assert.equal(phrases[0].id, makePhraseId("Stocks rose after the vote.", "English"));
assert.equal(languageStats(items, phrases, mastery).find((row) => row.language === "English")?.saved, 3);
assert.equal(dueCardsForLanguage(items, phrases, "English", mastery, 10)[0].kind, "phrase");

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
