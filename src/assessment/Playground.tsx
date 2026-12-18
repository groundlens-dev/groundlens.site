import {
	Alert,
	Button,
	MenuItem,
	TextField,
	ThemeProvider,
} from "@mui/material";
import { ArrowRight, Copy, Download, RotateCcw } from "lucide-react";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { theme } from "../design-system/theme";
import cases from "../scenarios.json";
import { Evidence } from "./Common";
import { download, type Finding, log, normalize, run } from "./model";

type Id = keyof typeof cases;
export default function Playground() {
	const [id, select] = useState<Id>("finance");
	const [source, setSource] = useState(String(cases.finance[1]));
	const [answer, setAnswer] = useState(String(cases.finance[2]));
	const [fields, setFields] = useState(false);
	const [result, setResult] = useState<Finding>();
	const [busy, setBusy] = useState(false);
	const [note, setNote] = useState("");
	const active = useRef<AbortController | null>(null);
	function edit() {
		active.current?.abort();
		setBusy(false);
		setResult(undefined);
		setNote("");
	}
	async function check(s: string, a: string, f: boolean) {
		edit();
		const ctrl = new AbortController();
		active.current = ctrl;
		setBusy(true);
		try {
			const policy = f ? "fields" : "numeric";
			const rows = normalize([{ s, a }], "s", "a", "", policy);
			const [item] = await run(rows, policy, ctrl.signal, () => {});
			if (!ctrl.signal.aborted) setResult(item);
		} catch (e) {
			if (!ctrl.signal.aborted) setNote((e as Error).message);
		} finally {
			if (!ctrl.signal.aborted) setBusy(false);
		}
	}
	function load(k: Id) {
		const [, s, a, f] = cases[k] as [string, string, string, boolean];
		select(k);
		setSource(s);
		setAnswer(a);
		setFields(f);
		void check(s, a, f);
	}
	const initialize = useEffectEvent(() => {
		const key = new URLSearchParams(location.search).get("case") as Id;
		load(Object.hasOwn(cases, key) ? key : "finance");
	});
	useEffect(() => {
		initialize();
		return () => active.current?.abort();
	}, []);
	const python =
		'# pip install "groundlens[mcp]==7.0.1"\nfrom groundlens.mcp.tools import verify_answer\n\nresult = verify_answer(\n    answer=' +
		JSON.stringify(answer) +
		",\n    sources=[" +
		JSON.stringify(source) +
		"]," +
		(fields ? '\n    policy="groundlens_fields_v1",' : "") +
		'\n)\nprint(result["decision"], result["content_hash"])';
	async function copy(value: string) {
		try {
			await navigator.clipboard.writeText(value);
			setNote("Copied.");
		} catch {
			setNote("Clipboard unavailable. Select the text manually.");
		}
	}
	return (
		<ThemeProvider theme={theme}>
			<nav className="row scenarios" aria-label="Examples">
				{(Object.keys(cases) as Id[]).map((k) => (
					<Button
						component="a"
						key={k}
						href={"/playground/?case=" + k}
						data-case={k}
						aria-current={k === id ? "page" : undefined}
						variant={k === id ? "contained" : "outlined"}
						onClick={(e) => {
							if (e.metaKey || e.ctrlKey || e.shiftKey) return;
							e.preventDefault();
							history.replaceState(null, "", "?case=" + k);
							load(k);
						}}
					>
						{cases[k][0]}
					</Button>
				))}
			</nav>
			<div className="panel">
				<div className="pair">
					<TextField
						label="Source"
						multiline
						minRows={4}
						value={source}
						onChange={(e) => {
							edit();
							setSource(e.target.value);
						}}
					/>
					<TextField
						label="AI answer"
						multiline
						minRows={4}
						value={answer}
						onChange={(e) => {
							edit();
							setAnswer(e.target.value);
						}}
					/>
				</div>
				<div className="row">
					<TextField
						select
						label="Policy"
						value={fields ? "fields" : "numeric"}
						onChange={(e) => {
							edit();
							setFields(e.target.value === "fields");
						}}
					>
						<MenuItem value="numeric">Numbers · text</MenuItem>
						<MenuItem value="fields">Fields · JSON object</MenuItem>
					</TextField>
					<Button startIcon={<RotateCcw size={16} />} onClick={() => load(id)}>
						Reset
					</Button>
					<Button
						sx={{ ml: "auto" }}
						variant="contained"
						disabled={busy}
						endIcon={<ArrowRight size={17} />}
						onClick={() => check(source, answer, fields)}
					>
						{busy ? "Checking…" : "Verify answer"}
					</Button>
				</div>
			</div>
			<div aria-live="polite">
				{note && (
					<Alert severity={note === "Copied." ? "success" : "info"}>
						{note}
					</Alert>
				)}
				{result && (
					<div className="panel">
						<Evidence f={result} />
						<div className="row">
							<Button
								variant="outlined"
								startIcon={<Download size={16} />}
								onClick={() => download("groundlens.jsonl", log([result]))}
							>
								Signed record
							</Button>
							<Button
								onClick={() =>
									copy(location.origin + "/playground/?case=" + id)
								}
							>
								Copy original example link
							</Button>
						</div>
						<details>
							<summary>Reproduce in Python</summary>
							<pre>{python}</pre>
							<Button
								startIcon={<Copy size={16} />}
								onClick={() => copy(python)}
							>
								Copy Python
							</Button>
						</details>
						<small>
							Records can contain source excerpts. A temporary key signs the
							record. Check integrity with{" "}
							<code>groundlens record verify groundlens.jsonl</code>.
						</small>
					</div>
				)}
			</div>
			<Button href="/assessment/" endIcon={<ArrowRight size={17} />}>
				Check a dataset in Assessment
			</Button>
		</ThemeProvider>
	);
}
