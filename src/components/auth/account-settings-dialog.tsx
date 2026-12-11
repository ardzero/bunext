"use client";

import { useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { XIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogClose,
	DialogContent,
	DialogDescription,
	DialogTitle,
} from "@/components/ui/dialog";
import { useAccountSettings } from "./account-settings-state";
import { AccountSettingsShell } from "./account-settings-shell";

/**
 * Account settings dialog, open while the URL has `?settings=<section>`.
 * Render once in the signed-in layout; open it with useAccountSettings().
 * Full screen on mobile, a centered panel from `md` up.
 */
const AccountSettingsDialog = () => {
	// lives as long as the layout, so fetched tabs stay cached between opens.
	// One retry for blips; no refetch on window focus (each read is a server
	// call, and Devices has its own refresh button).
	const [queryClient] = useState(
		() =>
			new QueryClient({
				defaultOptions: {
					queries: { retry: 1, refetchOnWindowFocus: false },
				},
			}),
	);
	const { activeSection, closeSettings } = useAccountSettings();
	// keep showing the last tab while the close animation runs
	const [shownSection, setShownSection] = useState(activeSection);
	if (activeSection && activeSection !== shownSection) {
		setShownSection(activeSection);
	}

	const handleOpenChange = (isOpen: boolean) => {
		if (isOpen) return;
		void closeSettings();
	};

	// opened from the URL, not a DialogTrigger, so Radix has nowhere to return
	// focus on close; send it back to the account menu that opens settings
	const handleCloseAutoFocus = (event: Event) => {
		const accountMenu = document.querySelector<HTMLElement>(
			"[data-account-menu-trigger]",
		);
		if (!accountMenu) return;
		event.preventDefault();
		accountMenu.focus();
	};

	return (
		<QueryClientProvider client={queryClient}>
			<Dialog open={activeSection !== null} onOpenChange={handleOpenChange}>
				<DialogContent
					showCloseButton={false}
					onCloseAutoFocus={handleCloseAutoFocus}
					className="flex h-svh max-w-full flex-col gap-0 overflow-hidden rounded-none p-0 sm:max-w-full md:h-[min(85svh,38rem)] md:max-w-5xl md:rounded-xl"
				>
					<DialogTitle className="sr-only">Account settings</DialogTitle>
					<DialogDescription className="sr-only">
						Manage your profile, sign-in methods and devices.
					</DialogDescription>
					{shownSection && (
						<AccountSettingsShell
							activeSection={shownSection}
							className="min-h-0 flex-1"
						/>
					)}
					<DialogClose asChild>
						<Button
							variant="ghost"
							size="icon"
							aria-label="Close settings"
							// centered in the shell's 4rem header bar from `md` up
							className="absolute top-3 right-3 md:top-4 md:right-4"
						>
							<XIcon aria-hidden="true" />
						</Button>
					</DialogClose>
				</DialogContent>
			</Dialog>
		</QueryClientProvider>
	);
};

export { AccountSettingsDialog };
