"use client";

import { useTransition } from "react";
import { usePathname } from "next/navigation";
import { toast } from "sonner";
import { z } from "zod";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/utils/spinner";
import { cancelEmailChange } from "@/actions/email-change";
import { authClient } from "@/lib/auth/auth-client";
import { useRefreshAccountSettings } from "./account-settings-state";
import { AuthError, getAuthErrorMessage } from "./auth-error";
import { settingsHref } from "./auth-paths";
import { emailSchema, nameSchema } from "./schemas";
import { SettingsGroup, SettingsRow, useInlineEdit } from "./settings-layout";
import { useAuthForm } from "./use-auth-form";
import { useCooldown } from "./use-cooldown";

const nameFormSchema = z.object({ name: nameSchema });
const emailFormSchema = z.object({ email: emailSchema });

type InlineFieldFormProps = {
	form: ReturnType<typeof useAuthForm>;
	// the input's name, and its screen-reader label
	name: string;
	label: string;
	onCancel: () => void;
	inputProps: React.ComponentProps<typeof Input>;
};

// The input, Cancel and Save on one row, replacing a row's value while editing.
const InlineFieldForm = ({
	form,
	name,
	label,
	onCancel,
	inputProps,
}: InlineFieldFormProps) => (
	<form
		noValidate
		aria-busy={form.isPending || undefined}
		className="flex min-w-0 flex-1 flex-col gap-3"
		onSubmit={form.handleSubmit}
	>
		{/* errors drop below the input */}
		<div className="flex items-start gap-2">
			<Field
				data-invalid={Boolean(form.fieldErrors[name]) || undefined}
				className="min-w-0 flex-1"
			>
				<FieldLabel htmlFor={form.fieldId(name)} className="sr-only">
					{label}
				</FieldLabel>
				<Input
					autoFocus
					disabled={form.isPending}
					{...inputProps}
					{...form.getFieldProps(name)}
				/>
				<FieldError {...form.getErrorProps(name)} />
			</Field>
			<Button
				type="button"
				variant="ghost"
				disabled={form.isPending}
				onClick={onCancel}
			>
				Cancel
			</Button>
			<Button type="submit" disabled={form.isPending}>
				{form.isPending && <Spinner />}
				Save
			</Button>
		</div>
		<AuthError>{form.formError}</AuthError>
	</form>
);

const EditButton = (props: React.ComponentProps<typeof Button>) => (
	<Button type="button" variant="secondary" {...props}>
		Edit
	</Button>
);

type NameRowProps = { name: string };

const NameRow = ({ name }: NameRowProps) => {
	const refreshSettings = useRefreshAccountSettings();
	const { isEditing, startEditing, stopEditing, editButtonRef } =
		useInlineEdit();

	const form = useAuthForm({
		schema: nameFormSchema,
		onSubmit: async ({ name }) => {
			const { error } = await authClient.updateUser({ name });
			if (error) {
				form.setAuthError(error);
				return;
			}
			toast.success("Profile updated");
			stopEditing();
			refreshSettings(["profile"], { refreshPage: true });
		},
	});

	const handleCancel = () => {
		form.clearErrors();
		stopEditing();
	};

	return (
		<SettingsRow label="Name">
			{isEditing ? (
				<InlineFieldForm
					form={form}
					name="name"
					label="Name"
					onCancel={handleCancel}
					inputProps={{ autoComplete: "name", defaultValue: name }}
				/>
			) : (
				<>
					<span className="min-w-0 truncate text-sm text-muted-foreground">
						{name || "Not set"}
					</span>
					<EditButton
						ref={editButtonRef}
						aria-label="Edit name"
						onClick={startEditing}
					/>
				</>
			)}
		</SettingsRow>
	);
};

// seconds before the link can be sent again
const RESEND_COOLDOWN = 60;

// the settings tab the email links return to
const useProfileHref = () => settingsHref(usePathname(), "profile");

type PendingEmailRowProps = { pendingEmail: string };

