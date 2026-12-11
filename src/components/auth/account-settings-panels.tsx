"use client";

import { useQuery, type UseQueryResult } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { ActiveSessions } from "./active-sessions";
import {
	deviceSettingsQuery,
	profileSettingsQuery,
	signInSettingsQuery,
	useAccountSettings,
} from "./account-settings-state";
import { SectionSkeleton } from "./account-settings-skeletons";
import type { AccountSection } from "./auth-paths";
import { ChangePasswordForm, SetPasswordForm } from "./change-password-form";
import { ConnectedAccounts } from "./connected-accounts";
import { DeleteAccount } from "./delete-account";
import { ProfileForm } from "./profile-form";
import { ProfilePicture } from "./profile-picture";
import { SignInAgain } from "./sign-in-again";

type QueryPanelProps<TData> = {
	// picks the loading skeleton
	section: AccountSection;
	query: UseQueryResult<TData>;
	children: (data: TData) => React.ReactNode;
};

// loading and error states shared by every tab
const QueryPanel = <TData,>({
	section,
	query,
	children,
}: QueryPanelProps<TData>) => {
	const handleRetry = () => void query.refetch();

	if (query.isPending) return <SectionSkeleton section={section} />;
	// a failed refetch keeps the last data, so only show the error when there is none
	if (query.data === undefined) {
		return (
			<div
				role="alert"
				className="flex flex-col items-start gap-3 rounded-xl border p-4 text-sm text-muted-foreground"
			>
				Couldn&apos;t load these settings.
				<Button variant="outline" size="sm" onClick={handleRetry}>
					Try again
				</Button>
			</div>
		);
	}
	return children(query.data);
};

const ProfilePanel = () => (
	<QueryPanel section="profile" query={useQuery(profileSettingsQuery)}>
		{({ user, canChangeEmail, pendingEmail, providers, avatars }) => (
			<>
				<ProfileForm
					user={user}
					canChangeEmail={canChangeEmail}
					pendingEmail={pendingEmail}
				/>
				<ProfilePicture user={user} providers={providers} avatars={avatars} />
			</>
		)}
	</QueryPanel>
);

const SignInPanel = () => {
	const { linkError } = useAccountSettings();
	return (
		<QueryPanel section="sign-in" query={useQuery(signInSettingsQuery)}>
			{({ hasPassword, providers, accounts }) => (
				<>
					{hasPassword ? <ChangePasswordForm /> : <SetPasswordForm />}
					<ConnectedAccounts
						providers={providers}
						accounts={accounts}
						error={linkError}
					/>
				</>
			)}
		</QueryPanel>
	);
};

const DevicesPanel = () => (
	<QueryPanel section="devices" query={useQuery(deviceSettingsQuery)}>
		{(data) =>
			data.needsSignIn ? (
				<SignInAgain section="devices" />
			) : (
				<ActiveSessions
					sessions={data.sessions}
					currentSessionId={data.currentSessionId}
				/>
			)
		}
	</QueryPanel>
);

// shares the sign-in query: it only needs to know whether a password is set
const DeletePanel = () => (
	<QueryPanel section="delete" query={useQuery(signInSettingsQuery)}>
		{({ hasPassword }) => <DeleteAccount hasPassword={hasPassword} />}
	</QueryPanel>
);

export const ACCOUNT_PANELS: Record<AccountSection, React.ComponentType> = {
	profile: ProfilePanel,
	"sign-in": SignInPanel,
	devices: DevicesPanel,
	delete: DeletePanel,
};
