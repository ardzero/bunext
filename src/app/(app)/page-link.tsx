import Link from "next/link";
import { cn } from "@/lib/utils";

// Small uppercase link shown above a page's content, e.g. "Go home".
// An optional leading icon is sized to match the text.
const PageLink = ({
	className,
	...props
}: React.ComponentProps<typeof Link>) => (
	<Link
		data-slot="page-link"
		className={cn(
			"inline-flex items-center gap-1.5 rounded-sm font-clash text-sm font-semibold tracking-wide uppercase outline-none hover:text-muted-foreground focus-visible:ring-3 focus-visible:ring-ring/50 [&_svg]:size-4 [&_svg]:shrink-0",
			className,
		)}
		{...props}
	/>
);

export { PageLink };
