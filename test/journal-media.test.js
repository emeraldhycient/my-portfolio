import assert from "node:assert/strict";
import test from "node:test";
import {toHTML} from "@portabletext/to-html";
import {imageAsset, mediaComponents, youtubeId} from "../src/journal-media.js";

const render = blocks => toHTML(blocks, {components: mediaComponents});

test("reads the file name and size from an image reference", () => {
  assert.deepEqual(imageAsset("image-abc123-2400x1350-png"), {file: "abc123-2400x1350.png", width: 2400, height: 1350});
  assert.equal(imageAsset("file-abc-pdf"), null);
  assert.equal(imageAsset(undefined), null);
});

test("renders an image with its size, alt text, caption and full-size link", () => {
  const html = render([{_type: "image", _key: "a", alt: "Login <form>", caption: "Logging in",
    asset: {_ref: "image-abc123-1600x900-jpg", _type: "reference"}}]);
  assert.match(html, /width="1600" height="900"/);
  assert.match(html, /alt="Login &lt;form&gt;"/);
  assert.match(html, /<figcaption>Logging in<\/figcaption>/);
  assert.match(html, /href="https:\/\/cdn\.sanity\.io\/images\/uin9wku4\/production\/abc123-1600x900\.jpg"/);
  assert.match(html, /1600w"/);
  assert.doesNotMatch(html, /2100w/);
});

test("skips an image without an uploaded asset", () => {
  assert.equal(render([{_type: "image", _key: "a", alt: "x"}]), "");
});

test("accepts the usual YouTube link shapes and nothing else", () => {
  for (const url of ["https://youtu.be/ExjPYzjV4hc", "https://www.youtube.com/watch?v=ExjPYzjV4hc&t=3",
    "https://m.youtube.com/watch?v=ExjPYzjV4hc", "https://www.youtube.com/embed/ExjPYzjV4hc", "https://youtube.com/shorts/ExjPYzjV4hc"])
    assert.equal(youtubeId(url), "ExjPYzjV4hc", url);
  for (const url of ["https://vimeo.com/123", "https://evil.com/watch?v=ExjPYzjV4hc", "https://youtu.be/short", "not a url", undefined])
    assert.equal(youtubeId(url), null, String(url));
});

test("embeds a YouTube video without tracking cookies, with a fallback link", () => {
  const html = render([{_type: "youtube", _key: "v", url: "https://youtu.be/ExjPYzjV4hc", caption: "Demo & walkthrough"}]);
  assert.match(html, /src="https:\/\/www\.youtube-nocookie\.com\/embed\/ExjPYzjV4hc"/);
  assert.match(html, /title="Demo &amp; walkthrough"/);
  assert.match(html, /href="https:\/\/www\.youtube\.com\/watch\?v=ExjPYzjV4hc"/);
  assert.equal(render([{_type: "youtube", _key: "v", url: "https://evil.com/x"}]), "");
});

test("renders a table with a header row and right-aligned number columns", () => {
  const html = render([{_type: "table", _key: "t", rows: [
    {_key: "1", cells: ["Run", "Test AUC"]},
    {_key: "2", cells: ["1 baseline", "0.862"]},
    {_key: "3", cells: ["2 <b>aug</b>", "0.814"]},
  ]}]);
  assert.match(html, /<th scope="col">Run<\/th><th scope="col" class="num">Test AUC<\/th>/);
  assert.match(html, /<td>1 baseline<\/td><td class="num">0\.862<\/td>/);
  assert.match(html, /2 &lt;b&gt;aug&lt;\/b&gt;/);
  assert.equal(render([{_type: "table", _key: "t", rows: [{_key: "1", cells: ["only a header"]}]}]), "");
});

test("still renders ordinary text blocks", () => {
  const html = render([{_type: "block", _key: "p", style: "normal", markDefs: [],
    children: [{_type: "span", _key: "s", text: "Hello", marks: []}]}]);
  assert.equal(html, "<p>Hello</p>");
});
