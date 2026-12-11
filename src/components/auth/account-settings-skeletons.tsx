import {
	Card,
	CardContent,
	CardFooter,
	CardHeader,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import type { AccountSection } from "./auth-paths";

// Loading placeholders for the settings tabs. Built from the real Card parts so
// spacing matches the loaded cards and nothing jumps when the data arrives.

type CardSkeletonProps = {
	children: React.ReactNode;
	// a right-aligned button placeholder, like the Save / Delete footers
	hasFooter?: boolean;
};

const CardSkeleton = ({ children, hasFooter = false }: CardSkeletonProps) => (
	<Card>
		<CardHeader>
			<Skeleton className="h-4 w-32" />
			<Skeleton className="h-3.5 w-full max-w-64" />
		</CardHeader>
		<CardContent className="flex flex-col gap-4">{children}</CardContent>
		{hasFooter && (
			<CardFooter className="justify-end">
				<Skeleton className="h-8 w-16" />
			</CardFooter>
		)}
	</Card>
);

// label + input
const FieldSkeleton = () => (
	<div className="flex flex-col gap-2">
		<Skeleton className="h-3.5 w-20" />
		<Skeleton className="h-9 w-full" />
	</div>
);

type RowsSkeletonProps = {
	count: number;
	// round for avatars, square for provider and device icons
	isRound?: boolean;
};

// icon + two lines of text + an action button, like the provider and device lists
const RowsSkeleton = ({ count, isRound = false }: RowsSkeletonProps) => (
	<div className="flex flex-col divide-y">
		{Array.from({ length: count }, (_, index) => (
			<div
				key={index}
				className="flex items-center gap-3 py-3 first:pt-0 last:pb-0"
			>
				<Skeleton
					data-round={isRound}
					className="size-9 shrink-0 data-[round=true]:rounded-full"
				/>
				<div className="flex min-w-0 flex-1 flex-col gap-1.5">
					<Skeleton className="h-3.5 w-28" />
					<Skeleton className="h-3 w-20" />
				</div>
				<Skeleton className="h-8 w-20 shrink-0" />
			</div>
		))}
	</div>
);

const TextSkeleton = () => (
	<div className="flex flex-col gap-2">
		<Skeleton className="h-3.5 w-full" />
		<Skeleton className="h-3.5 w-3/4" />
	</div>
);

const SECTION_SKELETONS: Record<AccountSection, React.ReactNode> = {
	profile: (
		<>
			<CardSkeleton hasFooter>
				<FieldSkeleton />
				<div className="flex flex-col gap-2">
					<Skeleton className="h-3.5 w-12" />
					<Skeleton className="h-3.5 w-48" />
				</div>
			</CardSkeleton>
			<CardSkeleton>
				<RowsSkeleton count={2} isRound />
			</CardSkeleton>
		</>
	),
	"sign-in": (
		<>
			<CardSkeleton hasFooter>
				<FieldSkeleton />
				<FieldSkeleton />
				<FieldSkeleton />
			</CardSkeleton>
			<CardSkeleton>
				<RowsSkeleton count={2} />
			</CardSkeleton>
		</>
	),
	devices: (
		<CardSkeleton>
			<RowsSkeleton count={3} />
		</CardSkeleton>
	),
	delete: (
		<CardSkeleton hasFooter>
			<TextSkeleton />
		</CardSkeleton>
	),
};

// skeleton cards shaped like the given tab, announced once to screen readers
const SectionSkeleton = ({ section }: { section: AccountSection }) => (
	<div role="status" className="flex flex-col gap-6">
		<span className="sr-only">Loading settings</span>
		<div aria-hidden="true" className="contents">
			{SECTION_SKELETONS[section]}
		</div>
	</div>
);

export { SectionSkeleton };
