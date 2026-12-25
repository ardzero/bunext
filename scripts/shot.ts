// Screenshots routes of a running server at mobile and desktop widths, and
// reports each page's HTTP status plus any console or page errors.
// Usage: bun run shot / /about [--base http://localhost:3001] [--dark] [--as admin]
// Start `bun run dev` first. Images land in .shots/ (gitignored).
// `--as <name>` loads the Playwright storage state in .shots/auth/<name>.json
// (cookies of a signed-in browser). If package.json has a `shot:login` script,
// it runs first as `shot:login <name> --base <url>` to create or refresh it.
import { existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { chromium, type Browser } from "playwright-core";

const VIEWPORTS = {
	mobile: { width: 390, height: 844 },
	desktop: { width: 1440, height: 900 },
};
const OUT_DIR = join(process.cwd(), ".shots");
const MAX_DIFF_LINES = 8;

const { values, positionals } = parseArgs({
	args: Bun.argv.slice(2),
	allowPositionals: true,
	options: {
		base: { type: "string", default: `http://localhost:${process.env.PORT ?? 3000}` },
		dark: { type: "boolean", default: false },
		as: { type: "string" },
	},
});
const routes = positionals.length > 0 ? positionals : ["/"];

// system Chrome first, so no browser download is needed
const launchBrowser = async (): Promise<Browser> => {
	try {
		return await chromium.launch({ channel: "chrome" });
	} catch {
		try {
			return await chromium.launch();
		} catch {
			console.error("No browser found. Install Chrome, or run `bunx playwright install chromium`.");
			process.exit(1);
		}
	}
};

// React errors run to hundreds of lines: keep the headline and, for hydration
// mismatches, the +/- lines that show which values differ
const summarizeError = (text: string) => {
	const [headline = "", ...rest] = text.split("\n");
	const diff = rest.filter((line) => /^[+-]\s{3,}/.test(line)).slice(0, MAX_DIFF_LINES);
	return [headline, ...diff.map((line) => `    ${line.replace(/^([+-])\s+/, "$1 ")}`)].join("\n");
};

const isServerUp = async () => {
	try {
		await fetch(values.base, { method: "HEAD" });
		return true;
	} catch {
		return false;
	}
};

// path of the saved login for `--as`, refreshed through `shot:login` when the project has one
const resolveLoginState = async (name: string) => {
	const { scripts = {} }: { scripts?: Record<string, string> } =
		await Bun.file("package.json").json();
	if (scripts["shot:login"]) {
		const login = Bun.spawnSync(["bun", "run", "shot:login", name, "--base", values.base], {
			stdout: "inherit",
			stderr: "inherit",
		});
		if (login.exitCode !== 0) process.exit(1);
	}
	const file = join(OUT_DIR, "auth", `${name}.json`);
	if (existsSync(file)) return file;
	console.error(`No saved login at ${file}. Save a Playwright storage state there first.`);
	process.exit(1);
};

if (!(await isServerUp())) {
	console.error(
		`Nothing is running at ${values.base}. Start \`bun run dev\` first, or pass --base.`,
	);
	process.exit(1);
}

mkdirSync(OUT_DIR, { recursive: true });
const storageState = values.as ? await resolveLoginState(values.as) : undefined;
const suffix = `${values.dark ? "-dark" : ""}${values.as ? `-as-${values.as}` : ""}`;
const browser = await launchBrowser();
let hasProblems = false;

for (const route of routes) {
	const slug = route.replace(/^\/|\/$/g, "").replaceAll(/[^\w-]+/g, "_") || "index";

	for (const [name, viewport] of Object.entries(VIEWPORTS)) {
		const page = await browser.newPage({
			viewport,
			colorScheme: values.dark ? "dark" : "light",
			// skip entrance animations so the shot shows the settled page
			reducedMotion: "reduce",
			storageState,
		});
		const errors: string[] = [];
		page.on("console", (message) => {
			if (message.type() === "error") errors.push(summarizeError(message.text()));
		});
		page.on("pageerror", (error) => errors.push(summarizeError(error.message)));

		const response = await page.goto(new URL(route, values.base).href, {
			waitUntil: "networkidle",
		});
		const status = response?.status() ?? 0;
		// a protected page that redirects (e.g. to sign-in) still answers 200
		const landedOn = new URL(page.url()).pathname;
		// the dev indicator floats over the page and isn't part of the site
		await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
		const file = join(OUT_DIR, `${slug}-${name}${suffix}.png`);
		await page.screenshot({ path: file, fullPage: true });
		await page.close();

		if (status >= 400 || errors.length > 0) hasProblems = true;
		const redirect =
			landedOn === new URL(route, values.base).pathname ? "" : ` (redirected to ${landedOn})`;
		console.log(`${status} ${route}${redirect} (${name}) -> ${file}`);
		for (const error of errors) console.log(`  error: ${error}`);
	}
}

await browser.close();
process.exit(hasProblems ? 1 : 0);
