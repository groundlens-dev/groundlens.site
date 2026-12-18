import {
	Alert,
	Button,
	Dialog,
	DialogActions,
	DialogContent,
	DialogTitle,
	MenuItem,
	Step,
	StepLabel,
	Stepper,
	TextField,
} from "@mui/material";
import { Upload } from "lucide-react";
import { useState } from "react";
import {
	type Input,
	normalize,
	type Policy,
	parseData,
	policies,
	type Row,
} from "./model";
export function Import({
	close,
	start,
}: {
	close: () => void;
	start: (r: Row[], name: string, policy: Policy) => void;
}) {
	const [data, setData] = useState<Input[]>([]);
	const [name, setName] = useState("");
	const [policy, setPolicy] = useState<Policy>("auto");
	const [cols, setCols] = useState(["", "", ""]);
	const [error, setError] = useState("");
	const headers = Object.keys(data[0] || {});
	async function file(f: File) {
		try {
			if (f.size > 5 * 1024 * 1024) throw Error("Choose a file up to 5 MB.");
			setError("");
			const rows = parseData(await f.text(), f.name);
			const keys = Object.keys(rows[0]);
			setCols(
				[
					/^(source|passage|context|record)$/i,
					/^(answer|response|output)$/i,
					/^(id|reference)$/i,
				].map((rx) => keys.find((k) => rx.test(k)) || ""),
			);
			setName(f.name.replace(/\.[^.]+$/, "").slice(0, 100));
			setData(rows);
		} catch (e) {
			setError((e as Error).message);
		}
	}
	function submit() {
		try {
			start(
				normalize(data, cols[0], cols[1], cols[2], policy),
				name.trim() || "Assessment",
				policy,
			);
		} catch (e) {
			setError((e as Error).message);
		}
	}
	return (
		<Dialog open onClose={close} fullWidth maxWidth="sm">
			<DialogTitle>New assessment</DialogTitle>
			<DialogContent>
				<Stepper activeStep={data.length ? 1 : 0} sx={{ my: 2 }}>
					<Step>
						<StepLabel>Choose file</StepLabel>
					</Step>
					<Step>
						<StepLabel>Map columns</StepLabel>
					</Step>
				</Stepper>
				{!data.length ? (
					<div
						className="drop"
						onDragOver={(e) => e.preventDefault()}
						onDrop={(e) => {
							e.preventDefault();
							if (e.dataTransfer.files[0]) void file(e.dataTransfer.files[0]);
						}}
					>
						<Upload size={30} />
						<p>Drop a CSV, JSON or JSONL file here</p>
						<Button component="label" variant="contained">
							Choose file
							<input
								hidden
								type="file"
								accept=".csv,.json,.jsonl"
								onChange={(e) => {
									if (e.target.files?.[0]) void file(e.target.files[0]);
								}}
							/>
						</Button>
						<p>Up to 2,000 rows and 5 MB. Files stay on this device.</p>
						<a href="/assessment-template.csv" download>
							Download CSV template
						</a>
					</div>
				) : (
					<div className="mapping">
						<TextField
							label="Assessment name"
							value={name}
							onChange={(e) => setName(e.target.value)}
						/>
						{["Source", "AI answer", "Row ID"].map((label, i) => (
							<TextField
								key={label}
								select
								label={label}
								value={cols[i]}
								onChange={(e) =>
									setCols(cols.map((x, j) => (i === j ? e.target.value : x)))
								}
							>
								{i === 2 && <MenuItem value="">Row number</MenuItem>}
								{headers.map((k) => (
									<MenuItem key={k} value={k}>
										{k}
									</MenuItem>
								))}
							</TextField>
						))}
						<TextField
							select
							label="Policy"
							value={policy}
							onChange={(e) => setPolicy(e.target.value as Policy)}
						>
							{Object.entries(policies).map(([k, v]) => (
								<MenuItem key={k} value={k}>
									{v}
								</MenuItem>
							))}
						</TextField>
						<small>
							Auto uses field checks for JSON objects and numeric checks for
							plain text. One source per answer. Maximum 8,000 source and 4,000
							answer characters.
						</small>
						<b>{data.length} rows · First row preview</b>
						<pre>{JSON.stringify(data[0], null, 2).slice(0, 700)}</pre>
					</div>
				)}
				{error && <Alert severity="error">{error}</Alert>}
			</DialogContent>
			<DialogActions>
				<Button onClick={close}>Cancel</Button>
				{!!data.length && (
					<>
						<Button
							onClick={() => {
								setData([]);
								setError("");
							}}
						>
							Replace file
						</Button>
						<Button variant="contained" onClick={submit}>
							Run assessment
						</Button>
					</>
				)}
			</DialogActions>
		</Dialog>
	);
}
