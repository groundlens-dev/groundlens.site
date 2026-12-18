import {
	Button,
	Drawer,
	MenuItem,
	Table,
	TableBody,
	TableCell,
	TableHead,
	TablePagination,
	TableRow,
	TableSortLabel,
	TextField,
} from "@mui/material";
import { useState } from "react";
import { Badge, Evidence } from "./Common";
import { type Finding, group, groups } from "./model";
export function Results({
	rows,
	filter = "",
	other,
}: {
	rows: Finding[];
	filter?: string;
	other?: Finding[];
}) {
	const [search, query] = useState("");
	const [kind, pick] = useState(filter);
	const [selected, inspect] = useState<number>();
	const [page, go] = useState(0);
	const [sort, order] = useState("");
	const [desc, reverse] = useState(false);
	const list = rows
		.map((r, i) => ({ r, i }))
		.filter(
			({ r, i }) =>
				(!kind ||
					kind === group(r) ||
					(kind === "changed" && other?.[i].decision !== r.decision)) &&
				(r.id + " " + r.answer + " " + r.source)
					.toLowerCase()
					.includes(search.toLowerCase()),
		);
	if (sort)
		list.sort(
			({ r: a }, { r: b }) =>
				(desc ? -1 : 1) *
				(sort === "ID"
					? a.id.localeCompare(b.id, "en", { numeric: true })
					: group(a).localeCompare(group(b))),
		);
	const header = (name: string) => (
		<TableCell>
			<TableSortLabel
				active={sort === name}
				direction={desc ? "desc" : "asc"}
				onClick={() => {
					order(name);
					reverse(sort === name && !desc);
					go(0);
				}}
			>
				{name}
			</TableSortLabel>
		</TableCell>
	);
	return (
		<>
			<div className="row">
				<TextField
					label="Search ID, answer or source"
					value={search}
					onChange={(e) => {
						query(e.target.value);
						go(0);
					}}
				/>
				<TextField
					select
					sx={{ minWidth: 190 }}
					label="Filter"
					value={kind}
					onChange={(e) => {
						pick(e.target.value);
						go(0);
					}}
				>
					<MenuItem value="">All decisions</MenuItem>
					{groups.map((g) => (
						<MenuItem key={g} value={g}>
							{g}
						</MenuItem>
					))}
					{other && <MenuItem value="changed">Changed decisions</MenuItem>}
				</TextField>
			</div>
			<div className="gridbox">
				<Table size="small" sx={{ minWidth: 610 }}>
					<TableHead>
						<TableRow>
							{header("ID")}
							<TableCell>Agent answer</TableCell>
							{header("Decision")}
							<TableCell>{other ? "Compared" : "Support"}</TableCell>
							<TableCell>Evidence</TableCell>
						</TableRow>
					</TableHead>
					<TableBody>
						{list.slice(page * 10, page * 10 + 10).map(({ r, i }) => (
							<TableRow hover key={r.recordId}>
								<TableCell>{r.id}</TableCell>
								<TableCell>
									<div className="clip">{r.answer}</div>
								</TableCell>
								<TableCell>
									<Badge f={r} />
								</TableCell>
								<TableCell>
									{other ? (
										<Badge f={other[i]} />
									) : r.supported ? (
										"Some"
									) : (
										"None"
									)}
								</TableCell>
								<TableCell>
									<Button
										size="small"
										aria-label={"Inspect " + r.id}
										onClick={() => inspect(i)}
									>
										Inspect
									</Button>
								</TableCell>
							</TableRow>
						))}
					</TableBody>
				</Table>
				{!list.length && <p>No matching answers.</p>}
				<TablePagination
					component="div"
					count={list.length}
					page={page}
					rowsPerPage={10}
					rowsPerPageOptions={[]}
					onPageChange={(_, p) => go(p)}
				/>
			</div>
			<Drawer
				anchor="right"
				open={selected !== undefined}
				onClose={() => inspect(undefined)}
			>
				{selected !== undefined && (
					<div className="detail">
						<Button onClick={() => inspect(undefined)}>Close</Button>
						<h2>{rows[selected].id}</h2>
						<b>Source</b>
						<pre>{rows[selected].source}</pre>
						<b>Agent answer</b>
						<p>{rows[selected].answer}</p>
						<Evidence f={rows[selected]} />
						{other && (
							<>
								<h3>Comparison</h3>
								<Evidence f={other[selected]} />
							</>
						)}
					</div>
				)}
			</Drawer>
		</>
	);
}
