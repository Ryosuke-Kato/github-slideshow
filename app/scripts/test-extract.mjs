import assert from "node:assert/strict";
import { displayImageUrl, extractArticle, extractImage, paragraphsFromHtml, paragraphsFromText, resolveImageUrl } from "../server/extract.mjs";
import { canonicalUrl, decodeEntities, isChallengeText, isReadableBody } from "../server/text.mjs";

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
assert.equal(isChallengeText("为保障您的访问安全，系统正在检测当前网络环境，该过程通常需要几秒钟，请耐心等待"), true);
assert.equal(isReadableBody("为保障您的访问安全，系统正在检测当前网络环境，该过程通常需要几秒钟，请耐心等待"), false);
assert.equal(
  canonicalUrl("http://go.rss.sina.com.cn/redirect.php?url=http://sports.sina.com.cn/g/laliga/2018-09-23/doc-ifxeuwwr7344441.shtml"),
  "http://sports.sina.com.cn/g/laliga/2018-09-23/doc-ifxeuwwr7344441.shtml",
);
assert.equal(
  displayImageUrl("http://politics.people.com.cn/mediafile/pic/BIG/20250605/27/5808550813169132831.png"),
  "https://www.people.com.cn/mediafile/pic/BIG/20250605/27/5808550813169132831.png",
);
assert.equal(
  extractImage(
    '<img src="/img/logo.png"><img src="/mediafile/pic/BIG/20250605/27/5808550813169132831.png">',
    "http://politics.people.com.cn/n1/2025/0605/c1001-40494898.html",
  ),
  "https://www.people.com.cn/mediafile/pic/BIG/20250605/27/5808550813169132831.png",
);
assert.equal(
  extractImage('<img src="/img/2020peopleindex/img/dyz/01.png">', "http://edu.people.com.cn/n1/2016/0405/c1006-28250127.html"),
  "",
);

console.log("extract helpers ok");
