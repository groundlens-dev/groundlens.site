<p align="center">
  <img src="./public/assessment-mark.svg" width="56" height="56" alt="">
</p>

<h1 align="center">GroundLens Playground &amp; Assessment</h1>

<p align="center">
  Check AI agent answers against their sources, inspect the evidence and export signed records.<br>
  Runs in your browser. No account, API key or installation required.
</p>

<p align="center">
  <a href="https://groundlens.dev/playground/?case=agent"><strong>Verify one answer →</strong></a>
  &nbsp;&nbsp;·&nbsp;&nbsp;
  <a href="https://groundlens.dev/assessment/?sample=1"><strong>Explore 60 sample answers →</strong></a>
  &nbsp;&nbsp;·&nbsp;&nbsp;
  <a href="https://groundlens.dev/assessment/?new=1"><strong>Use your own data →</strong></a>
</p>

## One ticket, three decisions

An agent tells a customer that their ticket is open and payment has been authorized. The only source is `{"status":"Open"}`. What can you verify?

[Open the example in Playground](https://groundlens.dev/playground/?case=agent). Keep the **Fields · JSON object** policy selected, edit the answer and click **Verify answer**.

| Agent answer | Decision | Evidence |
| --- | --- | --- |
| Status: Open. | **PASS** | The value matches the ticket. |
| Status: Closed. | **FAIL** | The value conflicts with the source at `/status`. |
| Status: Open and payment has been authorized. | **REVIEW** | The status matches. The ticket says nothing about payment. |

**A PASS is a policy decision.** A numeric policy can pass an answer without finding any supporting evidence. Even when one claim has support, another can remain unchecked. Inspect the individual findings before relying on the answer.

## Assess a dataset

1. [Download the four-row CSV template](https://groundlens.dev/assessment-template.csv) and open [New assessment](https://groundlens.dev/assessment/?new=1).
2. Map the source, answer and optional unique ID. Leave **Auto by source** selected to check numbers in plain text and fields in JSON objects.
3. Run the assessment. The template produces one result in each group — PASS with some support, PASS with no support, REVIEW and FAIL.
4. Open **Findings** to inspect a row. Use **Policy comparison** to see which decisions change, or **Human review** to label a random sample with the verdicts hidden.

Decision counts describe what the policy did. Estimating accuracy requires independent labels.

Assessment accepts CSV, JSON arrays and JSONL files up to 5 MB and 2,000 rows, with one source per answer. See [input limits and export formats](./public/assessment.md). For multiple passages, source provenance or custom policies, use the [GroundLens SDK](https://github.com/groundlens-dev/groundlens).

## Data and evidence

Verification runs locally in a Web Worker using the GroundLens Rust engine compiled to WebAssembly. **Save locally** stores the complete project in this browser’s IndexedDB. GroundLens does not encrypt that copy. Use a trusted device and handle exports as sensitive data.

Only the JSONL records are signed. To check a downloaded chain with the [GroundLens CLI](https://github.com/groundlens-dev/groundlens), run

```sh
groundlens record verify records.jsonl
```

Keep the final hash separately to check completeness. Temporary signing keys establish record integrity without proving the author’s identity.

## Develop locally

This repository powers [groundlens.dev](https://groundlens.dev/). Astro generates the static site. React, TypeScript and MUI power the interactive tools. The compiled engine ships with the site.

Use Node.js 22.16+ and pnpm 10.27.0.

```sh
git clone https://github.com/groundlens-dev/groundlens.site.git
cd groundlens.site
pnpm install --frozen-lockfile
pnpm dev
```

### Build and test

```sh
pnpm build
node scripts/test-landing.mjs
node scripts/test-browser.mjs
node --experimental-strip-types scripts/test-assessment.mjs
```

The tests cover static metadata, reference hashes from Python, imports, policy comparison and a chain of 2,000 records.

- [Interface guidelines](./src/design-system/README.md)
- [Assessment and Playground source](./src/assessment/)
- [WebAssembly build script](./scripts/build-browser.sh) and [browser adapter patch](./scripts/browser.patch)
- [Engine and SDK](https://github.com/groundlens-dev/groundlens) · [Documentation](https://groundlens.readthedocs.io/)

For an independent assessment of your agent’s answers, contact [Javier Marín](mailto:javier@groundlens.dev). Please leave customer data out of your first email.
