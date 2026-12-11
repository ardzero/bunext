// Domain tables go here. Auth tables live in ./auth.ts and are generated
// by `bun run auth:generate`; never edit those by hand.
import {
	bigint,
	integer,
	pgTable,
	text,
	timestamp,
	unique,
} from "drizzle-orm/pg-core";
import { user } from "./auth";

// The latest profile picture each connected provider reported. Better Auth only
// keeps one `user.image`, so this is what lets a user switch between providers.
export const providerAvatar = pgTable(
	"provider_avatar",
	{
		id: text("id")
			.primaryKey()
			.$defaultFn(() => crypto.randomUUID()),
		userId: text("user_id")
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),
		providerId: text("provider_id").notNull(),
		imageUrl: text("image_url").notNull(),
		updatedAt: timestamp("updated_at").defaultNow().notNull(),
	},
	(table) => [
		unique("provider_avatar_user_provider").on(table.userId, table.providerId),
	],
);

// Counters for the limits in src/lib/auth/rate-limit.ts: mail sent per address
// and password attempts, each under its own key prefix. Kept out of Better
// Auth's `rate_limit` table, which prunes rows older than its own (shorter)
// windows.
export const emailRateLimit = pgTable("email_rate_limit", {
	key: text("key").primaryKey(),
	count: integer("count").notNull(),
	// ms since epoch
	windowStart: bigint("window_start", { mode: "number" }).notNull(),
});

// An email change waiting for its link to be opened (verified accounts only;
// unverified ones switch right away). Better Auth keeps the new address only
// inside the link, so this is what lets settings show it, and its link only
// works while this row still names that address: cancelling or asking for
// another address turns the old link off. See src/lib/auth/pending-email.ts.
export const pendingEmailChange = pgTable("pending_email_change", {
	userId: text("user_id")
		.primaryKey()
		.references(() => user.id, { onDelete: "cascade" }),
	// lowercase, as Better Auth stores it
	email: text("email").notNull(),
	requestedAt: timestamp("requested_at").defaultNow().notNull(),
});
