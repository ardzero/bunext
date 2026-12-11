"use client";

import { usePathname } from "next/navigation";
import { AuthError, getAuthErrorMessage } from "./auth-error";
import { type AccountSection, settingsHref, signInHref } from "./auth-paths";
import { SignOutButton } from "./sign-out-button";

type SignInAgainProps = {
	// the settings tab to come back to after signing in
	section: AccountSection;
};

// Shown when an action needs a fresh session (SESSION_NOT_FRESH): signs out,
// then returns to this page with the settings tab open after signing in.
const SignInAgain = ({ section }: SignInAgainProps) => {
	const pathname = usePathname();

	return (
		<AuthError>
			{getAuthErrorMessage("SESSION_NOT_FRESH")}{" "}
			<SignOutButton
				variant="link"
				redirectTo={signInHref(settingsHref(pathname, section))}
				className="h-auto p-0 text-sm text-destructive underline"
			>
				Sign in again
			</SignOutButton>
		</AuthError>
	);
};

export { SignInAgain };
