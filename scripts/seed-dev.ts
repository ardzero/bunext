// Creates one verified, signed-in-able account per role in ROLES:
// `<role>@example.test` with password SEED_PASSWORD (default `password1234`).
// Safe to re-run: existing seed accounts get their role, verification and
// password reset. Refuses production, and remote databases unless `--remote`.
// Usage: bun run seed:dev [--remote]
import { eq } from "drizzle-orm";
import { parseArgs } from "node:util";
import { auth } from "@/lib/auth/auth";
import { ROLES } from "@/lib/auth/roles";
import { db } from "@/lib/db";
import { user } from "@/lib/db/schema";
import { env } from "@/lib/env";
import { isLocalDatabaseUrl } from "./lib/local-db";

const DEFAULT_PASSWORD = "password1234";

const { values } = parseArgs({ options: { remote: { type: "boolean", default: false } } });

const fail = (message: string): never => {
	console.error(message);
	process.exit(1);
};

if (env.NODE_ENV === "production") fail("seed:dev never runs with NODE_ENV=production.");

if (!values.remote && !isLocalDatabaseUrl(env.DATABASE_URL)) {
	fail(
		"DATABASE_URL is not a local database. Seed accounts have a known password, so pass --remote only for a demo or throwaway database.",
	);
}

const password = env.SEED_PASSWORD ?? DEFAULT_PASSWORD;

const seedAccount = async (role: (typeof ROLES)[number]) => {
	const email = `${role}@example.test`;
	const [existing] = await db
		.select({ id: user.id })
		.from(user)
		.where(eq(user.email, email))
		.limit(1);

	if (!existing) {
		await auth.api.createUser({
			body: { email, password, name: `Seed ${role}`, role, data: { emailVerified: true } },
		});
		return `created ${email}`;
	}

	await db
		.update(user)
		.set({ role, emailVerified: true, banned: false })
		.where(eq(user.id, existing.id));
	// the admin endpoint for this needs a signed-in admin, so hash it directly
	const { password: hasher, internalAdapter } = await auth.$context;
	await internalAdapter.updatePassword(existing.id, await hasher.hash(password));
	return `reset   ${email}`;
};

for (const role of ROLES) console.info(await seedAccount(role));
console.info(`password: ${env.SEED_PASSWORD ? "SEED_PASSWORD from .env.local" : DEFAULT_PASSWORD}`);
process.exit(0);
