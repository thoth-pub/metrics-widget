import type { CitationLink, CitationsPage } from '@/shared/interfaces';
import { jsonResponse } from '../helpers/fetch';

export const citationLink = (
	n: number,
	overrides: Partial<CitationLink> = {},
): CitationLink => ({
	linkId: `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`,
	citingTitle: `Citing work ${n}`,
	citingDoi: `10.5555/citing.${n}`,
	citingType: 'article',
	citingPublicationYear: 2020 + (n % 5),
	citingPublicationDate: null,
	citingVenue: 'A Journal',
	citingAuthors: { names: ['A. Author', 'B. Writer'], total: 2 },
	citingUrl: `https://example.org/citing/${n}`,
	citedWork: { doi: '10.11647/test.0001', fullTitle: 'A Test Book' },
	...overrides,
});

export const citationsPage = (
	overrides: Partial<CitationsPage> = {},
): CitationsPage => ({
	linkCount: 3,
	lastRefreshedAt: '2026-12-10T07:31:00Z',
	byCitingYear: [
		{ year: 2021, count: 1 },
		{ year: 2022, count: 2 },
	],
	links: [citationLink(1), citationLink(2), citationLink(3)],
	pageInfo: { hasNextPage: false, endCursor: null },
	...overrides,
});

export const citationsData = (page: unknown, status = 200) =>
	jsonResponse({ data: { metricWidgetCitations: page } }, status);
