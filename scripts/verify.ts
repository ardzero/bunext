// Runs format check, lint and typecheck. `--changed` scopes format and lint to changed files.
import { existsSync } from "node:fs";
import { extname } from "node:path";

const LINT_EXTENSIONS = new Set([".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs", ".mts", ".cts"]);
const FORMAT_EXTENSIONS = new Set([
	...LINT_EXTENSIONS,
	".json",
	".jsonc",
	".json5",
	".css",
	".scss",
	".md",
	".mdx",
	".yaml",
	".yml",
	".html",
]);
const IGNORED_PREFIXES = [".next/", ".ref/", ".agents/", "out/", "build/", "node_modules/"];
const IGNORED_FILES = new Set(["bun.lock", "next-env.d.ts", "skills-lock.json"]);

type VerifyTask = {
	name: string;
	cmd: string[];
};

const isIgnoredPath = (filePath: string): boolean => {
	if (IGNORED_FILES.has(filePath)) return true;
	if (filePath.endsWith("/bun.lock")) return true;
	if (filePath.includes("/dist/")) return true;
	return IGNORED_PREFIXES.some((prefix) => filePath.startsWith(prefix));
};

/** Run a git command and return non-empty output lines. */
const runGitLines = (args: string[]): string[] => {
	const proc = Bun.spawnSync(["git", ...args], { stdout: "pipe", stderr: "pipe" });
	if (proc.exitCode !== 0) return [];
	return proc.stdout
		.toString()
		.split("\n")
		.map((line) => line.trim())
		.filter(Boolean);
};

/** Collect existing changed files from working tree, or against main on a feature branch. */
const getChangedFiles = (): string[] => {
	const workingTree = new Set([
		...runGitLines(["diff", "--name-only", "--diff-filter=ACMR", "HEAD"]),
		...runGitLines(["diff", "--name-only", "--diff-filter=ACMR", "--cached"]),
		...runGitLines(["ls-files", "--others", "--exclude-standard"]),
	]);

	if (workingTree.size === 0) {
		const branch = runGitLines(["rev-parse", "--abbrev-ref", "HEAD"])[0];
		if (branch && branch !== "main" && branch !== "HEAD") {
			for (const file of runGitLines([
				"diff",
				"--name-only",
				"--diff-filter=ACMR",
				"main...HEAD",
			])) {
				workingTree.add(file);
			}
		}
	}

	return [...workingTree].filter((file) => !isIgnoredPath(file) && existsSync(file));
};

const runTask = (task: VerifyTask): { ok: boolean; durationMs: number } => {
	const start = performance.now();
	const proc = Bun.spawnSync(task.cmd, { stdout: "inherit", stderr: "inherit" });
	return {
		ok: proc.exitCode === 0,
		durationMs: Math.round(performance.now() - start),
	};
};

const changedOnly = process.argv.includes("--changed");
const tasks: VerifyTask[] = [];

if (changedOnly) {
	const changedFiles = getChangedFiles();
	const formatFiles = changedFiles.filter((file) => FORMAT_EXTENSIONS.has(extname(file)));
	const lintFiles = changedFiles.filter((file) => LINT_EXTENSIONS.has(extname(file)));

	if (formatFiles.length > 0) {
		tasks.push({
			name: `format (${formatFiles.length})`,
			cmd: ["bunx", "oxfmt", "--check", ...formatFiles],
		});
	}
	if (lintFiles.length > 0) {
		tasks.push({ name: `lint (${lintFiles.length})`, cmd: ["bunx", "oxlint", ...lintFiles] });
	}
} else {
	tasks.push({ name: "format", cmd: ["bunx", "oxfmt", "--check"] });
	tasks.push({ name: "lint", cmd: ["bunx", "oxlint"] });
}

tasks.push({ name: "typecheck", cmd: ["bun", "run", "typecheck"] });

const results: { name: string; ok: boolean; durationMs: number }[] = [];

for (const task of tasks) {
	console.log(`\n→ ${task.name}`);
	const result = runTask(task);
	results.push({ name: task.name, ...result });
}

console.log("\nSummary:");
for (const { name, ok, durationMs } of results) {
	console.log(`  ${ok ? "✓" : "✗"} ${name} (${durationMs}ms)`);
}

if (results.some((result) => !result.ok)) {
	process.exit(1);
}