// A requested address waiting for its link to be opened.
const PendingEmailRow = ({ pendingEmail }: PendingEmailRowProps) => {
	const callbackURL = useProfileHref();
	const refreshSettings = useRefreshAccountSettings();
	const cooldown = useCooldown(RESEND_COOLDOWN);
	const [isPending, startTransition] = useTransition();

	const handleResend = () =>
		startTransition(async () => {
			const { error } = await authClient.changeEmail({
				newEmail: pendingEmail,
				callbackURL,
			});
			if (error) {
				toast.error(getAuthErrorMessage(error));
				return;
			}
			cooldown.start();
			toast.success(`Sent a new link to ${pendingEmail}.`);
		});

	const handleCancel = () =>
		startTransition(async () => {
			await cancelEmailChange();
			toast.success("Email change cancelled");
			refreshSettings(["profile"]);
		});

	return (
		<SettingsRow
			label="New email"
			description="Open the link we sent to finish the change."
		>
			<span className="min-w-0 truncate text-sm text-muted-foreground">
				{pendingEmail}
			</span>
			<Badge variant="outline">Pending</Badge>
			<Button
				type="button"
				variant="ghost"
				disabled={isPending || cooldown.isCoolingDown}
				onClick={handleResend}
			>
				{cooldown.isCoolingDown
					? `Resend in ${cooldown.secondsLeft}s`
					: "Resend"}
			</Button>
			<Button
				type="button"
				variant="ghost"
				disabled={isPending}
				onClick={handleCancel}
			>
				Cancel
			</Button>
		</SettingsRow>
	);
};

type EmailRowProps = {
	email: string;
	emailVerified: boolean;
	// false when no mailer can send the confirmation link
	canChangeEmail: boolean;
	// an address waiting for its link to be opened
	pendingEmail: string | null;
};

/**
 * A verified address changes only after the link sent to the new one is
 * opened; an unverified one changes right away and the new one gets a
 * verification link. Either link returns to this tab.
 */
const EmailRow = ({
	email,
	emailVerified,
	canChangeEmail,
	pendingEmail,
}: EmailRowProps) => {
	const callbackURL = useProfileHref();
	const refreshSettings = useRefreshAccountSettings();
	const { isEditing, startEditing, stopEditing, editButtonRef } =
		useInlineEdit();

	const form = useAuthForm({
		schema: emailFormSchema,
		onSubmit: async ({ email: newEmail }, formElement) => {
			if (newEmail.toLowerCase() === email.toLowerCase()) {
				form.setFieldError("email", "This is already your email.", formElement);
				return;
			}
			const { error } = await authClient.changeEmail({
				newEmail,
				callbackURL,
			});
			if (error) {
				form.setAuthError(error);
				return;
			}
			toast.success(`Check ${newEmail} for a link to confirm it.`);
			stopEditing();
			refreshSettings(["profile"], { refreshPage: true });
		},
	});

	const handleCancel = () => {
		form.clearErrors();
		stopEditing();
	};

	return (
		<>
			<SettingsRow label="Email">
				{isEditing ? (
					<InlineFieldForm
						form={form}
						name="email"
						label="New email"
						onCancel={handleCancel}
						inputProps={{
							type: "email",
							autoComplete: "email",
							defaultValue: email,
						}}
					/>
				) : (
					<>
						<span className="min-w-0 truncate text-sm text-muted-foreground">
							{email}
						</span>
						{emailVerified ? (
							<Badge variant="secondary">Verified</Badge>
						) : (
							<Badge variant="outline">Unverified</Badge>
						)}
						{canChangeEmail && (
							<EditButton
								ref={editButtonRef}
								aria-label="Edit email"
								onClick={startEditing}
							/>
						)}
					</>
				)}
			</SettingsRow>
			{pendingEmail && <PendingEmailRow pendingEmail={pendingEmail} />}
		</>
	);
};

type ProfileFormProps = React.ComponentProps<typeof SettingsGroup> & {
	user: { name: string; email: string; emailVerified: boolean };
	canChangeEmail: boolean;
	pendingEmail: string | null;
};

// Name and email, each edited inline behind an Edit button.
const ProfileForm = ({
	user,
	canChangeEmail,
	pendingEmail,
	...props
}: ProfileFormProps) => (
	<SettingsGroup data-slot="profile-form" {...props}>
		<NameRow name={user.name} />
		<EmailRow
			email={user.email}
			emailVerified={user.emailVerified}
			canChangeEmail={canChangeEmail}
			pendingEmail={pendingEmail}
		/>
	</SettingsGroup>
);

export { ProfileForm };
