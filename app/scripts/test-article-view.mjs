import assert from "node:assert/strict";
import {
  isPublisherHomepage,
  mobileAlternateUrl,
  pageLooksMissing,
  isChallengeInterstitial,
  hkoForecastFeedUrl,
  hkoForecastHtml,
  pinViewport,
  preferredArticleUrl,
  publisherPageReadable,
  sanitizePublisherHtml,
} from "../src/lib/mobileArticle.ts";
import { readableParagraphs } from "../src/lib/challenge.ts";
import { prepareArticleHtml } from "../server/articleView.mjs";

assert.equal(
  preferredArticleUrl("https://www.ithome.com/1/049/447.htm"),
  "https://m.ithome.com/html/1049447.htm",
);
assert.equal(
  preferredArticleUrl("https://m.ithome.com/html/1049447.htm"),
  "https://m.ithome.com/html/1049447.htm",
);
assert.equal(
  preferredArticleUrl("https://www.huxiu.com/article/4918221.html?f=rss"),
  "https://m.huxiu.com/article/4918221.html?f=rss",
);
assert.equal(
  preferredArticleUrl("https://www.cnbeta.com.tw/articles/tech/1593184.htm"),
  "https://m.cnbeta.com.tw/view/1593184.htm",
);
assert.equal(publisherPageReadable("<html><body><div id=\"app\"></div></body></html>"), false);
assert.equal(
  publisherPageReadable(
    "<html><body><p>北京市气象台发布大风蓝色预警，北京大部地区阵风可达七到八级。请有关单位和人员做好防范准备，注意出行安全，避免在广告牌和临时搭建物附近停留。</p></body></html>",
  ),
  true,
);
assert.equal(
  publisherPageReadable(sanitizePublisherHtml("<html><head><title>IT之家</title></head><body><p>Galaxy S27 手机将首发，三星通过系统更新带来新的拍照构图功能，并确认系列机型会率先搭载。</p></body></html>", "https://m.ithome.com/html/1049447.htm")),
  true,
);
assert.equal(
  isChallengeInterstitial("<html><head><title>Just a moment...</title></head><body>Just a moment...</body></html>"),
  true,
);
assert.equal(
  isChallengeInterstitial(
    `<html><head><title>内存短缺引发职场盗窃潮 - cnBeta.COM</title></head><body>${"内存短缺引发职场盗窃潮，厂商正在调整库存。".repeat(800)}<script src="/cdn-cgi/challenge-platform/scripts/jsd/main.js"></script></body></html>`,
  ),
  false,
);
assert.equal(
  mobileAlternateUrl(
    '<script>var wap_url="/m/tp/hd/2026/1230/183748.shtml";</script>',
    "https://www.chinanews.com.cn/tp/hd2011/2026/12-30/1215207.shtml",
  ),
  "https://www.chinanews.com.cn/m/tp/hd/2026/1230/183748.shtml",
);
assert.equal(
  mobileAlternateUrl("<html></html>", "https://www.chinanews.com.cn/sh/2026/12-30/10756962.shtml"),
  "https://www.chinanews.com.cn/m/sh/2026/12-30/10756962.shtml",
);
assert.equal(isPublisherHomepage("https://www.ithome.com/", "https://www.ithome.com/1/049/447.htm"), true);
assert.equal(isPublisherHomepage("https://m.ithome.com/", "https://www.ithome.com/1/049/447.htm"), true);
assert.equal(
  isPublisherHomepage("https://m.ithome.com/html/1049447.htm", "https://www.ithome.com/1/049/447.htm"),
  false,
);
assert.equal(pageLooksMissing("<title>中国新闻网-404页面</title>"), true);
assert.equal(pageLooksMissing("<title>找不到您访问的页面 - 开源中国</title><body>抱歉，您访问的页面不存在，可能暂无权限或已删除</body>"), true);
assert.equal(
  publisherPageReadable('<html><body><div id="app"><div class="app-boot">OS OSCHINA</div></div></body></html>'),
  false,
);
assert.match(
  pinViewport("<html><head><script src='/app.js'></script><title>News</title></head><body></body></html>"),
  /<head><meta name="viewport" content="width=device-width, initial-scale=1"><script/,
);

const prepared = prepareArticleHtml(
  `<html><head><title>Gallery</title><script src="//img.ithome.com/file/js/ua.min.js"></script></head><body><img src="/a.jpg"></body></html>`,
  "https://www.chinanews.com.cn/tp/hd2011/2026/12-30/1215207.shtml",
);
assert.match(prepared, /<head><meta name="viewport"/);
assert.match(prepared, /currents-article-fit/);
assert.doesNotMatch(prepared, /ua\.min\.js/);
assert.doesNotMatch(
  sanitizePublisherHtml("<html><head></head><body><p>中央社</p><script>function _0x543b(){document.children[0].remove()}</script></body></html>", "https://www.cna.com.tw/news/a.aspx"),
  /_0x543b/,
);
assert.match(sanitizePublisherHtml("<html><head></head><body></body></html>", "https://example.com/a"), /viewport/);
assert.equal(
  hkoForecastFeedUrl("https://www.weather.gov.hk/tc/wxinfo/currwx/flw.htm"),
  "https://rss.weather.gov.hk/rss/LocalWeatherForecast_uc.xml",
);
assert.match(
  hkoForecastHtml(
    "<rss><item><title>香港天文台天氣報告</title><description><![CDATA[本港大致多雲，有一兩陣微雨。天氣顯著轉涼，氣溫逐步下降。<br/><br/>展望：星期六天氣清涼，大致多雲。]]></description></item></rss>",
    "https://www.weather.gov.hk/tc/wxinfo/currwx/flw.htm",
  ),
  /天氣顯著轉涼/,
);
assert.deepEqual(readableParagraphs(["window.googletag = window.googletag || {cmd: []};", "泛視神經脊髓炎是高復發率的罕見神經疾病。"]), [
  "泛視神經脊髓炎是高復發率的罕見神經疾病。",
]);

console.log("article view helpers ok");
