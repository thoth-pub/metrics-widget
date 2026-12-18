import { describe, expect, it } from 'vitest';
import MetricWidgetCitationsService, {
	METRIC_WIDGET_CITATIONS_QUERY,
	validateCitationsPage,
} from '@/shared/services/metricWidgetCitationsService';
import {
	type MetricWidgetFailedError,
	MetricWidgetUnavailableError,
} from '@/shared/services/metricWidgetService';
import {
	citationLink,
	citationsData,
	citationsPage,
} from '../fixtures/citations';
import { graphqlError } from '../fixtures/metricWidget';
import { jsonResponse, stubFetch } from '../helpers/fetch';

const reason = (run: () => unknown) => {
	try {
		run();
	} catch (error) {
		return (error as MetricWidgetFailedError).reason;
	}

	return null;
};

describe('validateCitationsPage', () => {
	it('copies a valid page', () => {
		expect(validateCitationsPage(citationsPage())).toEqual(citationsPage());
	});

	it.each([
		['a negative count', { linkCount: -1 }],
		['a fractional count', { linkCount: 1.5 }],
		['a link without an id', { links: [citationLink(1, { linkId: '' })] }],
		['a repeated link id', { links: [citationLink(1), citationLink(1)] }],
		[
			'more than 50 links',
			{ links: Array.from({ length: 51 }, (_, n) => citationLink(n + 1)) },
		],
		[
			'more than five author names',
			{
				links: [
					citationLink(1, {
						citingAuthors: { names: ['a', 'b', 'c', 'd', 'e', 'f'], total: 6 },
					}),
				],
			},
		],
		[
			'a next page with no cursor',
			{ pageInfo: { hasNextPage: true, endCursor: null } },
		],
	])('rejects %s whole', (_name, change) => {
		expect(
			reason(() => validateCitationsPage({ ...citationsPage(), ...change })),
		).toBe('INVALID_RESPONSE');
	});

	it('rejects what is not an object', () => {
		expect(reason(() => validateCitationsPage(null))).toBe('INVALID_RESPONSE');
		expect(reason(() => validateCitationsPage([]))).toBe('INVALID_RESPONSE');
	});

	it('drops fields it does not select', () => {
		const page = validateCitationsPage({
			...citationsPage(),
			sourceCode: 'openalex',
			links: [{ ...citationLink(1), firstSeenAt: 'x' }],
		}) as unknown as Record<string, unknown>;

		expect(page.sourceCode).toBeUndefined();
		expect(
			(page.links as Record<string, unknown>[])[0].firstSeenAt,
		).toBeUndefined();
	});
});

describe('MetricWidgetCitationsService', () => {
	it('sends one anonymous operation with one root field', async () => {
		const fetchMock = stubFetch(async () => citationsData(citationsPage()));
		const page = await new MetricWidgetCitationsService().getCitations({
			doi: '10.5555/a.1',
			first: 20,
		});
		const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
		const body = JSON.parse(String(init.body));

		expect(page.linkCount).toBe(3);
		expect(init.credentials).toBe('omit');
		expect(body.variables).toEqual({
			input: { doi: '10.5555/a.1', first: 20 },
		});
		expect(
			METRIC_WIDGET_CITATIONS_QUERY.match(/metricWidgetCitations\(/g),
		).toHaveLength(1);
		expect(METRIC_WIDGET_CITATIONS_QUERY).not.toMatch(/source|firstSeen/i);
	});

	it('maps a refusal to the unavailable error and a missing field to no data', async () => {
		stubFetch(async () => graphqlError('METRIC_WIDGET_UNAVAILABLE'));
		await expect(
			new MetricWidgetCitationsService().getCitations({ doi: 'x' }),
		).rejects.toBeInstanceOf(MetricWidgetUnavailableError);

		stubFetch(async () => jsonResponse({ data: {} }));
		await expect(
			new MetricWidgetCitationsService().getCitations({ doi: 'x' }),
		).rejects.toMatchObject({ reason: 'NO_DATA' });

		stubFetch(async () => graphqlError('METRIC_WIDGET_BUSY'));
		await expect(
			new MetricWidgetCitationsService().getCitations({ doi: 'x' }),
		).rejects.toMatchObject({ reason: 'METRIC_WIDGET_BUSY' });
	});
});
