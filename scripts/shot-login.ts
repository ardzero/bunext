// Saves a signed-in Playwright storage state for `bun run shot --as <role>`,
// which runs this first. Reuses .shots/auth/<role>.json while its session is
// valid, otherwise signs in the `bun run seed:dev` account through the server.
// Usage: bun run shot:login admin [--base http://localhost:3001]
import { existsSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { request } from "playwright-core";
import { isRole, ROLES } from "@/lib/auth/roles";
import { seedEmail, seedPassword } from "./lib/seed-accounts";

const { values, positionals } = parseArgs({
	args: Bun.argv.slice(2),
	allowPositionals: true,
	options: { base: { type: "string", default: `http://localhost:${process.env.PORT ?? 3000}` } },
});

const fail = (message: string): never => {
	console.error(message);
	process.exit(1);
};

const [role] = positionals;
if (!isRole(role)) {
	console.error(`Pass a role: bun run shot:login <${ROLES.join("|")}>.`);
	process.exit(1);
}
const email = seedEmail(role);
const stateFile = join(process.cwd(), ".shots", "auth", `${role}.json`);

// Better Auth rejects cookie-carrying POSTs without a trusted Origin
const api = await request.newContext({
	baseURL: values.base,
	extraHTTPHeaders: { origin: values.base },
	storageState: existsSync(stateFile) ? stateFile : undefined,
});

const signedInEmail = async () => {
	const response = await api.get("/api/auth/get-session");
	const session: { user?: { email?: string } } | null = response.ok()
		? await response.json()
		: null;
	return session?.user?.email;
};

if ((await signedInEmail()) !== email) {
	const response = await api.post("/api/auth/sign-in/email", {
		data: { email, password: seedPassword },
	});
	if (!response.ok()) {
		fail(
			`Signing in as ${email} failed (${response.status()}). Run \`bun run seed:dev\` first, and pass --base if the server isn't at ${values.base}.`,
		);
	}
	console.info(`signed in as ${email}`);
}

await api.storageState({ path: stateFile });
await api.dispose();
