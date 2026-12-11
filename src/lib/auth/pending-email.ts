import "server-only";
import type { GenericEndpointContext } from "better-auth";
import { getSessionFromCtx, isAPIError } from "better-auth/api";
import { and, eq, gt } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { pendingEmailChange, user } from "@/lib/db/schema";

// How long email links work, in seconds (Better Auth's default, set explicitly
// so a pending change is shown exactly as long as its link works).
export const EMAIL_LINK_EXPIRES_IN = 60 * 60;

const CHANGE_EMAIL_PATH = "/change-email";
const VERIFY_EMAIL_PATH = "/verify-email";

// Better Auth's request type for the link that switches the address
const CHANGE_EMAIL_REQUEST = "change-email-verification";

// what the gate below reads from a link token
const tokenPayloadSchema = z.object({
	requestType: z.string().optional(),
	updateTo: z.string().optional(),
	userId: z.string().optional(),
});

// Reads a link token's payload without checking its signature: Better Auth
// checks it right after, and this only ever turns links off, never on.
const readTokenPayload = (token: string) => {
	try {
		const [, payload = ""] = token.split(".");
		const json: unknown = JSON.parse(
			Buffer.from(payload, "base64url").toString(),
		);
		return tokenPayloadSchema.parse(json);
	} catch {
		return null;
	}
};

/**
 * After hook: once `/change-email` succeeds, remember the new address unless
 * it already took effect (unverified accounts switch right away). Also runs
 * when the address belongs to someone else, which Better Auth answers the
 * same way, so settings can't reveal that the address is taken.
 */
// `returned` is the endpoint's result, from the hook's `ctx.context.returned`
export const recordPendingEmailChange = async (
	ctx: GenericEndpointContext,
	returned: unknown,
) => {
	if (ctx.path !== CHANGE_EMAIL_PATH || isAPIError(returned)) return;
	const newEmail: unknown = ctx.body?.newEmail;
	if (typeof newEmail !== "string") return;
	const session = await getSessionFromCtx(ctx);
	if (!session) return;

	const email = newEmail.toLowerCase();
	const [current] = await db
		.select({ email: user.email })
		.from(user)
		.where(eq(user.id, session.user.id));
	if (!current || current.email === email) return;

	await db
		.insert(pendingEmailChange)
		.values({ userId: session.user.id, email })
		.onConflictDoUpdate({
			target: pendingEmailChange.userId,
			set: { email, requestedAt: new Date() },
		});
};

/**
 * Before hook: an email-change link works only while it matches the user's
 * pending change, so cancelling (or asking for another address) turns it off.
 * Refused links land on the verify-email page with Better Auth's error code.
 */
export const requirePendingEmailChange = async (
	ctx: GenericEndpointContext,
) => {
	if (ctx.path !== VERIFY_EMAIL_PATH) return;
	const token: unknown = ctx.query?.token;
	if (typeof token !== "string") return;
	const payload = readTokenPayload(token);
	if (payload?.requestType !== CHANGE_EMAIL_REQUEST) return;

	const pending = payload.userId
		? await findPendingEmailChange(payload.userId)
		: null;
	if (pending && pending.email === payload.updateTo) return;
	throw ctx.redirect(`${VERIFY_EMAIL_PATH}?error=INVALID_TOKEN`);
};

/**
 * User update hook: the change went through, so it's no longer pending. Only
 * an opened change link completes one, so other updates (name, picture)
 * skip the query.
 */
export const clearPendingEmailChange = async (
	updated: { id: string; email: string },
	ctx: GenericEndpointContext | null,
) => {
	if (ctx?.path !== VERIFY_EMAIL_PATH) return;
	await db
		.delete(pendingEmailChange)
		.where(
			and(
				eq(pendingEmailChange.userId, updated.id),
				eq(pendingEmailChange.email, updated.email.toLowerCase()),
			),
		);
};

// the user's pending change whose link still works, or null
export const findPendingEmailChange = async (userId: string) => {
	const linkIssuedAfter = new Date(Date.now() - EMAIL_LINK_EXPIRES_IN * 1000);
	const [pending] = await db
		.select({ email: pendingEmailChange.email })
		.from(pendingEmailChange)
		.where(
			and(
				eq(pendingEmailChange.userId, userId),
				gt(pendingEmailChange.requestedAt, linkIssuedAfter),
			),
		);
	return pending ?? null;
};

export const cancelPendingEmailChange = async (userId: string) => {
	await db
		.delete(pendingEmailChange)
		.where(eq(pendingEmailChange.userId, userId));
};
