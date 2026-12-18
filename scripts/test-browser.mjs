// Reference content hashes from groundlens.mcp.tools.verify_answer, Python 7.0.1.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import init, { check_web } from "../public/engine/v7.0.1/groundlens.js";

await init({ module_or_path: readFileSync("public/engine/v7.0.1/groundlens_bg.wasm") });
const samples = JSON.parse(readFileSync("src/scenarios.json"));
const expected = {
  finance: ["FAIL", "65067c242a96a9507316780a977cca4d13b8625229b4b4f47b9c6af4567d9e49"],
  support: ["FAIL", "15733e7a9dadd1e728f2f8dbb42637f4f93f15da0e094f98122ae0403f3f553a"],
  commercial: ["FAIL", "6566a45a6534099bd5caaae8c2110b485c3b2a13b4399f36df9e0f270031bf73"],
  agent: ["REVIEW", "dcf5ed575bcfa5e1df8738b91694e3cad5371b286272fcb344e4db1324233ea2"],
  corrected: ["PASS", "27ad2da6c24166dff00fc720e04af68e9837c765742e02fa194a8c9d48df1806"],
};
samples.corrected = ["", samples.finance[1], samples.finance[1], false];
for (const [id, [, source, answer, fields]] of Object.entries(samples)) {
  const raw = check_web(answer, source, fields);
  const rec = JSON.parse(raw);
  assert.equal(rec.content.outcome.decision, expected[id][0]);
  assert.equal(rec.content_hash, "sha256:" + expected[id][1]);
  assert.ok(rec.signature && rec.signer_public_key && rec.content.graph.evidence.length);
  if (process.argv[2] === id) console.log(raw);
}
const empty = JSON.parse(check_web("Approved.", "Pending.", false));
assert.equal(empty.content.graph.evidence.length, 0);
