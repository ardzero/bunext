"use server";

import { headers } from "next/headers";
import { APIError } from "better-auth/api";
import { auth } from "@/lib/auth/auth";
import { listProviderAvatars } from "@/lib/auth/provider-avatars";
import { enabledProviders } from "@/lib/auth/providers";
import { requireSession } from "@/lib/auth/session";

// Reads for the account settings dialog. Each tab fetches its data only when
// it is first opened (see account-settings-state.ts).

// the account id Better Auth uses for email + password sign-in
const CREDENTIAL_PROVIDER_ID = "credential";

// name, email, the connected providers and the pictures they reported
export const getProfileSettings = async () => {
	const { user } = await requireSession();
	const [accounts, avatars] = await Promise.all([
		auth.api.listUserAccounts({ headers: await headers() }),
		listProviderAvatars(user.id),
	]);
	return {
		user: {
			name: user.name,
			email: user.email,
			emailVerified: user.emailVerified,
			image: user.image,
		},
		providers: enabledProviders.filter((provider) =>
			accounts.some((account) => account.providerId === provider.id),
		),
		avatars,
	};
};

// linked sign-in methods, the providers that can be linked, and whether a password is set
export const getSignInSettings = async () => {
	await requireSession();
	const accounts = await auth.api.listUserAccounts({
		headers: await headers(),
	});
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
	const { session } = await requireSession();
	try {
		const sessions = await auth.api.listSessions({ headers: await headers() });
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
	} catch (error) {
		// Better Auth lists sessions only for a fresh session; ask the user to
		// sign in again rather than failing (and retrying) the request
		if (error instanceof APIError && error.body?.code === "SESSION_NOT_FRESH") {
			return { needsSignIn: true as const };
		}
		throw error;
	}
};
