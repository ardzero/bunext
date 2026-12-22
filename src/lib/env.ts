import "server-only";
import { z } from "zod";

// Server env, validated once at startup (see src/instrumentation-node.ts).
// Add every new variable here and to .env.example, then read it through `env`.
// Client code still reads `process.env.NEXT_PUBLIC_*` directly: Next.js only
// inlines literal accesses, so those are checked here but not exported for the client.

// treat `KEY=` lines from .env files as unset
const definedEnv = Object.fromEntries(
	Object.entries(process.env).filter(([, value]) => value !== ""),
);

const envSchema = z.object({
	NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
	NEXT_PUBLIC_SITE_URL: z.url().optional(),
});

export type Env = z.infer<typeof envSchema>;

const parseEnv = (): Env => {
	const result = envSchema.safeParse(definedEnv);
	if (result.success) return result.data;

	const issues = result.error.issues
		.map((issue) => `  - ${issue.path.join(".")}: ${issue.message}`)
		.join("\n");
	throw new Error(`Invalid environment variables:\n${issues}`);
};

/** @public validated server env; import it instead of reading `process.env` */
export const env = parseEnv();
