"use server";

import { auth, changeEmailEnabled } from "@/lib/auth/auth";
import { findPendingEmailChange } from "@/lib/auth/pending-email";
import { listProviderAvatars } from "@/lib/auth/provider-avatars";
import { enabledProviders } from "@/lib/auth/providers";
import { isSessionFresh, requireSession } from "@/lib/auth/session";

// Reads for the account settings dialog. Each tab fetches its data only when
// it is first opened (see account-settings-state.ts). They read through
// Better Auth's internal adapter with the session requireSession() already
// loaded: its `auth.api` endpoints would look the session up again.

// the account id Better Auth uses for email + password sign-in
const CREDENTIAL_PROVIDER_ID = "credential";

const findAccounts = async (userId: string) =>
	(await auth.$context).internalAdapter.findAccounts(userId);

// name, email (whether it can change, and a change waiting for its link), the
// connected providers and the pictures they reported
export const getProfileSettings = async () => {
	const { user } = await requireSession();
	const [accounts, avatars, pendingEmailChange] = await Promise.all([
		findAccounts(user.id),
		listProviderAvatars(user.id),
		findPendingEmailChange(user.id),
	]);
	return {
		user: {
			name: user.name,
			email: user.email,
			emailVerified: user.emailVerified,
			image: user.image,
		},
		canChangeEmail: changeEmailEnabled,
		pendingEmail: pendingEmailChange?.email ?? null,
		providers: enabledProviders.filter((provider) =>
			accounts.some((account) => account.providerId === provider.id),
		),
		avatars,
	};
};

// linked sign-in methods, the providers that can be linked, and whether a password is set
export const getSignInSettings = async () => {
	const { user } = await requireSession();
	const accounts = await findAccounts(user.id);
	return {
		accounts: accounts.map(({ id, providerId, accountId }) => ({
			id,
			providerId,
			accountId,
		})),
		providers: enabledProviders,
		hasPassword: accounts.some(
			(account) => account.providerId === CREDENTIAL_PROVIDER_ID,
		),
	};
};

// every signed-in device, plus which one is this browser
export const getDeviceSettings = async () => {
	const { user, session } = await requireSession();
	// Better Auth lists sessions only for a fresh session; ask the user to
	// sign in again rather than failing (and retrying) the request
	if (!(await isSessionFresh(new Date(session.createdAt)))) {
		return { needsSignIn: true as const };
	}

	const { internalAdapter } = await auth.$context;
	const now = new Date();
	// what Better Auth's listSessions endpoint returns: unexpired sessions only
	const sessions = (
		await internalAdapter.listSessions(user.id, { onlyActiveSessions: true })
	).filter(({ expiresAt }) => expiresAt > now);
	return {
		needsSignIn: false as const,
		sessions: sessions.map(
			({ id, token, userAgent, ipAddress, createdAt, updatedAt }) => ({
				id,
				token,
				userAgent,
				ipAddress,
				createdAt,
				updatedAt,
			}),
		),
		currentSessionId: session.id,
	};
};
