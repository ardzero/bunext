// Read-only: reports which migrations in ./drizzle the database at DATABASE_URL
// has applied. Exits 1 when some are pending or the database is ahead.
// Usage: bun run db:status
import { sql } from "drizzle-orm";
import { join } from "node:path";
import { db } from "@/lib/db";
import { env } from "@/lib/env";

type Journal = { entries: { tag: string; when: number }[] };

const { entries }: Journal = await Bun.file(
	join(process.cwd(), "drizzle/meta/_journal.json"),
).json();

// drizzle-kit records each applied migration's journal `when` as created_at
// and, like its migrator, treats everything newer than the latest as pending
const latestApplied = async () => {
	const [table] = await db.execute<{ exists: boolean }>(
		sql`select to_regclass('drizzle.__drizzle_migrations') is not null as exists`,
	);
	if (!table?.exists) return 0;
	const [row] = await db.execute<{ latest: string | null }>(
		sql`select max(created_at) as latest from drizzle.__drizzle_migrations`,
	);
	return Number(row?.latest ?? 0);
};

const latest = await latestApplied();
const pending = entries.filter((entry) => entry.when > latest);
const isAhead = latest > 0 && !entries.some((entry) => entry.when === latest);

console.info(`database: ${URL.canParse(env.DATABASE_URL) ? new URL(env.DATABASE_URL).host : "?"}`);
console.info(`applied:  ${entries.length - pending.length} of ${entries.length}`);
for (const { tag } of pending) console.info(`pending:  ${tag}`);

if (isAhead) {
	console.info(
		"The database's latest migration isn't in ./drizzle: it was applied from another branch or checkout.",
	);
}
if (pending.length > 0) console.info("Run `bun run db:migrate` to apply them.");
process.exit(pending.length > 0 || isAhead ? 1 : 0);
