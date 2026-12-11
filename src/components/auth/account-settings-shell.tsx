"use client";

import { useState } from "react";
import {
	KeyRoundIcon,
	MonitorSmartphoneIcon,
	Trash2Icon,
	UserIcon,
	type LucideIcon,
} from "lucide-react";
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
			<aside className="flex shrink-0 flex-col gap-3 border-b px-4 pt-4 pb-3 md:w-60 md:gap-5 md:border-r md:border-b-0 md:p-5">
				<p className="pr-12 font-clash text-2xl leading-none font-semibold uppercase md:pr-0">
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
								className="flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2 text-sm whitespace-nowrap text-muted-foreground ring-1 ring-transparent outline-none hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 data-[active=true]:bg-primary/15 data-[active=true]:text-foreground data-[active=true]:ring-primary [&[data-destructive=true]>svg]:text-destructive"
							>
								<Icon aria-hidden="true" className="size-4" />
								{label}
							</button>
						);
					})}
				</nav>
			</aside>
			<div className="flex min-h-0 min-w-0 flex-1 flex-col">
				<div className="hidden h-16 shrink-0 items-center gap-2 border-b px-6 text-sm text-muted-foreground md:flex">
					<ActiveIcon aria-hidden="true" className="size-4" />
					{activeLabel}
				</div>
				<div className="min-h-0 flex-1 overflow-y-auto p-4 md:px-12 md:py-10">
					{openedSections.map((section) => {
						const { label, description } = SECTION_META[section];
						const Panel = ACCOUNT_PANELS[section];
						return (
							<section
								key={section}
								aria-labelledby={`account-section-${section}`}
								hidden={section !== activeSection}
								className="flex max-w-2xl flex-col gap-6"
							>
								<header className="flex flex-col gap-2">
									<h2
										id={`account-section-${section}`}
										className="font-clash text-4xl leading-[.85] font-semibold uppercase md:text-5xl"
									>
										{label}
									</h2>
									<p className="text-sm text-muted-foreground">{description}</p>
								</header>
								<Panel />
							</section>
						);
					})}
				</div>
			</div>
		</div>
	);
};

export { AccountSettingsShell };
