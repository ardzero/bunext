"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import {
	Field,
	FieldDescription,
	FieldError,
	FieldGroup,
	FieldLabel,
	FieldSeparator,
} from "@/components/ui/field";
import { Spinner } from "@/components/utils/spinner";
import { setPassword } from "@/actions/password";
import { authClient } from "@/lib/auth/auth-client";
import { useRefreshAccountSettings } from "./account-settings-state";
import { AuthError, getAuthErrorMessage } from "./auth-error";
import { settingsHref, signInHref } from "./auth-paths";
import { PasswordInput } from "./password-input";
import { PASSWORD_MIN_LENGTH, passwordSchema } from "./schemas";
import { SettingsGroup, SettingsRow, useInlineEdit } from "./settings-layout";
import { SignOutButton } from "./sign-out-button";
import { useAuthForm } from "./use-auth-form";

const changePasswordSchema = z
	.object({
		currentPassword: z.string().min(1, "Enter your current password."),
		newPassword: passwordSchema,
		confirmPassword: z.string(),
	})
	.refine((values) => values.newPassword === values.confirmPassword, {
		message: "Passwords don't match.",
		path: ["confirmPassword"],
	});

type ChangePasswordFormProps = React.ComponentProps<typeof SettingsGroup>;

// Password row with the change form behind an Edit button.
const ChangePasswordForm = (props: ChangePasswordFormProps) => {
	const refreshSettings = useRefreshAccountSettings();
	const { isEditing, startEditing, stopEditing, editButtonRef } =
		useInlineEdit();

	const form = useAuthForm({
		schema: changePasswordSchema,
		onSubmit: async ({ currentPassword, newPassword }, formElement) => {
			const { error } = await authClient.changePassword({
				currentPassword,
				newPassword,
				revokeOtherSessions: true,
			});

			if (error?.code === "INVALID_PASSWORD") {
				form.setFieldError(
					"currentPassword",
					getAuthErrorMessage(error),
					formElement,
				);
				return;
			}
			if (error) {
				form.setAuthError(error);
				return;
			}

			toast.success("Password changed. Other sessions were signed out.");
			formElement.reset();
			stopEditing();
			// other devices were signed out
			refreshSettings(["devices"]);
		},
	});

	const handleCancel = () => {
		form.clearErrors();
		stopEditing();
	};

	return (
		<SettingsGroup data-slot="change-password-form" {...props}>
			<SettingsRow
				label="Password"
				description="Changing it signs you out of other devices."
			>
				{!isEditing && (
					<>
						<span aria-hidden="true" className="text-sm tracking-widest">
							••••••••
						</span>
						<Button
							ref={editButtonRef}
							type="button"
							variant="secondary"
							aria-label="Change password"
							onClick={startEditing}
						>
							Edit
						</Button>
					</>
				)}
			</SettingsRow>
			{isEditing && (
				<form
					noValidate
					aria-busy={form.isPending || undefined}
					className="flex flex-col gap-4"
					onSubmit={form.handleSubmit}
				>
					<FieldGroup className="gap-4">
						<Field
							data-invalid={
								Boolean(form.fieldErrors.currentPassword) || undefined
							}
						>
							<FieldLabel htmlFor={form.fieldId("currentPassword")}>
								Current password
							</FieldLabel>
							<PasswordInput
								autoComplete="current-password"
								autoFocus
								disabled={form.isPending}
								{...form.getFieldProps("currentPassword")}
							/>
							<FieldError {...form.getErrorProps("currentPassword")} />
						</Field>
						<FieldSeparator />
						<Field
							data-invalid={Boolean(form.fieldErrors.newPassword) || undefined}
						>
							<FieldLabel htmlFor={form.fieldId("newPassword")}>
								New password
							</FieldLabel>
							<PasswordInput
								autoComplete="new-password"
								disabled={form.isPending}
								{...form.getFieldProps("newPassword")}
							/>
							{form.fieldErrors.newPassword ? (
								<FieldError {...form.getErrorProps("newPassword")} />
							) : (
								<FieldDescription>
									At least {PASSWORD_MIN_LENGTH} characters.
								</FieldDescription>
							)}
						</Field>
						<Field
							data-invalid={
								Boolean(form.fieldErrors.confirmPassword) || undefined
							}
						>
							<FieldLabel htmlFor={form.fieldId("confirmPassword")}>
								Confirm new password
							</FieldLabel>
							<PasswordInput
								autoComplete="new-password"
								disabled={form.isPending}
								{...form.getFieldProps("confirmPassword")}
							/>
							<FieldError {...form.getErrorProps("confirmPassword")} />
						</Field>
					</FieldGroup>
					<AuthError>{form.formError}</AuthError>
					<div className="flex justify-end gap-2">
						<Button
							type="button"
							variant="ghost"
							disabled={form.isPending}
							onClick={handleCancel}
						>
							Cancel
						</Button>
						<Button type="submit" disabled={form.isPending}>
							{form.isPending && <Spinner />}
							Change password
						</Button>
					</div>
				</form>
			)}
		</SettingsGroup>
	);
};

