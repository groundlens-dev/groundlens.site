import scenarios from "./scenarios.json";

const el = (id) => document.getElementById(id);
const embedded = document.getElementById("playground");
const requested = embedded ? "finance" : new URLSearchParams(location.search).get("case");
const id = Object.hasOwn(scenarios, requested) ? requested : "finance";
const link = document.querySelector(`[data-case="${id}"]`);
link.setAttribute("aria-current", "page");
let worker, timer, url;

function clear(message) {
  clearTimeout(timer);
  worker?.terminate();
  if (url) URL.revokeObjectURL(url);
  el("result").hidden = el("exports").hidden = true;
  el("download").removeAttribute("href");
  for (const name of ["record", "checks", "python", "feedback"]) el(name).replaceChildren();
  el("notice").textContent = message;
  el("verify").disabled = false;
}

function render(raw, { answer, source, fields }) {
  const record = JSON.parse(raw);
  const { graph, outcome } = record.content;
  const verdict = outcome.decision;
  const supported = graph.evidence.some(e => e.result === "supported");
  const messages = {
    FAIL: "The answer failed the policy. Check the conflicting evidence below.",
    REVIEW: "A claim needs review before you rely on this answer.",
    PASS: supported ? "Checked claims passed. Other statements may be unverified."
                    : "No supporting evidence. This policy found no reason to reject the answer.",
  };
  el("verdict").dataset.value = el("verdict").textContent = verdict;
  el("summary").textContent = messages[verdict];
  for (const e of graph.evidence) {
    const row = document.createElement("li");
    const label = document.createElement("code");
    label.textContent = e.verifier_id + " · " + e.result;
    row.append(label, e.rationale);
    el("checks").append(row);
  }
  url = URL.createObjectURL(new Blob([raw, "\n"], { type: "application/x-ndjson" }));
  el("download").href = url;
  el("record").textContent = JSON.stringify(record, null, 2);
  el("python").textContent = `# pip install "groundlens[mcp]==7.0.1"
from groundlens.mcp.tools import verify_answer

result = verify_answer(
    answer=${JSON.stringify(answer)},
    sources=[${JSON.stringify(source)}],${fields ? '\n    policy="groundlens_fields_v1",' : ""}
)
print(result["decision"], result["content_hash"])`;
  el("result").hidden = el("exports").hidden = false;
  el("notice").textContent = "";
  el("verify").disabled = false;
}

function verify() {
  clear("Running GroundLens locally…");
  const source = el("source").value;
  const answer = el("answer").value;
  const fields = el("policy").value === "fields";
  if (!source.trim() || !answer.trim()) return clear("Enter a source and an answer.");
  if (fields) {
    let value;
    try { value = JSON.parse(source); } catch { value = null; }
    if (!value || typeof value !== "object" || Array.isArray(value))
      return clear('Enter a JSON object such as {"status":"Open"} or choose Numbers for plain text.');
  }
  el("verify").disabled = true;
  const fail = () => clear("Verification unavailable. Check WebAssembly support and try again.");
  try {
    worker = new Worker("/engine/v7.0.1/worker.js", { type: "module" });
    timer = setTimeout(fail, 30000);
    worker.onerror = fail;
    worker.onmessage = ({ data }) => {
      clearTimeout(timer);
      worker.terminate();
      try { render(data, { answer, source, fields }); } catch { fail(); }
    };
    worker.postMessage({ answer, source, fields });
  } catch { fail(); }
}

function reset() {
  const [, source, answer, fields] = scenarios[id];
  el("source").value = source;
  el("answer").value = answer;
  el("policy").value = fields ? "fields" : "numeric";
  verify();
}

async function copy(text) {
  try {
    await navigator.clipboard.writeText(text);
    el("feedback").textContent = "Copied.";
  } catch {
    el("feedback").textContent = "Clipboard unavailable. Select the code or copy the example link manually.";
  }
}
el("copy").onclick = () => copy(el("python").textContent);
el("share").onclick = () => copy(link.href);
el("reset").onclick = reset;
el("check").oninput = () => clear("Inputs changed. Verify again to update the result.");
el("check").onsubmit = (event) => { event.preventDefault(); verify(); };
if (embedded && "IntersectionObserver" in window) {
  // Avoid downloading the engine unless the visitor reaches the example.
  const observer = new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting) {
      observer.disconnect();
      if (!worker && el("verify").disabled) verify();
    }
  });
  observer.observe(embedded);
} else {
  reset();
}
