import init, { check_web } from "./groundlens.js?chain=1";

self.onmessage = async ({ data: { rows, policy } }) => {
  try {
    await init({ module_or_path: new URL("./groundlens_bg.wasm?chain=1", import.meta.url) });
    let previous;
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const fields = policy === "fields" || (policy === "auto" && row.structured);
      // A failure stops the batch. Never silently omit a row or mark an error PASS.
      try {
        const raw = check_web(row.answer, row.source, fields, previous);
        const record = JSON.parse(raw);
        if ((record.previous_record_hash ?? undefined) !== previous || !record.signature) throw Error();
        previous = record.record_hash;
        self.postMessage({ raw, fields });
      } catch {
        self.postMessage({ error: "Could not verify row " + (i + 1) + ". Check its source and answer." });
        return;
      }
    }
    self.postMessage({ done: true });
  } catch {
    self.postMessage({ error: "Could not load the verification engine. Check WebAssembly support and try again." });
  }
};
