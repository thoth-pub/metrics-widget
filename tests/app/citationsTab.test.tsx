import {
	fireEvent,
	render,
	screen,
	waitFor,
	within,
} from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import App from '@/App';
import type { CitationsInput, WorkDto } from '@/shared/interfaces';
import {
	citationLink,
	citationsData,
	citationsPage,
} from '../fixtures/citations';
import {
	emptyResponse,
	graphqlData,
	graphqlError,
	yearResponse,
} from '../fixtures/metricWidget';
import {
	BOOK_DOI,
	BOOK_DOI_URL,
	CHAPTER_1_DOI,
	CHAPTER_2_DOI,
	workWithChapters,
} from '../fixtures/works';
import { citationsInputs, routeFetch } from '../helpers/routeFetch';
import { createWrapper } from '../helpers/wrapper';

vi.mock('react-simple-maps', () => import('../helpers/reactSimpleMapsStub'));

type Citations = (input: CitationsInput) => Response | Promise<Response>;

const renderApp = (citations: Citations, works?: Record<string, WorkDto>) => {
	const fetchMock = routeFetch({
		works: works ?? { [BOOK_DOI_URL]: workWithChapters },
		metricWidget: () => graphqlData(yearResponse()),
		citations,
	});

	render(<App doi={BOOK_DOI} />, { wrapper: createWrapper() });

	return fetchMock;
};

const tabNames = () =>
	screen.getAllByRole('tab').map((tab) => tab.textContent?.trim());

describe('the Citations tab', () => {
	it('shows a sixth tab when the first read finds links', async () => {
		renderApp(() => citationsData(citationsPage()));

		expect(await screen.findByRole('tab', { name: 'Citations' })).toBeTruthy();
		expect(tabNames()).toEqual([
			'Measures',
			'Timeline',
			'Map',
			'Regions',
			'Countries',
			'Citations',
		]);
	});

	it.each([
		[
			'has no links',
			() =>
				citationsData(
					citationsPage({ linkCount: 0, links: [], byCitingYear: [] }),
				),
		],
		[
			'is refused by the server',
			() => graphqlError('METRIC_WIDGET_UNAVAILABLE'),
		],
		['fails with a server error', () => graphqlError('INTERNAL_ERROR')],
		['answers nothing usable', () => citationsData({ linkCount: 'x' })],
	])('is hidden when the read %s, and the five tabs remain', async (_name, answer) => {
		const fetchMock = renderApp(answer);

		await waitFor(() =>
			expect(citationsInputs(fetchMock).length).toBeGreaterThan(0),
		);
		await screen.findByRole('tab', { name: 'Measures' });
		await new Promise((resolve) => setTimeout(resolve, 50));

		expect(tabNames()).toEqual([
			'Measures',
			'Timeline',
			'Map',
			'Regions',
			'Countries',
		]);
	});

	it('sends every child DOI, sorted, with the first page size of 20', async () => {
		const fetchMock = renderApp(() => citationsData(citationsPage()));

		await screen.findByRole('tab', { name: 'Citations' });

		expect(citationsInputs(fetchMock)).toEqual([
			{
				doi: BOOK_DOI,
				chapterDois: [CHAPTER_1_DOI, CHAPTER_2_DOI].sort(),
				first: 20,
			},
		]);
	});

	it('shows the total, the list and loads the next page with the cursor', async () => {
		const pageOne = citationsPage({
			linkCount: 21,
			links: Array.from({ length: 20 }, (_, n) => citationLink(n + 1)),
			pageInfo: { hasNextPage: true, endCursor: 'cursor-1' },
		});
		const pageTwo = citationsPage({
			linkCount: 0,
			lastRefreshedAt: null,
			byCitingYear: [],
			links: [citationLink(21, { citingTitle: 'The last one' })],
			pageInfo: { hasNextPage: false, endCursor: null },
		});
		const fetchMock = renderApp((input) =>
			citationsData(input.after === 'cursor-1' ? pageTwo : pageOne),
		);

		fireEvent.mouseDown(await screen.findByRole('tab', { name: 'Citations' }));
		const panel = await screen.findByRole('tabpanel');

		expect(
			(await within(panel).findByTestId('citations-total')).textContent,
		).toContain('21 citations');
		expect(within(panel).getByTestId('citations-list').children).toHaveLength(
			20,
		);

		fireEvent.click(within(panel).getByRole('button', { name: 'Load more' }));

		await within(panel).findByText('The last one');
		expect(within(panel).getByTestId('citations-list').children).toHaveLength(
			21,
		);
		// The total comes from the first page and is kept.
		expect(within(panel).getByTestId('citations-total').textContent).toContain(
			'21 citations',
		);
		expect(
			within(panel).queryByRole('button', { name: 'Load more' }),
		).toBeNull();
		expect(citationsInputs(fetchMock).map((input) => input.after)).toEqual([
			undefined,
			'cursor-1',
		]);
	});

	it('renders third-party text as text and links only to https', async () => {
		renderApp(() =>
			citationsData(
				citationsPage({
					links: [
						citationLink(1, {
							citingTitle: '<img src=x onerror=alert(1)> Title',
							citingUrl: 'javascript:alert(1)',
							citingDoi: '10.5555/safe.1',
						}),
					],
				}),
			),
		);

		fireEvent.mouseDown(await screen.findByRole('tab', { name: 'Citations' }));
		const panel = await screen.findByRole('tabpanel');
		const link = await within(panel).findByRole('link');

		expect(link.textContent).toBe('<img src=x onerror=alert(1)> Title');
		expect(link.getAttribute('href')).toBe('https://doi.org/10.5555/safe.1');
		expect(link.getAttribute('rel')).toBe('noopener noreferrer');
		expect(link.getAttribute('target')).toBe('_blank');
		expect(panel.querySelector('img')).toBeNull();
	});
});

describe('the metrics tabs stay unaffected', () => {
	it('still render with every citations read failing', async () => {
		routeFetch({
			works: { [BOOK_DOI_URL]: workWithChapters },
			metricWidget: () => graphqlData(emptyResponse()),
			citations: () => graphqlError('METRIC_WIDGET_UNAVAILABLE'),
		});
		render(<App doi={BOOK_DOI} />, { wrapper: createWrapper() });

		expect(await screen.findByRole('tab', { name: 'Measures' })).toBeTruthy();
		expect(screen.queryByRole('tab', { name: 'Citations' })).toBeNull();
	});
});
