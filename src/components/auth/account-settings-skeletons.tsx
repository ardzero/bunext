import { Skeleton } from "@/components/ui/skeleton";
import type { AccountSection } from "./auth-paths";

// Loading placeholders for the settings tabs, shaped like the loaded groups
// and rows so nothing jumps when the data arrives.

type RowSkeletonProps = {
	// an Edit / Delete style button on the right
	hasButton?: boolean;
};

// label on the left, value (and button) on the right
const RowSkeleton = ({ hasButton = false }: RowSkeletonProps) => (
	<div className="flex items-center justify-between gap-6">
		<Skeleton className="h-4 w-28" />
		<div className="flex items-center gap-3">
			<Skeleton className="h-3.5 w-32" />
			{hasButton && <Skeleton className="h-8 w-14" />}
		</div>
	</div>
);

// group title and description
const HeaderSkeleton = () => (
	<div className="flex flex-col gap-2">
		<Skeleton className="h-5 w-40" />
		<Skeleton className="h-3.5 w-full max-w-64" />
	</div>
);

type ListSkeletonProps = {
	count: number;
	// round for avatars, square for provider and device icons
	isRound?: boolean;
};

// icon + two lines of text + an action, like the provider and device lists
const ListSkeleton = ({ count, isRound = false }: ListSkeletonProps) => (
	<div className="flex flex-col gap-4">
		{Array.from({ length: count }, (_, index) => (
			<div key={index} className="flex items-center gap-3">
				<Skeleton
					data-round={isRound}
					className="size-9 shrink-0 data-[round=true]:rounded-full"
				/>
				<div className="flex min-w-0 flex-1 flex-col gap-1.5">
					<Skeleton className="h-3.5 w-28" />
					<Skeleton className="h-3 w-44" />
				</div>
				<Skeleton className="h-8 w-20 shrink-0" />
			</div>
		))}
	</div>
);

const SECTION_SKELETONS: Record<AccountSection, React.ReactNode> = {
	profile: (
		<>
			<div className="flex flex-col gap-5">
				<RowSkeleton hasButton />
				<RowSkeleton />
			</div>
			<div className="flex flex-col gap-5">
				<HeaderSkeleton />
				<ListSkeleton count={2} isRound />
			</div>
		</>
	),
	"sign-in": (
		<>
			<RowSkeleton hasButton />
			<div className="flex flex-col gap-5">
				<HeaderSkeleton />
				<ListSkeleton count={2} />
			</div>
		</>
	),
	devices: (
		<div className="flex flex-col gap-5">
			<HeaderSkeleton />
			<ListSkeleton count={3} />
		</div>
	),
	delete: <RowSkeleton hasButton />,
};

// skeleton groups shaped like the given tab, announced once to screen readers
const SectionSkeleton = ({ section }: { section: AccountSection }) => (
	<div role="status" className="flex flex-col gap-16">
		<span className="sr-only">Loading settings</span>
		<div aria-hidden="true" className="contents">
			{SECTION_SKELETONS[section]}
		</div>
	</div>
);

export { SectionSkeleton };
