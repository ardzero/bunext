"use client";

import { toast } from "sonner";
import { z } from "zod";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/utils/spinner";
import { authClient } from "@/lib/auth/auth-client";
import { useRefreshAccountSettings } from "./account-settings-state";
import { AuthError } from "./auth-error";
import { nameSchema } from "./schemas";
import { SettingsGroup, SettingsRow, useInlineEdit } from "./settings-layout";
import { useAuthForm } from "./use-auth-form";

const profileSchema = z.object({
	name: nameSchema,
});

type ProfileFormProps = React.ComponentProps<typeof SettingsGroup> & {
	user: { name: string; email: string; emailVerified: boolean };
};

// Name (edited inline behind an Edit button) and the read-only email.
const ProfileForm = ({ user, ...props }: ProfileFormProps) => {
	const refreshSettings = useRefreshAccountSettings();
	const { isEditing, startEditing, stopEditing, editButtonRef } =
		useInlineEdit();

	const form = useAuthForm({
		schema: profileSchema,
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
		<SettingsGroup data-slot="profile-form" {...props}>
			<SettingsRow label="Name">
				{!isEditing && (
					<>
						<span className="min-w-0 truncate text-sm text-muted-foreground">
							{user.name || "Not set"}
						</span>
						<Button
							ref={editButtonRef}
							type="button"
							variant="secondary"
							aria-label="Edit name"
							onClick={startEditing}
						>
							Edit
						</Button>
					</>
				)}
				{isEditing && (
					<form
						noValidate
						aria-busy={form.isPending || undefined}
						className="flex min-w-0 flex-1 flex-col gap-3"
						onSubmit={form.handleSubmit}
					>
						{/* input and actions share one row; errors drop below the input */}
						<div className="flex items-start gap-2">
							<Field
								data-invalid={Boolean(form.fieldErrors.name) || undefined}
								className="min-w-0 flex-1"
							>
								<FieldLabel htmlFor={form.fieldId("name")} className="sr-only">
									Name
								</FieldLabel>
								<Input
									autoComplete="name"
									autoFocus
									defaultValue={user.name}
									disabled={form.isPending}
									{...form.getFieldProps("name")}
								/>
								<FieldError {...form.getErrorProps("name")} />
							</Field>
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
								Save
							</Button>
						</div>
						<AuthError>{form.formError}</AuthError>
					</form>
				)}
			</SettingsRow>
			<SettingsRow label="Email">
				<span className="min-w-0 truncate text-sm text-muted-foreground">
					{user.email}
				</span>
				{user.emailVerified ? (
					<Badge variant="secondary">Verified</Badge>
				) : (
					<Badge variant="outline">Unverified</Badge>
				)}
			</SettingsRow>
		</SettingsGroup>
	);
};

export { ProfileForm };
