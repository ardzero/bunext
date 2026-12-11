"use server";

import { cancelPendingEmailChange } from "@/lib/auth/pending-email";
import { requireSession } from "@/lib/auth/session";

// Drops the signed-in user's pending email change; its link stops working.
export const cancelEmailChange = async () => {
	const { user } = await requireSession();
	await cancelPendingEmailChange(user.id);
};
