"use client";

import { queryOptions, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { parseAsString, parseAsStringLiteral, useQueryStates } from "nuqs";
import {
	getDeviceSettings,
	getProfileSettings,
	getSignInSettings,
} from "@/actions/account-settings";
import { ACCOUNT_SECTIONS, type AccountSection } from "./auth-paths";

const ACCOUNT_SETTINGS_KEY = ["account-settings"] as const;

// keep fetched tabs fresh for a minute so switching back doesn't refetch
const STALE_TIME = 60_000;

export const profileSettingsQuery = queryOptions({
	queryKey: [...ACCOUNT_SETTINGS_KEY, "profile"],
	queryFn: () => getProfileSettings(),
	staleTime: STALE_TIME,
});

export const signInSettingsQuery = queryOptions({
	queryKey: [...ACCOUNT_SETTINGS_KEY, "sign-in"],
	queryFn: () => getSignInSettings(),
	staleTime: STALE_TIME,
});

export const deviceSettingsQuery = queryOptions({
	queryKey: [...ACCOUNT_SETTINGS_KEY, "devices"],
	queryFn: () => getDeviceSettings(),
	staleTime: STALE_TIME,
});

// shallow (the default): changing these only updates the URL, the page is not re-rendered on the server
const settingsParams = {
	settings: parseAsStringLiteral(ACCOUNT_SECTIONS),
	// error code Better Auth appends after a failed provider link
	error: parseAsString,
};

/**
 * Open/close state of the settings dialog, kept in `?settings=<section>`.
 * `openSettings` also switches tabs while the dialog is open.
 */
export const useAccountSettings = () => {
	const [{ settings, error }, setParams] = useQueryStates(settingsParams);

	const openSettings = (section: AccountSection = "profile") =>
		setParams({ settings: section });
	const closeSettings = () => setParams({ settings: null, error: null });

	return {
		activeSection: settings,
		linkError: error,
		openSettings,
		closeSettings,
	};
};

// the cached data sets above, by the last part of their query key
type SettingsData = "profile" | "sign-in" | "devices";

/**
 * Call after a settings mutation with the data it changed: only those queries
 * refetch, so one save costs one request per affected tab. Pass `refreshPage`
 * when the change shows outside the dialog too (the sidebar avatar and name),
 * so server components re-render.
 */
export const useRefreshAccountSettings = () => {
	const queryClient = useQueryClient();
	const router = useRouter();

	return (
		changed: SettingsData[],
		{ refreshPage = false }: { refreshPage?: boolean } = {},
	) => {
		for (const data of changed) {
			void queryClient.invalidateQueries({
				queryKey: [...ACCOUNT_SETTINGS_KEY, data],
			});
		}
		if (refreshPage) router.refresh();
	};
};
