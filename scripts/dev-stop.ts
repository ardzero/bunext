// Stops every Next.js process (dev, start and their next-server children)
// started from this project, so a stale server can't answer for new code.
// Other projects' servers are left alone. macOS and Linux (needs `ps` and `lsof`).
const ROOT = process.cwd();
const NEXT_PROCESS = /next-server|\bnext (dev|start)\b|next\/dist\/(bin|server)/;

const run = (cmd: string[]) =>
	Bun.spawnSync(cmd, { stdout: "pipe", stderr: "ignore" }).stdout.toString();

const cwdOf = (pid: number) =>
	run(["lsof", "-a", "-p", String(pid), "-d", "cwd", "-Fn"])
		.split("\n")
		.find((line) => line.startsWith("n"))
		?.slice(1);

const pids = run(["ps", "-Ao", "pid=,command="])
	.split("\n")
	.flatMap((line) => {
		const [, pid, command] = line.trim().match(/^(\d+)\s+(.*)$/) ?? [];
		return pid && command && NEXT_PROCESS.test(command) ? [Number(pid)] : [];
	})
	.filter((pid) => pid !== process.pid && cwdOf(pid) === ROOT);

for (const pid of pids) process.kill(pid, "SIGTERM");
console.log(
	pids.length > 0
		? `Stopped ${pids.length} Next.js process(es).`
		: "No Next.js server running here.",
);
