"use client";

import { useState, useTransition } from "react";
import { useIsFetching, useQueryClient } from "@tanstack/react-query";
import {
	MonitorIcon,
	RefreshCwIcon,
	SmartphoneIcon,
	XIcon,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/utils/spinner";
import { authClient } from "@/lib/auth/auth-client";
import {
	deviceSettingsQuery,
	useRefreshAccountSettings,
} from "./account-settings-state";
import { getAuthErrorMessage } from "./auth-error";
import {
	SettingsGroup,
	SettingsGroupHeader,
	SettingsListLabel,
} from "./settings-layout";

type SessionItem = {
	id: string;
	token: string;
	userAgent?: string | null;
	ipAddress?: string | null;
	updatedAt: Date | string;
	createdAt: Date | string;
};

type ParsedDevice = { browser: string; os: string; isMobile: boolean };

const getBrowser = (userAgent: string) => {
	if (/Edg\//.test(userAgent)) return "Edge";
	if (/Chrome\//.test(userAgent)) return "Chrome";
	if (/Firefox\//.test(userAgent)) return "Firefox";
	if (/Safari\//.test(userAgent)) return "Safari";
	return "Unknown browser";
};

const getOs = (userAgent: string) => {
	if (/Windows/.test(userAgent)) return "Windows";
	if (/iPhone|iPad/.test(userAgent)) return "iOS";
	if (/Mac OS/.test(userAgent)) return "macOS";
	if (/Android/.test(userAgent)) return "Android";
	if (/Linux/.test(userAgent)) return "Linux";
	return "Unknown device";
};

const parseUserAgent = (userAgent?: string | null): ParsedDevice => {
	const value = userAgent ?? "";
	const os = getOs(value);
	return {
		browser: getBrowser(value),
		os,
		isMobile: os === "iOS" || os === "Android",
	};
};

const dateFormatter = new Intl.DateTimeFormat(undefined, {
	dateStyle: "medium",
	timeStyle: "short",
});

type SessionRowProps = {
	session: SessionItem;
	// set for other devices: shows the sign-out (X) button
	onRevoke?: (token: string, deviceLabel: string) => void;
	isRevoking?: boolean;
	isDisabled?: boolean;
};

// "macOS • Chrome" over "IP • Last active <date>"
const SessionRow = ({
	session,
	onRevoke,
	isRevoking = false,
	isDisabled = false,
}: SessionRowProps) => {
	const device = parseUserAgent(session.userAgent);
	const deviceLabel = `${device.browser} on ${device.os}`;
	const DeviceIcon = device.isMobile ? SmartphoneIcon : MonitorIcon;
	const lastActive = new Date(session.updatedAt);
	const handleRevoke = () => onRevoke?.(session.token, deviceLabel);

	return (
		<li className="flex items-center gap-3">
			<DeviceIcon
				aria-hidden="true"
				className="size-5 shrink-0 text-muted-foreground"
			/>
			<div className="flex min-w-0 flex-1 flex-col">
				<span className="truncate">
					{device.os} • {device.browser}
				</span>
				<span className="truncate text-sm text-muted-foreground">
					{session.ipAddress && <>{session.ipAddress} • </>}
					Last active{" "}
					<time dateTime={lastActive.toISOString()} suppressHydrationWarning>
						{dateFormatter.format(lastActive)}
					</time>
				</span>
			</div>
			{onRevoke && (
				<Button
					type="button"
					variant="ghost"
					size="icon"
					aria-label={`Sign out ${deviceLabel}`}
					title="Sign out"
					aria-busy={isRevoking || undefined}
					disabled={isDisabled}
					onClick={handleRevoke}
				>
					{isRevoking ? <Spinner /> : <XIcon aria-hidden="true" />}
				</Button>
			)}
		</li>
	);
};

type ActiveSessionsProps = React.ComponentProps<typeof SettingsGroup> & {
	sessions: SessionItem[];
	currentSessionId: string;
};

// Devices where the user is signed in: this one first, then the rest, each
// with its own sign-out button, plus "Sign out other devices".
const ActiveSessions = ({
	sessions,
	currentSessionId,
	...props
}: ActiveSessionsProps) => {
	const refreshSettings = useRefreshAccountSettings();
	const queryClient = useQueryClient();
	const isRefreshing =
		useIsFetching({ queryKey: deviceSettingsQuery.queryKey }) > 0;
	const [isPending, startTransition] = useTransition();
	// a session token, or "others" for "Sign out other devices"
	const [pendingTarget, setPendingTarget] = useState<string | null>(null);

	const currentSession = sessions.find(
		(session) => session.id === currentSessionId,
	);
	const otherSessions = sessions.filter(
		(session) => session.id !== currentSessionId,
	);

	// refetch only the device list, e.g. after signing in somewhere else
	const handleRefresh = async () => {
		await queryClient.refetchQueries({
			queryKey: deviceSettingsQuery.queryKey,
		});
		if (
			queryClient.getQueryState(deviceSettingsQuery.queryKey)?.status ===
			"error"
		) {
			toast.error("Couldn't refresh devices. Try again.");
		}
	};

	const handleRevoke = (token: string, deviceLabel: string) =>
		startTransition(async () => {
			setPendingTarget(token);
			const { error } = await authClient.revokeSession({ token });
			setPendingTarget(null);
			if (error) {
				toast.error(getAuthErrorMessage(error));
				return;
			}
			toast.success(`Signed out ${deviceLabel}`);
			refreshSettings(["devices"]);
		});

	const handleRevokeOthers = () =>
		startTransition(async () => {
			setPendingTarget("others");
			const { error } = await authClient.revokeOtherSessions();
			setPendingTarget(null);
			if (error) {
				toast.error(getAuthErrorMessage(error));
				return;
			}
			toast.success("Signed out of all other devices");
			refreshSettings(["devices"]);
		});

	const isRevokingOthers = isPending && pendingTarget === "others";

	return (
		<SettingsGroup data-slot="active-sessions" {...props}>
			<SettingsGroupHeader
				title="Active sessions"
				description="Devices where you're signed in."
				action={
					<>
						<Button
							variant="ghost"
							size="icon"
							aria-label="Refresh devices"
							title="Refresh devices"
							disabled={isRefreshing}
							onClick={handleRefresh}
						>
							<RefreshCwIcon
								aria-hidden="true"
								data-spinning={isRefreshing}
								className="data-[spinning=true]:animate-spin"
							/>
						</Button>
						<Button
							type="button"
							variant="destructive"
							aria-busy={isRevokingOthers || undefined}
							disabled={isPending || otherSessions.length === 0}
							onClick={handleRevokeOthers}
						>
							{isRevokingOthers && <Spinner />}
							Sign out other devices
						</Button>
					</>
				}
			/>
			{currentSession && (
				<div className="flex flex-col gap-3">
					<SettingsListLabel>Current device</SettingsListLabel>
					<ul>
						<SessionRow session={currentSession} />
					</ul>
				</div>
			)}
			<div className="flex flex-col gap-3">
				<SettingsListLabel>Other devices</SettingsListLabel>
				{otherSessions.length > 0 ? (
					<ul className="flex flex-col gap-4">
						{otherSessions.map((session) => (
							<SessionRow
								key={session.id}
								session={session}
								onRevoke={handleRevoke}
								isRevoking={isPending && pendingTarget === session.token}
								isDisabled={isPending}
							/>
						))}
					</ul>
				) : (
					<p className="text-sm">No other devices.</p>
				)}
			</div>
		</SettingsGroup>
	);
};

export { ActiveSessions };
