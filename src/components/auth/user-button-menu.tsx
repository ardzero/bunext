"use client";

import {
	LayoutDashboardIcon,
	ShieldIcon,
	SettingsIcon,
	LogOutIcon,
} from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuGroup,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { Role } from "@/lib/auth/roles";
import { cn } from "@/lib/utils";
import { useAccountSettings } from "./account-settings-state";
import { SignOutButton } from "./sign-out-button";
import { UserAvatar } from "./user-avatar";

type UserButtonMenuProps = React.ComponentProps<typeof Button> & {
	user: { name: string; email: string; image?: string | null };
	roles: Role[];
	isAdmin: boolean;
};

// keep the menu open while signing out so the pending state stays visible
const handleSignOutSelect = (event: Event) => event.preventDefault();

// Avatar trigger with the account menu: Dashboard, Settings (opens the settings dialog),
// Admin and Sign out.
const UserButtonMenu = ({
	user,
	roles,
	isAdmin,
	className,
	...props
}: UserButtonMenuProps) => {
	const { openSettings } = useAccountSettings();
	const handleSettingsSelect = () => void openSettings();

	return (
		<DropdownMenu>
			<DropdownMenuTrigger asChild>
				<Button
					variant="ghost"
					size="icon-lg"
					data-slot="user-button"
					// the settings dialog returns focus here when it closes
					data-account-menu-trigger
					aria-label={`Account menu for ${user.name || user.email}`}
					className={cn("rounded-full", className)}
					{...props}
				>
					<UserAvatar user={user} />
				</Button>
			</DropdownMenuTrigger>
			<DropdownMenuContent
				align="end"
				className="w-64 max-w-[calc(100vw-2rem)]"
			>
				<DropdownMenuLabel className="flex items-center gap-2 py-2 text-foreground">
					<UserAvatar user={user} />
					<div className="flex min-w-0 flex-1 flex-col">
						<span className="truncate text-sm font-medium">
							{user.name || user.email}
						</span>
						<span className="truncate text-xs font-normal text-muted-foreground">
							{user.email}
						</span>
					</div>
					{roles.map((role) => (
						<Badge
							key={role}
							variant={role === "admin" ? "default" : "secondary"}
						>
							{role}
						</Badge>
					))}
				</DropdownMenuLabel>
				<DropdownMenuSeparator />
				<DropdownMenuGroup>
					<DropdownMenuItem asChild>
						<Link href="/dashboard">
							<LayoutDashboardIcon aria-hidden="true" />
							Dashboard
						</Link>
					</DropdownMenuItem>
					<DropdownMenuItem onSelect={handleSettingsSelect}>
						<SettingsIcon aria-hidden="true" />
						Settings
					</DropdownMenuItem>
					{isAdmin && (
						<DropdownMenuItem asChild>
							<Link href="/admin">
								<ShieldIcon aria-hidden="true" />
								Admin
							</Link>
						</DropdownMenuItem>
					)}
				</DropdownMenuGroup>
				<DropdownMenuSeparator />
				<SignOutButton asChild>
					<DropdownMenuItem onSelect={handleSignOutSelect}>
						<LogOutIcon aria-hidden="true" />
						Sign out
					</DropdownMenuItem>
				</SignOutButton>
			</DropdownMenuContent>
		</DropdownMenu>
	);
};

export { UserButtonMenu };