const setPasswordSchema = z
	.object({
		newPassword: passwordSchema,
		confirmPassword: z.string(),
	})
	.refine((values) => values.newPassword === values.confirmPassword, {
		message: "Passwords don't match.",
		path: ["confirmPassword"],
	});

type SetPasswordFormProps = React.ComponentProps<typeof SettingsGroup>;

// For accounts that sign in with a provider or an email link only.
const SetPasswordForm = (props: SetPasswordFormProps) => {
	const refreshSettings = useRefreshAccountSettings();
	// where the user comes back to after signing in again
	const pathname = usePathname();
	const { isEditing, startEditing, stopEditing, editButtonRef } =
		useInlineEdit();
	// the session is too old to add a password; signing in again makes a fresh one
	const [needsSignIn, setNeedsSignIn] = useState(false);

	const form = useAuthForm({
		schema: setPasswordSchema,
		onSubmit: async ({ newPassword }, formElement) => {
			const { error } = await setPassword(newPassword);
			setNeedsSignIn(error === "SESSION_NOT_FRESH");
			if (error) {
				form.setAuthError(error);
				return;
			}

			toast.success("Password set. You can now sign in with it.");
			formElement.reset();
			stopEditing();
			refreshSettings(["sign-in"]);
		},
	});

	const formId = form.fieldId("form");

	const handleCancel = () => {
		setNeedsSignIn(false);
		form.clearErrors();
		stopEditing();
	};

	return (
		<SettingsGroup data-slot="set-password-form" {...props}>
			<SettingsRow
				label="Password"
				description="Set one to sign in with your email and password too."
			>
				{!isEditing && (
					<>
						<span className="text-sm text-muted-foreground">Not set</span>
						<Button
							ref={editButtonRef}
							type="button"
							variant="secondary"
							aria-expanded={false}
							aria-controls={formId}
							onClick={startEditing}
						>
							Set password
						</Button>
					</>
				)}
			</SettingsRow>
			{isEditing && (
				<form
					id={formId}
					noValidate
					aria-busy={form.isPending || undefined}
					className="flex flex-col gap-4"
					onSubmit={form.handleSubmit}
				>
					<FieldGroup className="gap-4">
						<Field
							data-invalid={Boolean(form.fieldErrors.newPassword) || undefined}
						>
							<FieldLabel htmlFor={form.fieldId("newPassword")}>
								New password
							</FieldLabel>
							<PasswordInput
								autoComplete="new-password"
								autoFocus
								disabled={form.isPending}
								{...form.getFieldProps("newPassword")}
							/>
							{form.fieldErrors.newPassword ? (
								<FieldError {...form.getErrorProps("newPassword")} />
							) : (
								<FieldDescription>
									At least {PASSWORD_MIN_LENGTH} characters.
								</FieldDescription>
							)}
						</Field>
						<Field
							data-invalid={
								Boolean(form.fieldErrors.confirmPassword) || undefined
							}
						>
							<FieldLabel htmlFor={form.fieldId("confirmPassword")}>
								Confirm password
							</FieldLabel>
							<PasswordInput
								autoComplete="new-password"
								disabled={form.isPending}
								{...form.getFieldProps("confirmPassword")}
							/>
							<FieldError {...form.getErrorProps("confirmPassword")} />
						</Field>
					</FieldGroup>
					{form.formError && (
						<AuthError>
							{form.formError}
							{needsSignIn && (
								<>
									{" "}
									<SignOutButton
										variant="link"
										redirectTo={signInHref(settingsHref(pathname, "sign-in"))}
										className="h-auto p-0 text-sm text-destructive underline"
									>
										Sign in again
									</SignOutButton>
								</>
							)}
						</AuthError>
					)}
					<div className="flex justify-end gap-2">
						<Button
							type="button"
							variant="ghost"
							disabled={form.isPending}
							onClick={handleCancel}
						>
							Cancel
						</Button>
						<Button type="submit" disabled={form.isPending}>
							{form.isPending && <Spinner />}
							Set password
						</Button>
					</div>
				</form>
			)}
		</SettingsGroup>
	);
};

export { ChangePasswordForm, SetPasswordForm };
