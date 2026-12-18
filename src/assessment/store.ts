import { openDB } from "idb";
import type { Project } from "./model";

const db = () =>
	openDB("groundlens-assessment", 1, {
		upgrade(db) {
			db.createObjectStore("projects", { keyPath: "key" });
		},
	});
export const save = async (p: Project) => (await db()).put("projects", p);
export const remove = async (key: string) =>
	(await db()).delete("projects", key);
export const read = async (key: string): Promise<Project> =>
	(await db()).get("projects", key);
export async function list() {
	const connection = await db();
	const result: Pick<Project, "key" | "name" | "date">[] = [];
	let cursor = await connection.transaction("projects").store.openCursor();
	while (cursor) {
		const { key, name, date } = cursor.value;
		result.push({ key, name, date });
		cursor = await cursor.continue();
	}
	return result.sort((a, b) => b.date.localeCompare(a.date));
}
