import {
	Alert,
	Button,
	Dialog,
	DialogContent,
	DialogTitle,
	LinearProgress,
	MenuItem,
	Snackbar,
	TextField,
	ThemeProvider,
} from "@mui/material";
import {
	ArrowRight,
	ClipboardCheck,
	Download,
	Files,
	FileText,
	FolderOpen,
	GitCompareArrows,
	LayoutDashboard,
	ListFilter,
	LockKeyhole,
	Plus,
	Save,
	Settings,
	Trash2,
} from "lucide-react";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { theme } from "../design-system/theme";
import { Import } from "./Import";
import {
	counts,
	csv,
	download,
	example,
	groups,
	log,
	type Policy,
	type Project,
	pick,
	policies,
	type Row,
	run,
	summary,
} from "./model";
import { Results } from "./Results";
import * as db from "./store";

const pages = [
	"Overview",
	"Assessments",
	"Findings",
	"Evidence",
	"Policy comparison",
	"Human review",
	"Reports",
	"Settings",
];
const icons = [
	LayoutDashboard,
	FolderOpen,
	ListFilter,
	Files,
	GitCompareArrows,
	ClipboardCheck,
	FileText,
	Settings,
];
const barColors = ["#087a55", "#8292ad", "#e6a439", "#d75151"];
function Overview({ p, show }: { p: Project; show: (filter: string) => void }) {
	const values = counts(p.results);
	return (
		<>
			<div className="panel">
				<h2>Decision breakdown</h2>
				<div className="segments">
					{values.map(
						(n, i) =>
							n > 0 && (
								<div
									key={groups[i]}
									style={{
										width: (100 * n) / p.results.length + "%",
										background: barColors[i],
									}}
								/>
							),
					)}
				</div>
				<div className="metrics">
					{groups.map((g, i) => (
						<button type="button" onClick={() => show(g)} key={g}>
							<small>
								<i style={{ background: barColors[i] }} />
								{g}
							</small>
							<strong>{values[i]}</strong>{" "}
							{((100 * values[i]) / p.results.length).toFixed(1)}%
						</button>
					))}
				</div>
				<small>
					Some support means at least one claim matched. A PASS can still
					contain an unsupported statement. Decision counts do not measure
					accuracy.
				</small>
			</div>
			<h2>Where to look first</h2>
			{[3, 2, 1].map((i) => (
				<button
					type="button"
					className="finding"
					key={groups[i]}
					disabled={!values[i]}
					onClick={() => show(groups[i])}
				>
					<span>
						{i === 3
							? "Inspect rejected answers"
							: i === 2
								? "Resolve claims that need review"
								: "Check passes with no supporting evidence"}
					</span>
					<b>{values[i]}</b>
					<ArrowRight size={17} />
				</button>
			))}
		</>
	);
}
function Review({ p, change }: { p: Project; change: (p: Project) => void }) {
	const [size, setSize] = useState(Math.min(50, p.results.length));
	const pending = p.sample.find((id) => !p.labels[id]);
	const r = p.results.find((f) => f.recordId === pending);
	const review = summary(p).humanReview;
	if (!p.sample.length)
		return (
			<div className="panel">
				<h2>Review a random sample</h2>
				<p>
					Ask a reviewer who has not seen the results to assess each answer
					against its source. Decisions stay hidden during labelling. Use a
					fresh assessment for a new sample.
				</p>
				<div className="row">
					<TextField
						label="Sample size"
						type="number"
						value={size}
						onChange={(e) => setSize(Number(e.target.value))}
					/>
					<Button
						variant="contained"
						disabled={
							!Number.isInteger(size) || size < 1 || size > p.results.length
						}
						onClick={() => change({ ...p, sample: pick(p.results, size) })}
					>
						Start review
					</Button>
				</div>
			</div>
		);
	return (
		<div className="panel">
			<b>
				{review.labelled} of {p.sample.length} reviewed
			</b>
			<LinearProgress
				variant="determinate"
				value={(100 * review.labelled) / p.sample.length}
			/>
			{r ? (
				<>
					<h3>Source</h3>
					<pre>{r.source}</pre>
					<h3>Agent answer</h3>
					<p>{r.answer}</p>
					<div className="row">
						{["Correct", "Wrong", "Unsure"].map((v) => (
							<Button
								variant="outlined"
								key={v}
								onClick={() =>
									change({
										...p,
										labels: { ...p.labels, [r.recordId]: v.toLowerCase() },
									})
								}
							>
								{v}
							</Button>
						))}
					</div>
				</>
			) : (
				<>
					<h2>Review complete</h2>
					<p>
						{review.wrongAmongReviewedPasses} of {review.reviewedPasses}{" "}
						reviewed passes were marked wrong.{" "}
						{Object.values(p.labels).filter((x) => x === "unsure").length}{" "}
						answers remain uncertain across all decisions.
					</p>
					<small>
						These counts describe the sample only. Export labels under Reports.
					</small>
				</>
			)}
		</div>
	);
}
function Reports({ p }: { p: Project }) {
	const report = summary(p);
	return (
		<>
			<div className="panel">
				<div className="row">
					<h2>Executive summary</h2>
					<Button variant="outlined" onClick={() => window.print()}>
						Print / Save PDF
					</Button>
					<Button
						onClick={() =>
							download("summary.json", JSON.stringify(report, null, 2))
						}
					>
						Summary JSON
					</Button>
				</div>
				<p>
					{new Date(p.date).toLocaleString("en")} · {report.engine}
				</p>
				{Object.entries(report.decisions).map(([k, v]) => (
					<div key={k} className="finding">
						{k}
						<b>{v}</b>
					</div>
				))}
				<p>
					{report.note} Inspect unsupported passes and conflicts before
					deployment.
				</p>
				<p>
					Human review · {report.humanReview.labelled} labelled.{" "}
					{report.humanReview.wrongAmongReviewedPasses} marked wrong among{" "}
					{report.humanReview.reviewedPasses} reviewed passes.
				</p>
				{report.comparison && (
					<p>
						{report.comparison.changed} decisions changed under{" "}
						{policies[report.comparison.policy]}.
					</p>
				)}
				<small>Final record hash · {report.lastRecordHash}</small>
			</div>
			<div className="row">
				<Button
					startIcon={<Download size={16} />}
					onClick={() =>
						download(
							"findings.csv",
							csv([
								[
									"id",
									"record_id",
									"decision",
									"some_support",
									"policy",
									"answer",
									"source",
									"reasons",
								],
								...p.results.map((r) => [
									r.id,
									r.recordId,
									r.decision,
									String(r.supported),
									r.fields ? "fields" : "numeric",
									r.answer,
									r.source,
									r.evidence.map((e) => e.rationale).join(" | "),
								]),
							]),
						)
					}
				>
					Findings CSV
				</Button>
				<Button onClick={() => download("records.jsonl", log(p.results))}>
					Signed JSONL
				</Button>
				<Button
					disabled={!Object.keys(p.labels).length}
					onClick={() =>
						download(
							"labels.csv",
							csv([
								["record_id", "label"],
								...Object.entries(p.labels).map(([k, v]) => [
									k,
									v === "unsure" ? "" : v,
								]),
							]),
						)
					}
				>
					Review labels CSV
				</Button>
				{p.comparison && (
					<Button
						onClick={() =>
							download("comparison.jsonl", log(p.comparison!.results))
						}
					>
						Comparison JSONL
					</Button>
				)}
			</div>
			<p>
				CSV files can include full inputs. Only the JSONL records are signed. An
				uncertain review exports as a blank label.
			</p>
			<Button href="mailto:javier@groundlens.dev?subject=Independent%20GroundLens%20assessment">
				Request an independent assessment ↗
			</Button>
		</>
	);
}
export default function App() {
	const [p, set] = useState<Project>();
	const [saved, library] = useState<Awaited<ReturnType<typeof db.list>>>([]);
	const [page, go] = useState(0),
		[filter, setFilter] = useState("");
	const [upload, open] = useState(false),
		[busy, progress] = useState<number | null>(null);
	const [error, warn] = useState(""),
		[note, notify] = useState("");
	const [dirty, mark] = useState(false);
	const [target, compare] = useState<Policy>("numeric");
	const controller = useRef<AbortController | null>(null);
	async function refresh() {
		try {
			library(await db.list());
		} catch {
			warn("Local storage is unavailable. Export your work before leaving.");
		}
	}
	function change(next: Project) {
		set(next);
		mark(true);
	}
	function navigate(i: number, kind = "") {
		setFilter(kind);
		go(i);
		window.scrollTo(0, 0);
	}
	function replace() {
		return !dirty || confirm("Discard the changes that have not been saved?");
	}
	async function start(
		rows: Row[],
		name: string,
		policy: Policy,
		baseline?: Project,
	) {
		if (!baseline && !replace()) return;
		open(false);
		warn("");
		progress(0);
		const ctrl = new AbortController();
		controller.current = ctrl;
		try {
			const results = await run(rows, policy, ctrl.signal, (n) =>
				progress((100 * n) / rows.length),
			);
			if (baseline) change({ ...baseline, comparison: { policy, results } });
			else {
				change({
					key: crypto.randomUUID(),
					date: new Date().toISOString(),
					name,
					policy,
					results,
					sample: [],
					labels: {},
				});
				compare(policy === "numeric" ? "auto" : "numeric");
				navigate(0);
			}
		} catch (e) {
			if (!ctrl.signal.aborted) warn((e as Error).message);
		} finally {
			if (controller.current === ctrl) progress(null);
		}
	}
	const sample = () =>
		start(example(), "Sample · Invoices and tickets", "auto");
	const initialize = useEffectEvent(() => {
		void refresh();
		const params = new URLSearchParams(location.search);
		if (params.get("sample") === "1") void sample();
		else if (params.get("new") === "1") open(true);
	});
	useEffect(() => {
		initialize();
		return () => controller.current?.abort();
	}, []);
	useEffect(() => {
		function leave(e: BeforeUnloadEvent) {
			e.preventDefault();
			e.returnValue = true;
		}
		if (dirty) window.addEventListener("beforeunload", leave);
		return () => window.removeEventListener("beforeunload", leave);
	}, [dirty]);
	async function save() {
		if (!p) return;
		try {
			await db.save(p);
			mark(false);
			notify("Saved on this device.");
			await refresh();
		} catch {
			warn("Could not save this assessment. Export it under Reports.");
		}
	}
	const c = p?.comparison;
	const actions = (
		<div className="row">
			<Button
				variant="contained"
				startIcon={<Plus size={16} />}
				onClick={() => open(true)}
			>
				New assessment
			</Button>
			<Button variant="outlined" onClick={sample}>
				Explore sample data
			</Button>
		</div>
	);
	return (
		<ThemeProvider theme={theme}>
			<div className="studio">
				<aside className="side">
					<a className="brand" href="/">
						<img src="/assessment-mark.svg" width="27" height="27" alt="" />
						GroundLens
					</a>
					<small>Assessment</small>
					<nav aria-label="Workspace">
						{pages.map((label, i) => {
							const Icon = icons[i];
							return (
								<button
									type="button"
									key={label}
									disabled={!p && i > 1 && i < 7}
									aria-current={page === i ? "page" : undefined}
									onClick={() => navigate(i)}
								>
									<Icon size={17} />
									{label}
								</button>
							);
						})}
					</nav>
					<a href="/playground/">Playground ↗</a>
					<a href="https://groundlens.readthedocs.io/">Documentation ↗</a>
				</aside>
				<main className="workspace">
					<div className="topline">
						<span>Workspace / {pages[page]}</span>
						<span>
							<LockKeyhole size={14} /> Local only
						</span>
					</div>
					{error && (
						<Alert severity="error" onClose={() => warn("")}>
							{error}
						</Alert>
					)}
					{!p && page === 0 ? (
						<div className="welcome">
							<small>GroundLens Assessment</small>
							<h1>What gets through your AI controls?</h1>
							<p>
								Check agent answers against their sources. Compare policies,
								review individual claims and download signed evidence.
							</p>
							{actions}
							<div className="preview">
								<b>Inside the sample</b>
								<p>60 synthetic answers · Numeric and JSON field checks</p>
								<div className="pair">
									<div>
										<small>Invoice #1042</small>
										<p>
											Source · 120 EUR
											<br />
											Answer · 150 EUR
										</p>
									</div>
									<div>
										<small>Support ticket</small>
										<p>
											Source · Open
											<br />
											Answer · Open, payment authorized
										</p>
									</div>
								</div>
							</div>
						</div>
					) : (
						<>
							<div className="row heading">
								<h1>{pages[page]}</h1>
								{p && (
									<Button
										disabled={!dirty}
										startIcon={<Save size={16} />}
										onClick={save}
									>
										{dirty ? "Save locally" : "Saved"}
									</Button>
								)}
								{p && (
									<Button variant="contained" onClick={() => open(true)}>
										New assessment
									</Button>
								)}
							</div>
							{p && page !== 7 && (
								<p>
									{p.name} · {p.results.length} answers · {policies[p.policy]}
								</p>
							)}
						</>
					)}
					{page === 1 && (
						<>
							{!p && actions}
							<h2>Saved on this device</h2>
							{!saved.length && (
								<p>
									Save an assessment to return to it later. Unsaved data is lost
									when you leave.
								</p>
							)}
							{saved.map((x) => (
								<div key={x.key} className="row saved">
									<Button
										onClick={async () => {
											if (!replace()) return;
											try {
												const next = await db.read(x.key);
												if (!next) throw Error();
												set(next);
												compare(next.policy === "numeric" ? "auto" : "numeric");
												mark(false);
												navigate(0);
											} catch {
												warn("Cannot open this assessment.");
											}
										}}
									>
										{x.name}
									</Button>
									<small>{new Date(x.date).toLocaleString("en")}</small>
									<Button
										color="error"
										aria-label={"Delete " + x.name}
										onClick={async () => {
											if (
												confirm("Delete this saved copy from this browser?")
											) {
												try {
													await db.remove(x.key);
													if (x.key === p?.key) mark(true);
													await refresh();
												} catch {
													warn("Could not remove the saved copy.");
												}
											}
										}}
									>
										<Trash2 size={16} />
									</Button>
								</div>
							))}
							{p && <Button onClick={sample}>Explore sample data</Button>}
						</>
					)}
					{p && page === 0 && (
						<Overview p={p} show={(kind) => navigate(2, kind)} />
					)}
					{p && page === 2 && (
						<Results key={filter} rows={p.results} filter={filter} />
					)}
					{p && page === 3 && (
						<>
							<div className="panel">
								<h2>Signed evidence chain</h2>
								<p>
									Each record links to the previous one. Temporary keys
									establish integrity, not your organization’s identity. Keep
									the final hash separately to check completeness.
								</p>
								<small>Final hash · {summary(p).lastRecordHash}</small>
								<pre>groundlens record verify records.jsonl</pre>
								<Button
									variant="outlined"
									onClick={() => download("records.jsonl", log(p.results))}
								>
									Download signed records
								</Button>
							</div>
							<Results rows={p.results} />
						</>
					)}
					{p && page === 4 && (
						<>
							<p>
								Recheck the same inputs under a different policy. A change in
								decision does not establish which policy is more accurate.
							</p>
							<div className="row">
								<TextField
									select
									label="Compare with"
									sx={{ minWidth: 200 }}
									value={target}
									onChange={(e) => compare(e.target.value as Policy)}
								>
									{Object.entries(policies)
										.filter(([k]) => k !== p.policy)
										.map(([k, v]) => (
											<MenuItem
												key={k}
												value={k}
												disabled={
													k === "fields" && p.results.some((f) => !f.structured)
												}
											>
												{v}
											</MenuItem>
										))}
								</TextField>
								<Button
									variant="contained"
									onClick={() => start(p.results, p.name, target, p)}
								>
									Compare policies
								</Button>
							</div>
							<small>
								JSON fields requires structured sources in every row. Auto
								checks fields in JSON objects and numbers in text.
							</small>
							{c && (
								<>
									<h2>
										{summary(p).comparison?.changed} decisions changed ·{" "}
										{policies[c.policy]}
									</h2>
									<Results
										key={c.results[0].recordId}
										rows={p.results}
										other={c.results}
									/>
								</>
							)}
						</>
					)}
					{p && page === 5 && <Review key={p.key} p={p} change={change} />}
					{p && page === 6 && <Reports p={p} />}
					{page === 7 && (
						<div className="panel">
							<h2>Local workspace</h2>
							<p>
								Inputs stay in memory until you save them. Saved projects
								include full answers, sources and review labels in this
								browser’s IndexedDB. They are not encrypted by GroundLens or
								synced. Only save on a trusted device.
							</p>
							<Button onClick={() => navigate(1)}>
								Manage saved assessments
							</Button>
							{p && (
								<Button
									color="error"
									onClick={() => {
										if (replace()) {
											set(undefined);
											mark(false);
											navigate(0);
										}
									}}
								>
									Close current assessment
								</Button>
							)}
						</div>
					)}
				</main>
			</div>
			{upload && <Import close={() => open(false)} start={start} />}
			<Dialog open={busy !== null} fullWidth maxWidth="xs">
				<DialogTitle>Checking answers locally</DialogTitle>
				<DialogContent>
					<LinearProgress
						variant={busy ? "determinate" : "indeterminate"}
						value={busy || 0}
					/>
					<Button onClick={() => controller.current?.abort()}>Cancel</Button>
				</DialogContent>
			</Dialog>
			<Snackbar
				open={!!note}
				message={note}
				autoHideDuration={2600}
				onClose={() => notify("")}
			/>
		</ThemeProvider>
	);
}
