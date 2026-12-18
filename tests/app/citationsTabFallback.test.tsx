import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import App from '@/App';
import { citationsData, citationsPage } from '../fixtures/citations';
import { graphqlData, yearResponse } from '../fixtures/metricWidget';
import { BOOK_DOI, BOOK_DOI_URL, workWithChapters } from '../fixtures/works';
import { routeFetch } from '../helpers/routeFetch';
import { createWrapper } from '../helpers/wrapper';

vi.mock('react-simple-maps', () => import('../helpers/reactSimpleMapsStub'));

const state = { hasCitations: true };

vi.mock('@/shared', async (importOriginal) => {
	const actual = await importOriginal<typeof import('@/shared')>();
	return {
		...actual,
		useCitations: () => ({
			
			isSettled: true,
			hasCitations: state.hasCitations,
			total: 1,
			lastRefreshedAt: null,
			byCitingYear: [],
			links: [],
			hasNextPage: false,
			isFetchingNextPage: false,
			isLoadMoreError: false,
			loadMore: () => undefined,
			retry: () => undefined,
			error: null,
			metaData: undefined,
		}),
	};
});

describe('the Citations tab when it vanishes and returns', () => {
	it('does not jump back to Citations without a click', async () => {
		routeFetch({
			works: { [BOOK_DOI_URL]: workWithChapters },
			metricWidget: () => graphqlData(yearResponse()),
			citations: () => citationsData(citationsPage()),
		});
		const wrapper = createWrapper();
		const view = render(<App doi={BOOK_DOI} />, { wrapper });

		const tab = await screen.findByRole('tab', { name: 'Citations' });
		fireEvent.mouseDown(tab);
		expect(
			screen.getByRole('tab', { name: 'Citations' }).getAttribute('data-state'),
		).toBe('active');

		state.hasCitations = false;
		view.rerender(<App doi={BOOK_DOI} />);
		await vi.waitFor(() =>
			expect(screen.queryByRole('tab', { name: 'Citations' })).toBeNull(),
		);

		state.hasCitations = true;
		view.rerender(<App doi={BOOK_DOI} />);
		const back = await screen.findByRole('tab', { name: 'Citations' });
		expect(back.getAttribute('data-state')).toBe('inactive');
		expect(
			screen.getByRole('tab', { name: 'Measures' }).getAttribute('data-state'),
		).toBe('active');
	});
});
