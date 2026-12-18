# GroundLens Assessment

[Open Assessment](https://groundlens.dev/assessment/) or [run the 60-row synthetic sample](https://groundlens.dev/assessment/?sample=1). GroundLens 7.0.1 runs inside the browser using WebAssembly.

## Inputs

Use a [CSV template](https://groundlens.dev/assessment-template.csv), an array of JSON objects or JSONL. Map a unique ID (optional), one source per row (text or a JSON object) and an answer. Limits are 2,000 rows, 5 MB per file, 8,000 characters per source and 4,000 per answer. Multiple passages, custom policies and provenance require the SDK.

## Policies and evidence

Numbers checks figures. JSON fields requires a structured source. Auto selects the policy by source type. Compare the same rows under another policy. A change in decision does not establish accuracy. A PASS with support means at least one claim matched. An answer can still include unverified claims.

Review a random sample with decisions hidden. Counts describe only that sample. Uncertain reviews export as empty labels. The summary contains no estimated error rate.

## Privacy and integrity

Data stays in memory unless you choose Save locally or export. IndexedDB storage persists for this origin and browser profile until deleted or cleared and is not encrypted by GroundLens. Saved assessments include the original source and answer. Use a trusted device. Reports can include sensitive content.

The JSONL export contains linked records signed using temporary keys. Run `groundlens record verify records.jsonl` to check integrity offline. Preserve the final hash independently to check completeness. A signature does not establish author identity. Summary, CSV and print exports are unsigned.
