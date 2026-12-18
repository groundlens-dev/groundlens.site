import { Chip } from "@mui/material";
import type { Finding } from "./model";
export function Badge({ f }: { f: Finding }) {
	return (
		<Chip
			variant="outlined"
			label={f.decision}
			color={
				f.decision === "PASS"
					? "success"
					: f.decision === "FAIL"
						? "error"
						: "warning"
			}
		/>
	);
}
export function Evidence({ f }: { f: Finding }) {
	return (
		<div className="gl-evidence">
			<div className="row">
				<Badge f={f} />
				<b>{f.fields ? "JSON fields" : "Numbers"}</b>
			</div>
			<p>
				{f.supported
					? "At least one claim has support. Other statements may be unverified."
					: "No evidence supports a claim in this answer."}
			</p>
			{f.evidence.map((e) => (
				<div className="checkline" key={JSON.stringify(e)}>
					<small>
						{e.verifier_id} · {e.claim_id} · {e.result}
					</small>
					{e.rationale}
				</div>
			))}
			<details>
				<summary>Inspect signed record</summary>
				<pre>{JSON.stringify(JSON.parse(f.raw), null, 2)}</pre>
			</details>
		</div>
	);
}
