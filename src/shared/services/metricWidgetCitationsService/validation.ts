import type {
	CitationLink,
	CitationsPage,
	CitationYearCount,
} from '../../interfaces/Citations';
import { MetricWidgetFailedError } from '../metricWidgetService/errors';

// Fails closed like the metrics read: a response that breaks one of these rules is rejected whole. Only the
// selected fields are copied.

const MAX_LINKS_PER_PAGE = 50;
const MAX_AUTHOR_NAMES = 5;

class InvalidResponse extends Error {}

const fail = (): never => {
	throw new InvalidResponse();
};

type UnknownRecord = Record<string, unknown>;

const record = (value: unknown): UnknownRecord =>
	typeof value === 'object' && value !== null && !Array.isArray(value)
		? (value as UnknownRecord)
		: fail();

const list = (value: unknown): unknown[] =>
	Array.isArray(value) ? value : fail();

const text = (value: unknown): string =>
	typeof value === 'string' ? value : fail();

const nullableText = (value: unknown): string | null =>
	value === null || value === undefined ? null : text(value);

const count = (value: unknown): number =>
	typeof value === 'number' && Number.isInteger(value) && value >= 0
		? value
		: fail();

const nullableCount = (value: unknown): number | null =>
	value === null || value === undefined ? null : count(value);

const parseYear = (value: unknown): CitationYearCount => {
	const row = record(value);

	return { year: nullableCount(row.year), count: count(row.count) };
};

const parseLink = (value: unknown): CitationLink => {
	const link = record(value);
	const cited = record(link.citedWork);
	const authors =
		link.citingAuthors === null || link.citingAuthors === undefined
			? null
			: record(link.citingAuthors);
	const names = authors ? list(authors.names).map(text) : [];

	if (names.length > MAX_AUTHOR_NAMES) fail();

	const id = text(link.linkId);

	if (id.length === 0) fail();

	return {
		linkId: id,
		citingTitle: nullableText(link.citingTitle),
		citingDoi: nullableText(link.citingDoi),
		citingType: nullableText(link.citingType),
		citingPublicationYear: nullableCount(link.citingPublicationYear),
		citingPublicationDate: nullableText(link.citingPublicationDate),
		citingVenue: nullableText(link.citingVenue),
		citingAuthors: authors
			? { names, total: nullableCount(authors.total) }
			: null,
		citingUrl: nullableText(link.citingUrl),
		citedWork: {
			doi: nullableText(cited.doi),
			fullTitle: nullableText(cited.fullTitle),
		},
	};
};

/** The page of a `metricWidgetCitations` response, or a `MetricWidgetFailedError('INVALID_RESPONSE')`. */
export const validateCitationsPage = (value: unknown): CitationsPage => {
	try {
		const page = record(value);
		const info = record(page.pageInfo);
		const links = list(page.links).map(parseLink);

		if (links.length > MAX_LINKS_PER_PAGE) fail();

		if (new Set(links.map((link) => link.linkId)).size !== links.length) {
			fail();
		}

		const hasNextPage = info.hasNextPage;

		if (typeof hasNextPage !== 'boolean') fail();

		const endCursor = nullableText(info.endCursor);

		if (hasNextPage && !endCursor) fail();

		return {
			linkCount: count(page.linkCount),
			lastRefreshedAt: nullableText(page.lastRefreshedAt),
			byCitingYear: list(page.byCitingYear).map(parseYear),
			links,
			pageInfo: { hasNextPage: hasNextPage as boolean, endCursor },
		};
	} catch (error) {
		if (error instanceof InvalidResponse) {
			throw new MetricWidgetFailedError('INVALID_RESPONSE');
		}

		throw error;
	}
};
