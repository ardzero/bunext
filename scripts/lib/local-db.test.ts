import { describe, expect, test } from "bun:test";
import { isLocalDatabaseUrl } from "./local-db";

describe("isLocalDatabaseUrl", () => {
	test.each([
		"postgres://postgres:postgres@localhost:5432/app",
		"postgresql://u:p@127.0.0.1/app",
		"postgres://u:p@[::1]:5432/app",
		"postgres://u:p@host.docker.internal/app",
		"postgres://u:p@db:5432/app",
		"postgres:///app?host=/var/run/postgresql",
	])("local: %s", (url) => expect(isLocalDatabaseUrl(url)).toBe(true));

	test.each([
		"postgresql://u:p@ep-cool-name-pooler.us-east-2.aws.neon.tech/app?sslmode=require",
		"postgres://u:p@db.abc.supabase.co:5432/postgres",
		"postgres://u:p@localhost.evil.com/app",
		"not a url",
	])("remote: %s", (url) => expect(isLocalDatabaseUrl(url)).toBe(false));
});
