import { cosine, extractKeywordsFallback } from "./text.mjs";

let extractorPromise;

async function getExtractor() {
  if (!extractorPromise) {
    extractorPromise = (async () => {
      const { pipeline } = await import("@huggingface/transformers");
      return pipeline("feature-extraction", "Xenova/multilingual-e5-small");
    })().catch((error) => {
      extractorPromise = undefined;
      throw error;
    });
  }
  return extractorPromise;
}

async function embed(text) {
  const extractor = await getExtractor();
  const output = await extractor(`query: ${text}`, { pooling: "mean", normalize: true });
  return Array.from(output.data);
}

function candidates(text) {
  const words = String(text || "")
    .replace(/[^\p{L}\p{N}\s]+/gu, " ")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 40);
  const phrases = [];
  for (let i = 0; i < words.length; i += 1) {
    phrases.push(words[i]);
    if (i + 1 < words.length) phrases.push(`${words[i]} ${words[i + 1]}`);
  }
  return [...new Set(phrases)].slice(0, 24);
}

/** KeyBERT-style extraction: rank candidate phrases by cosine similarity to the document embedding. */
export async function extractKeywords(title, lead) {
  const doc = `${title}. ${lead}`.trim().slice(0, 500);
  try {
    const docVec = await embed(doc);
    const scored = [];
    for (const phrase of candidates(doc)) {
      const vec = await embed(phrase);
      scored.push([phrase, cosine(docVec, vec)]);
    }
    scored.sort((a, b) => b[1] - a[1]);
    const top = scored.slice(0, 3).map(([phrase]) => phrase);
    return top.length ? top : extractKeywordsFallback(title, lead);
  } catch {
    return extractKeywordsFallback(title, lead);
  }
}

export async function embedItem(title, lead) {
  try {
    return await embed(`${title}. ${String(lead || "").slice(0, 400)}`);
  } catch {
    return null;
  }
}
