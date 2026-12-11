import { useRef, useState } from "react";
import { cn } from "@/lib/utils";

// Building blocks for the settings dialog: flat groups and label/value rows
// instead of cards. The dialog shell puts a divider between a tab's groups.

const SettingsGroup = ({
	className,
	...props
}: React.ComponentProps<"section">) => (
	<section
		data-slot="settings-group"
		className={cn("flex flex-col gap-5", className)}
		{...props}
	/>
);

type SettingsGroupHeaderProps = Omit<React.ComponentProps<"div">, "title"> & {
	title: React.ReactNode;
	description?: React.ReactNode;
	// buttons shown on the right, e.g. "Sign out other devices"
	action?: React.ReactNode;
};

const SettingsGroupHeader = ({
	title,
	description,
	action,
	className,
	...props
}: SettingsGroupHeaderProps) => (
	<div
		data-slot="settings-group-header"
		className={cn(
			"flex flex-wrap items-start justify-between gap-3",
			className,
		)}
		{...props}
	>
		<div className="flex min-w-0 flex-col gap-1">
			<h3 className="text-lg font-semibold tracking-tight">{title}</h3>
			{description && (
				<p className="text-sm text-muted-foreground">{description}</p>
			)}
		</div>
		{action && <div className="flex shrink-0 items-center gap-2">{action}</div>}
	</div>
);

type SettingsRowProps = Omit<React.ComponentProps<"div">, "title"> & {
	label: React.ReactNode;
	description?: React.ReactNode;
};

// label (and description) on the left; `children` (a value, a button) on the right
const SettingsRow = ({
	label,
	description,
	children,
	className,
	...props
}: SettingsRowProps) => (
	<div
		data-slot="settings-row"
		className={cn(
			"flex flex-wrap items-center justify-between gap-x-6 gap-y-2",
			className,
		)}
		{...props}
	>
		<div className="flex min-w-0 flex-col gap-1">
			<span className="font-semibold">{label}</span>
			{description && (
				<span className="text-sm text-muted-foreground">{description}</span>
			)}
		</div>
		{children && (
			// grows so an inline edit form can fill the row; content stays right-aligned
			<div className="flex min-w-0 grow items-center justify-end gap-3">
				{children}
			</div>
		)}
	</div>
);

// small muted label above a list, e.g. "Current device"
const SettingsListLabel = ({
	className,
	...props
}: React.ComponentProps<"p">) => (
	<p
		data-slot="settings-list-label"
		className={cn("text-sm text-muted-foreground", className)}
		{...props}
	/>
);

/**
 * Open/close state for a row whose form is hidden behind an Edit button.
 * Put `editButtonRef` on that button: focus returns to it when editing stops.
 */
const useInlineEdit = () => {
	const [isEditing, setIsEditing] = useState(false);
	const editButtonRef = useRef<HTMLButtonElement>(null);

	const startEditing = () => setIsEditing(true);
	const stopEditing = () => {
		setIsEditing(false);
		// the button mounts again on the next frame
		requestAnimationFrame(() => editButtonRef.current?.focus());
	};

	return { isEditing, startEditing, stopEditing, editButtonRef };
};

export {
	SettingsGroup,
	SettingsGroupHeader,
	SettingsListLabel,
	SettingsRow,
	useInlineEdit,
};
