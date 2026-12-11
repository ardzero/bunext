import { HomeIcon } from "lucide-react";
import type { Metadata } from "next";
import { UserButton } from "@/components/auth/user-button";
import { Badge } from "@/components/ui/badge";
import {
	Card,
	CardAction,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import { parseRoles } from "@/lib/auth/roles";
import { requireSession } from "@/lib/auth/session";
import { PageLink } from "../page-link";

export const metadata: Metadata = { title: "Dashboard" };

// Placeholder: replace with your product.
const DashboardPage = async () => {
	const { user } = await requireSession();

	return (
		<>
			<PageLink href="/">
				<HomeIcon aria-hidden="true" />
				Go home
			</PageLink>
			<Card className="w-full">
				<CardHeader>
					<CardTitle>Session</CardTitle>
					<CardDescription>
						Read on the server with requireSession().
					</CardDescription>
					<CardAction>
						<UserButton />
					</CardAction>
				</CardHeader>
				<CardContent>
					<dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 text-sm">
						<dt className="text-muted-foreground">Email</dt>
						<dd className="truncate">{user.email}</dd>
						<dt className="text-muted-foreground">Role</dt>
						<dd className="flex flex-wrap gap-1">
							{parseRoles(user.role).map((role) => (
								<Badge key={role} variant="secondary">
									{role}
								</Badge>
							))}
						</dd>
						<dt className="text-muted-foreground">Verified</dt>
						<dd>{user.emailVerified ? "Yes" : "No"}</dd>
					</dl>
				</CardContent>
			</Card>
		</>
	);
};

export default DashboardPage;
