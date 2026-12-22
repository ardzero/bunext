// Screenshots routes of a running server at mobile and desktop widths, and
// reports each page's HTTP status plus any console or page errors.
// Usage: bun run shot / /about [--base http://localhost:3001] [--dark]
// Start `bun run dev` first. Images land in .shots/ (gitignored).
import { mkdirSync } from "node:fs";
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

if (!(await isServerUp())) {
	console.error(
		`Nothing is running at ${values.base}. Start \`bun run dev\` first, or pass --base.`,
	);
	process.exit(1);
}

mkdirSync(OUT_DIR, { recursive: true });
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
		const file = join(OUT_DIR, `${slug}-${name}${values.dark ? "-dark" : ""}.png`);
		await page.screenshot({ path: file, fullPage: true });
		await page.close();

		if (status >= 400 || errors.length > 0) hasProblems = true;
		console.log(`${status} ${route} (${name}) -> ${file}`);
		for (const error of errors) console.log(`  error: ${error}`);
	}
}

await browser.close();
process.exit(hasProblems ? 1 : 0);
