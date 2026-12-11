"use client";

import { useState } from "react";
import {
	KeyRoundIcon,
	MonitorSmartphoneIcon,
	Trash2Icon,
	UserIcon,
	type LucideIcon,
} from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { ACCOUNT_PANELS } from "./account-settings-panels";
import { useAccountSettings } from "./account-settings-state";
import { ACCOUNT_SECTIONS, type AccountSection } from "./auth-paths";

type SectionMeta = {
	label: string;
	description: string;
	Icon: LucideIcon;
	// red icon in the sidebar, for destructive sections
	isDestructive?: boolean;
};

const SECTION_META: Record<AccountSection, SectionMeta> = {
	profile: {
		label: "Profile",
		description: "Your name and picture.",
		Icon: UserIcon,
	},
	"sign-in": {
		label: "Password & sign-in",
		description: "Your password and the accounts you sign in with.",
		Icon: KeyRoundIcon,
	},
	devices: {
		label: "Devices",
		description: "Where you're signed in right now.",
		Icon: MonitorSmartphoneIcon,
	},
	delete: {
		label: "Delete account",
		description: "Permanently remove your account and its data.",
		Icon: Trash2Icon,
		isDestructive: true,
	},
};

type AccountSettingsShellProps = React.ComponentProps<"div"> & {
	activeSection: AccountSection;
};

/**
 * Sidebar + content layout of the settings dialog. A tab's panel mounts (and
 * fetches) the first time it is opened, then stays mounted while hidden so
 * unsaved input survives switching tabs.
 */
const AccountSettingsShell = ({
	activeSection,
	className,
	...props
}: AccountSettingsShellProps) => {
	const { openSettings } = useAccountSettings();
	const [openedSections, setOpenedSections] = useState([activeSection]);
	// render-time update (no effect): remember each tab once it's been opened
	if (!openedSections.includes(activeSection)) {
		setOpenedSections([...openedSections, activeSection]);
	}
	const { label: activeLabel, Icon: ActiveIcon } = SECTION_META[activeSection];

	return (
		<div
			data-slot="account-settings"
			className={cn("flex min-h-0 flex-col md:flex-row", className)}
			{...props}
		>
			<aside className="flex shrink-0 flex-col gap-3 border-b px-4 pt-4 pb-3 md:w-64 md:gap-6 md:border-r md:border-b-0 md:px-4 md:py-6">
				<p className="pr-12 text-3xl leading-none font-semibold tracking-tight md:px-3 md:pr-3">
					Settings
				</p>
				<nav
					aria-label="Account settings"
					className="-mx-4 flex [scrollbar-width:none] gap-1 overflow-x-auto px-4 md:mx-0 md:flex-col md:overflow-visible md:px-0"
				>
					{ACCOUNT_SECTIONS.map((section) => {
						const { label, Icon, isDestructive } = SECTION_META[section];
						const isActive = section === activeSection;
						const handleClick = () => openSettings(section);
						return (
							<button
								key={section}
								type="button"
								aria-current={isActive ? "page" : undefined}
								data-active={isActive}
								data-destructive={isDestructive}
								onClick={handleClick}
								className="flex shrink-0 items-center gap-3 rounded-lg px-3 py-2.5 text-[0.9375rem] font-medium whitespace-nowrap text-foreground/80 outline-none hover:bg-muted/60 hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 data-[active=true]:bg-muted data-[active=true]:text-foreground [&[data-destructive=true]>svg]:text-destructive"
							>
								<Icon aria-hidden="true" className="size-[1.125rem]" />
								{label}
							</button>
						);
					})}
				</nav>
			</aside>
			<div className="flex min-h-0 min-w-0 flex-1 flex-col">
				{/* the dialog's close button sits at the right end of this bar */}
				<div className="hidden h-16 shrink-0 items-center gap-2.5 border-b px-6 pr-16 font-medium text-foreground/80 md:flex">
					<ActiveIcon aria-hidden="true" className="size-4" />
					{activeLabel}
				</div>
				<ScrollArea className="min-h-0 flex-1">
					<div className="p-4 md:px-16 md:py-10">
						{openedSections.map((section) => {
							const { label, description } = SECTION_META[section];
							const Panel = ACCOUNT_PANELS[section];
							return (
								<section
									key={section}
									aria-labelledby={`account-section-${section}`}
									hidden={section !== activeSection}
									className="flex max-w-3xl flex-col gap-8"
								>
									<header className="flex flex-col gap-1">
										{/* the bar above shows the visible title */}
										<h2 id={`account-section-${section}`} className="sr-only">
											{label}
										</h2>
										<p className="text-sm text-muted-foreground">
											{description}
										</p>
									</header>
									{/* a divider between the tab's groups */}
									<div className="flex flex-col divide-y *:py-8 *:first:pt-0 *:last:pb-0">
										<Panel />
									</div>
								</section>
							);
						})}
					</div>
				</ScrollArea>
			</div>
		</div>
	);
};

export { AccountSettingsShell };
