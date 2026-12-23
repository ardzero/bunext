// The accounts `bun run seed:dev` creates, shared with `bun run shot:login`.
import type { Role } from "@/lib/auth/roles";
import { env } from "@/lib/env";

export const DEFAULT_SEED_PASSWORD = "password1234";

export const seedEmail = (role: Role) => `${role}@example.test`;
export const seedPassword = env.SEED_PASSWORD ?? DEFAULT_SEED_PASSWORD;
