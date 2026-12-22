import assert from "node:assert/strict";
import { extractArticle, extractImage, paragraphsFromHtml, paragraphsFromText, resolveImageUrl } from "../server/extract.mjs";
import { decodeEntities, isReadableBody } from "../server/text.mjs";

assert.equal(decodeEntities("continent&#x2019;s economic and&hellip;"), "continent’s economic and…");
assert.equal(isReadableBody("continent&#x2019;s economic and&#x2026;"), false);
assert.equal(
  isReadableBody("The demand for compute is driving a linguistic shift from boardrooms to films."),
  true,
);
assert.equal(isReadableBody("A7f3K9qLmN2pQxR8sT1uVwYz0123456789abcd"), false);

const bbcThumb = resolveImageUrl("https://ichef.bbci.co.uk/ace/standard/240/cpsprodpb/38da/live/example.jpg");
assert.match(bbcThumb, /ichef\.bbci\.co\.uk/);

const html = `
  <html><head>
    <meta property="og:image" content="/images/story.jpg" />
  </head>
  <body>
    <article>
      <p>Officials said the overnight talks produced a draft agreement on shipping routes through the strait.</p>
      <p>A second round is scheduled for Friday after both sides asked for more time to brief their cabinets.</p>
    </article>
  </body></html>
`;
assert.equal(extractImage(html, "https://news.example/story"), "https://news.example/images/story.jpg");
const article = extractArticle(html, "https://news.example/story");
assert.equal(article.paragraphs.length, 2);

const rss = paragraphsFromText(
  "Police are still trying to identify an unknown seventh suspect as part of their ongoing investigation.",
);
assert.equal(rss.length, 1);
assert.equal(paragraphsFromHtml("<div>cookie subscribe newsletter</div>").length, 0);

console.log("extract helpers ok");
