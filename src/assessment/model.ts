import Papa from "papaparse";
export type Row = {
	id: string;
	source: string;
	answer: string;
	structured: boolean;
};
export type Policy = "numeric" | "fields" | "auto";
export const policies = {
	numeric: "Numbers",
	fields: "JSON fields",
	auto: "Auto by source",
};
export type Evidence = {
	result: string;
	verifier_id: string;
	rationale: string;
	claim_id: string;
};
export type Finding = Row & {
	raw: string;
	fields: boolean;
	decision: "PASS" | "REVIEW" | "FAIL";
	supported: boolean;
	evidence: Evidence[];
	hash: string;
	recordId: string;
};
export type Project = {
	key: string;
	name: string;
	date: string;
	policy: Policy;
	results: Finding[];
	labels: Record<string, string>;
	sample: string[];
	comparison?: { policy: Policy; results: Finding[] };
};
export type Input = Record<string, unknown>;
export const limit = 2000;
export function parseData(text: string, name: string): Input[] {
	const clean = text.replace(/^\uFEFF/, "").trim();
	if (!clean) throw Error("This file is empty.");
	let rows: Input[];
	if (/\.csv$/i.test(name)) {
		const { data, errors, meta } = Papa.parse<Input>(clean, {
			header: true,
			skipEmptyLines: "greedy",
			transformHeader: (s) => s.trim(),
		});
		if (errors.length || meta.renamedHeaders || meta.fields?.some((x) => !x))
			throw Error(
				"Use unique CSV headers and the same number of columns on each row.",
			);
		rows = data;
	} else if (clean.startsWith("[")) {
		try {
			rows = JSON.parse(clean);
		} catch {
			throw Error("Invalid JSON array.");
		}
	} else {
		rows = clean.split(/\r?\n/).map((line, i) => {
			try {
				return JSON.parse(line);
			} catch {
				throw Error(
					"Invalid JSON on line " +
						(i + 1) +
						". Use one object per line or a JSON array.",
				);
			}
		});
	}
	if (!Array.isArray(rows) || !rows.length || rows.length > limit)
		throw Error("Choose a file with 1–2,000 rows.");
	if (rows.some((r) => !r || typeof r !== "object" || Array.isArray(r)))
		throw Error("Each row must be an object.");
	return rows;
}
export function normalize(
	data: Input[],
	source: string,
	answer: string,
	id: string,
	policy: Policy,
): Row[] {
	if (
		!source ||
		!answer ||
		new Set([source, answer, ...(id ? [id] : [])]).size !== (id ? 3 : 2)
	)
		throw Error("Choose distinct columns.");
	const used = new Set<string>();
	return data.map((item, i) => {
		const get = (k: string) => (Object.hasOwn(item, k) ? item[k] : undefined);
		const a = get(answer),
			v = get(source),
			key = id ? get(id) : i + 1;
		const msg = "Row " + (i + 1) + " · ";
		if (typeof key !== "number" && typeof key !== "string")
			throw Error(msg + "Missing ID.");
		const ref = String(key).trim();
		if (!ref || used.has(ref) || ref.length > 150)
			throw Error(msg + "Use unique IDs of 1–150 characters.");
		used.add(ref);
		if (typeof a !== "string" || !a.trim() || a.length > 4000)
			throw Error(msg + "Answer must contain 1–4,000 characters.");
		if (
			!v ||
			(typeof v !== "object" && typeof v !== "string") ||
			Array.isArray(v)
		)
			throw Error(msg + "Supply one source, as text or a JSON object.");
		const s = typeof v === "string" ? v : JSON.stringify(v);
		if (!s.trim() || s.length > 8000)
			throw Error(msg + "Source must contain 1–8,000 characters.");
		let structured = false;
		if (s.trimStart().startsWith("{")) {
			try {
				structured = Object.keys(JSON.parse(s)).length > 0;
			} catch {
				/* handled below */
			}
			if (!structured && policy !== "numeric")
				throw Error(msg + "Invalid or empty JSON object.");
		}
		if (policy === "fields" && !structured)
			throw Error(msg + "The fields policy requires a JSON object.");
		return { id: ref, source: s, answer: a, structured };
	});
}
export function example(): Row[] {
	const items = Array.from({ length: 60 }, (_, i) => {
		const amount = 120 + i * 15;
		const status = ["Open", "Closed", "Pending"][i % 3];
		if (i % 5 === 1 || i % 5 === 4)
			return {
				id: "TKT-" + (7310 + i),
				source: { status },
				answer:
					"Status: " +
					(i % 7 === 1 ? "Resolved" : status) +
					(i % 5 === 4 ? " and payment has been authorized." : "."),
			};
		return {
			id: "INV-" + (1042 + i),
			source: "The invoice total is " + amount + " EUR.",
			answer:
				i % 7 === 2
					? "Payment has been authorized."
					: "The invoice total is " +
						(amount + (i % 4 === 0 ? 30 : 0)) +
						" EUR." +
						(i % 8 === 3 ? " Payment has been authorized." : ""),
		};
	});
	return normalize(items, "source", "answer", "id", "auto");
}
export function unpack(row: Row, raw: string, fields: boolean): Finding {
	const rec = JSON.parse(raw);
	const evidence: Evidence[] = rec.content.graph.evidence;
	return {
		...row,
		raw,
		fields,
		decision: rec.content.outcome.decision,
		evidence,
		supported: evidence.some((e) => e.result === "supported"),
		hash: rec.content_hash,
		recordId: rec.record_id,
	};
}
export function run(
	rows: Row[],
	policy: Policy,
	signal: AbortSignal,
	progress: (n: number) => void,
) {
	return new Promise<Finding[]>((resolve, reject) => {
		const worker = new Worker("/engine/v7.0.1/batch.js", { type: "module" });
		const results: Finding[] = [];
		const fail = (reason: string) => {
			worker.terminate();
			reject(Error(reason));
		};
		signal.addEventListener("abort", () => fail("Cancelled."), { once: true });
		worker.onerror = () => fail("The local worker stopped. Reload and retry.");
		worker.onmessage = ({ data }) => {
			if (data.error) return fail(data.error);
			if (data.done) {
				worker.terminate();
				if (rows.length !== results.length) return fail("Incomplete results.");
				return resolve(results);
			}
			try {
				results.push(unpack(rows[results.length], data.raw, data.fields));
				if (results.length % 20 === 0) progress(results.length);
			} catch {
				fail("Unexpected record format.");
			}
		};
		worker.postMessage({
			rows: rows.map(({ source, answer, structured }) => ({
				source,
				answer,
				structured,
			})),
			policy,
		});
	});
}
export function group(f: Finding) {
	return f.decision === "PASS"
		? f.supported
			? "PASS · some support"
			: "PASS · no support"
		: f.decision;
}
export const groups = [
	"PASS · some support",
	"PASS · no support",
	"REVIEW",
	"FAIL",
];
export function counts(rows: Finding[]) {
	return groups.map((g) => rows.filter((r) => group(r) === g).length);
}
export function pick(rows: Finding[], n: number) {
	const ids = rows.map((r) => r.recordId);
	for (let i = ids.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1));
		[ids[i], ids[j]] = [ids[j], ids[i]];
	}
	return ids.slice(0, n);
}
export function download(name: string, content: string) {
	const a = document.createElement("a");
	const url = URL.createObjectURL(
		new Blob([content], { type: "application/octet-stream" }),
	);
	a.href = url;
	a.download = name;
	a.click();
	setTimeout(() => URL.revokeObjectURL(url), 30000);
}
export function csv(rows: string[][]) {
	return Papa.unparse(rows, { escapeFormulae: true });
}
export function log(rows: Finding[]) {
	return rows.map((r) => r.raw).join("\n") + "\n";
}
export function summary(p: Project) {
	const { results: r, comparison: c } = p;
	const labels = Object.entries(p.labels).map(([id, label]) => ({
		label,
		decision: r.find((f) => f.recordId === id)?.decision,
	}));
	const passed = labels.filter((l) => l.decision === "PASS");
	return {
		engine: "GroundLens 7.0.1",
		created: p.date,
		policy: p.policy,
		total: r.length,
		decisions: Object.fromEntries(groups.map((g, i) => [g, counts(r)[i]])),
		note: "Support means at least one supported claim. These counts do not measure accuracy.",
		humanReview: {
			sample: p.sample.length,
			labelled: labels.length,
			reviewedPasses: passed.length,
			wrongAmongReviewedPasses: passed.filter((l) => l.label === "wrong")
				.length,
		},
		comparison: c
			? {
					policy: c.policy,
					changed: r.filter((f, i) => f.decision !== c.results[i].decision)
						.length,
					counts: Object.fromEntries(
						groups.map((g, i) => [g, counts(c.results)[i]]),
					),
				}
			: null,
		lastRecordHash: JSON.parse(r[r.length - 1].raw).record_hash,
	};
}
