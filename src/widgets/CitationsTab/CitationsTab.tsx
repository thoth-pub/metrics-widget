import { ChaptersDropdown } from '@/features';
import {
	Button,
	type Citations,
	citationYearBars,
	ContentTab,
	MetricErrorState,
	MetricWidgetUnavailableError,
	type TabProps,
	useCitations,
} from '@/shared';
import { TABS } from '@/shared/constants';
import {
	Bar,
	BarChart,
	ResponsiveContainer,
	Tooltip,
	XAxis,
	YAxis,
} from 'recharts';
import { CitationItem } from './CitationItem';

const title = 'Citations';

const INFO = [
	{
		key: 'citations',
		title: 'Citations',
		definition:
			'Works that cite this work and, when chapters are selected, those chapters. Counts and the list come from open scholarly records and are shown as they are held; the list is newest first.',
		description: null,
	},
];

const formatDate = (iso: string) => {
	const date = new Date(iso);

	return Number.isNaN(date.getTime())
		? null
		: date.toLocaleDateString('en-GB', {
				day: 'numeric',
				month: 'long',
				year: 'numeric',
				timeZone: 'UTC',
			});
};

const YearBars = ({ citations }: { citations: Citations }) => {
	const bars = citationYearBars(citations.byCitingYear);

	if (bars.length === 0) return null;

	return (
		<div className="h-32 w-full shrink-0" data-testid="citations-by-year">
			<ResponsiveContainer>
				<BarChart data={bars} margin={{ top: 8, right: 8 }}>
					<XAxis
						dataKey="label"
						fontSize={12}
						axisLine={{ stroke: 'none' }}
						tickLine={{ stroke: 'none' }}
						interval="preserveStartEnd"
					/>
					<YAxis hide />
					<Tooltip
						cursor={false}
						formatter={(value) => [String(value), 'Citations']}
					/>
					<Bar dataKey="count" fill="var(--mw-chart-citations)" />
				</BarChart>
			</ResponsiveContainer>
		</div>
	);
};

/**
 * The Citations tab: the total, the citing years as bars and the citing works, 20 at a time, newest first. It is
 * only mounted while the first read has found at least one link (see `App`), so it never shows an empty state of
 * its own; a failure of the first read hides the tab instead.
 */
export const CitationsTab = ({ doi, isInfoOpen, toggleInfo }: TabProps) => {
	const citations = useCitations(doi);
	const refreshed = citations.lastRefreshedAt
		? formatDate(citations.lastRefreshedAt)
		: null;

	const filter =
		citations.isMetaDataSettled && !citations.isChapterEmbed ? (
			<ChaptersDropdown chapters={citations.metaData.chapters} />
		) : undefined;

	let content: React.ReactNode;

	if (citations.error) {
		content = (
			<MetricErrorState
				isUnavailable={citations.error instanceof MetricWidgetUnavailableError}
				onRetry={citations.retry}
			/>
		);
	} else {
		content = (
			<div className="flex flex-col gap-3 w-full">
				<p className="text-sm text-center" data-testid="citations-total">
					<strong>{citations.total}</strong>{' '}
					{citations.total === 1 ? 'citation' : 'citations'}
					{refreshed ? ` · Refreshed ${refreshed}` : ''}
				</p>
				<YearBars citations={citations} />
				<ul className="flex flex-col gap-2" data-testid="citations-list">
					{citations.links.map((link) => (
						<CitationItem
							key={link.linkId}
							link={link}
							showCitedWork={
								!citations.isChapterEmbed &&
								citations.metaData.chapters.length > 0
							}
						/>
					))}
				</ul>
				{citations.hasNextPage && (
					<div className="flex flex-col items-center gap-1 pb-2">
						{citations.isLoadMoreError && (
							<span className="text-xs">Something went wrong</span>
						)}
						<Button
							variant="outline"
							size="sm"
							disabled={citations.isFetchingNextPage}
							onClick={citations.loadMore}
						>
							{citations.isFetchingNextPage
								? 'Loading…'
								: citations.isLoadMoreError
									? 'Try again'
									: 'Load more'}
						</Button>
					</div>
				)}
			</div>
		);
	}

	return (
		<ContentTab
			value={TABS.CITATIONS}
			title={title}
			info={INFO}
			filter={filter}
			isInfoOpen={isInfoOpen}
			isLoading={citations.isLoading}
			onToggleInfo={toggleInfo}
		>
			{content}
		</ContentTab>
	);
};
