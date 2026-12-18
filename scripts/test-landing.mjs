// Run after pnpm build. Check the static HTML available without JavaScript.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (file) => readFileSync("dist/" + file, "utf8");
const sitemap = read("sitemap-0.xml");
const home = read("index.html");
const title = "Deterministic Verification Engine for AI Agents";
assert.ok(home.includes("<title>GroundLens — " + title + "</title>"));
assert.equal(home.match(/<h1>(.*?)<\/h1>/s)[1].replace(/<[^>]+>/g, ""), title);
assert.ok(read("index.md").includes(title));
assert.ok(read("llms.txt").includes("groundlens_fields_v1"));
assert.ok(read("robots.txt").includes("https://groundlens.dev/sitemap-index.xml"));
let last = -1;
for (const id of ["playground", "ticket", "how", "integrations", "data", "catches", "governance", "quickstart", "contact"]) {
  const pos = home.indexOf('id="' + id + '"');
  assert.ok(pos > last, id);
  last = pos;
}
for (const path of ["", "playground/", "compare/"]) {
  const html = read(path + "index.html");
  const url = "https://groundlens.dev/" + path;
  assert.ok(sitemap.includes("<loc>" + url + "</loc>"));
  assert.ok(html.includes('rel="canonical" href="' + url + '"'));
  assert.equal(html.match(/<h1[ >]/g).length, 1);
  const blocks = [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)];
  assert.ok(blocks.length);
  for (const [, json] of blocks) assert.ok(JSON.parse(json)["@type"]);
  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]);
  assert.equal(new Set(ids).size, ids.length);
  for (const [, hash] of html.matchAll(/href="#([^"]+)"/g)) assert.ok(ids.includes(hash), hash);
  if (path !== "compare/") {
    assert.equal(html.match(/<a data-case=/g).length, 4);
    assert.ok(html.includes("The invoice total is 120 EUR.</textarea>"));
  }
}
