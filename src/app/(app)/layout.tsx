import { requireSession } from "@/lib/auth/session";

// Signed-in area: one centered column, no header. Every page below still calls
// requireSession()/requireRole() itself, because layouts don't re-render on
// client navigation.
const AppLayout = async ({ children }: { children: React.ReactNode }) => {
	await requireSession();

	return (
		<div className="flex min-h-svh w-full flex-col items-center justify-center px-4 py-10">
			<div className="flex w-full max-w-3xl flex-col items-center gap-6">
				{children}
			</div>
		</div>
	);
};

export default AppLayout;
