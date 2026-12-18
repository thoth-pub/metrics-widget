import { useInfiniteQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { QUERY_KEYS } from '../constants';
import type { CitationsInput, Doi, WorkEntity } from '../interfaces';
import type { MetricWidgetError } from '../services/metricWidgetService';
import { normalizeDoi } from '../utils';
import { useDOIs } from './useDOIs';
import { metricWidgetQueryOptions } from './useMetricWidget';
import { useMetaData } from './useMetaData';
import { useSelectedChapters } from './useSelectedChapters';
import { useServices } from './useServices';

/** What the server accepts in one read. */
export const CITATIONS_MAX_CHILD_DOIS = 500;
export const CITATIONS_PAGE_SIZE = 20;

/**
 * The child works a citations read includes with the embedded book, like the other tabs: the reader's selection
 * when there is one, else every child that has a DOI. The server's own default (the work only) never applies
 * silently. Canonical, lower-cased, de-duplicated and sorted. `undefined` (the work only) for a chapter embed, and
 * when there are more children than the server accepts and none is selected.
 */
export const citationsChapterDois = ({
	isChapterEmbed,
	selectedChapterDois,
	children,
}: {
	isChapterEmbed: boolean;
	selectedChapterDois: string[] | undefined;
	children: WorkEntity[];
}): string[] | undefined => {
	if (isChapterEmbed) return undefined;

	if (selectedChapterDois) return selectedChapterDois;

	const all = [
		...new Set(
			children
				.map((child) => normalizeDoi(child.doi).toLowerCase())
				.filter((doi) => doi.length > 0),
		),
	].sort();

	return all.length > 0 && all.length <= CITATIONS_MAX_CHILD_DOIS
		? all
		: undefined;
};

/** `['METRIC_WIDGET_CITATIONS', doi, chapterDois or 'WORK']`: two scopes never share a cached result. */
export const citationsQueryKey = (
	doi: string,
	chapterDois: string[] | undefined,
) => [QUERY_KEYS.METRIC_WIDGET_CITATIONS, doi, chapterDois ?? 'WORK'] as const;

const citationsInput = (
	doi: string,
	chapterDois: string[] | undefined,
	after: string | undefined,
): CitationsInput => ({
	doi,
	...(chapterDois ? { chapterDois } : {}),
	first: CITATIONS_PAGE_SIZE,
	...(after ? { after } : {}),
});

/**
 * The citations of the embedded work and its child works in scope, newest citing work first, read page by page.
 * The metadata read settles first, so the scope is known before the first read. The totals and the year counts
 * come from the first page only and stay while later pages load. A failed read is sent again only by a retry
 * button, never by a mount, a focus or a network change.
 */
export const useCitations = (doi: Doi) => {
	const { metricWidgetCitationsService } = useServices();
	const { data: metaData } = useMetaData(doi);
	const inputs = useDOIs(doi);
	const { selectedChapters } = useSelectedChapters();
	const hasSelection = selectedChapters.length > 0;

	// `useDOIs` already intersected a selection with the current children; with none it sends no field, which for
	// this read means "all children", so the scope is made explicit here.
	const chapterDois = useMemo(
		() =>
			citationsChapterDois({
				isChapterEmbed: inputs.isChapterEmbed,
				selectedChapterDois: inputs.chapterDois,
				children: metaData.chapters,
			}),
		[inputs.isChapterEmbed, inputs.chapterDois, metaData.chapters],
	);

	const query = useInfiniteQuery({
		queryKey: citationsQueryKey(inputs.doi, chapterDois),
		queryFn: ({ pageParam }) =>
			metricWidgetCitationsService.getCitations(
				citationsInput(inputs.doi, chapterDois, pageParam),
			),
		initialPageParam: undefined as string | undefined,
		getNextPageParam: (last) =>
			last.pageInfo.hasNextPage
				? (last.pageInfo.endCursor ?? undefined)
				: undefined,
		enabled: inputs.isQueryEnabled && inputs.isMetaDataSettled && !!inputs.doi,
		...metricWidgetQueryOptions,
	});

	const pages = query.data?.pages ?? [];
	const first = pages[0];
	const data = query.data;
	const links = useMemo(() => {
		const seen = new Set<string>();

		return (data?.pages ?? [])
			.flatMap((page) => page.links)
			.filter((link) => {
				if (seen.has(link.linkId)) return false;
				seen.add(link.linkId);

				return true;
			});
	}, [data]);

	return {
		metaData,
		isChapterEmbed: inputs.isChapterEmbed,
		isMetaDataSettled: inputs.isMetaDataSettled,
		hasSelection,
		isLoading: query.isPending && query.fetchStatus !== 'idle',
		/** The first read has ended, with a page or with an error. */
		isSettled: first !== undefined || query.isError,
		/** The first read's error. A later page's failure is `isLoadMoreError`. */
		error: first ? null : ((query.error as MetricWidgetError | null) ?? null),
		total: first?.linkCount ?? 0,
		lastRefreshedAt: first?.lastRefreshedAt ?? null,
		byCitingYear: first?.byCitingYear ?? [],
		links,
		/** True once the first page has been read and shows at least one link in scope. */
		hasCitations: (first?.linkCount ?? 0) > 0,
		hasNextPage: query.hasNextPage,
		isFetchingNextPage: query.isFetchingNextPage,
		isLoadMoreError: query.isFetchNextPageError,
		loadMore: () => {
			void query.fetchNextPage();
		},
		retry: () => {
			void query.refetch();
		},
	};
};

export type Citations = ReturnType<typeof useCitations>;
