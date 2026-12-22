// Validate env at startup, so a missing or malformed variable stops the server
// with its name instead of failing on the first request.
try {
	await import("@/lib/env");
} catch (error) {
	console.error(`\n${(error as Error).message}\n`);
	process.exit(1);
}

export {};
