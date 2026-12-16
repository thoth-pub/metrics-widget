import { renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import {
	CITATIONS_MAX_CHILD_DOIS,
	citationsChapterDois,
	useCitations,
} from '@/shared/hooks';
import type { WorkDto, WorkEntity } from '@/shared/interfaces';
import { citationsData, citationsPage } from '../fixtures/citations';
import { graphqlData, yearResponse } from '../fixtures/metricWidget';
import {
	BOOK_DOI,
	BOOK_DOI_URL,
	CHAPTER_1_DOI,
	CHAPTER_2_DOI,
	CHAPTER_AS_WORK_DOI,
	CHAPTER_AS_WORK_DOI_URL,
	chapterAsMainWork,
	workWithChapters,
} from '../fixtures/works';
import { citationsInputs, routeFetch } from '../helpers/routeFetch';
import { createSelectableWrapper } from '../helpers/wrapper';

const child = (doi: string, ordinal: number): WorkEntity => ({
	doi,
	title: `Child ${ordinal}`,
	type: 'BOOK_CHAPTER',
	ordinal,
});

describe('citationsChapterDois', () => {
	it('sends no child for a chapter embed', () => {
		expect(
			citationsChapterDois({
				isChapterEmbed: true,
				selectedChapterDois: undefined,
				children: [child('https://doi.org/10.5555/a', 1)],
			}),
		).toBeUndefined();
	});

	it('sends the selection when there is one', () => {
		expect(
			citationsChapterDois({
				isChapterEmbed: false,
				selectedChapterDois: ['10.5555/b'],
				children: [child('https://doi.org/10.5555/a', 1)],
			}),
		).toEqual(['10.5555/b']);
	});

	it('sends every child that has a DOI, canonical, lower-cased and sorted, without a selection', () => {
		expect(
			citationsChapterDois({
				isChapterEmbed: false,
				selectedChapterDois: undefined,
				children: [
					child('https://doi.org/10.5555/B', 2),
					child('https://doi.org/10.5555/a', 1),
					child('', 3),
					child('https://doi.org/10.5555/a', 4),
				],
			}),
		).toEqual(['10.5555/a', '10.5555/b']);
	});

	it('sends the work only for no child, and past the most the server accepts', () => {
		expect(
			citationsChapterDois({
				isChapterEmbed: false,
				selectedChapterDois: undefined,
				children: [],
			}),
		).toBeUndefined();

		const many = Array.from({ length: CITATIONS_MAX_CHILD_DOIS + 1 }, (_, n) =>
			child(`https://doi.org/10.5555/c.${n}`, n),
		);

		expect(
			citationsChapterDois({
				isChapterEmbed: false,
				selectedChapterDois: undefined,
				children: many,
			}),
		).toBeUndefined();
		expect(
			citationsChapterDois({
				isChapterEmbed: false,
				selectedChapterDois: undefined,
				children: many.slice(0, CITATIONS_MAX_CHILD_DOIS),
			}),
		).toHaveLength(CITATIONS_MAX_CHILD_DOIS);
	});
});

const route = (works: Record<string, WorkDto>) =>
	routeFetch({
		works,
		metricWidget: () => graphqlData(yearResponse()),
		citations: () => citationsData(citationsPage()),
	});

describe('useCitations', () => {
	it('reads again with the selected chapters only, as a separate scope', async () => {
		const fetchMock = route({ [BOOK_DOI_URL]: workWithChapters });
		const { Wrapper, selectChapters } = createSelectableWrapper();
		const { result } = renderHook(() => useCitations(BOOK_DOI), {
			wrapper: Wrapper,
		});

		await waitFor(() => expect(result.current.hasCitations).toBe(true));
		await selectChapters([{ label: 'Chapter Two', value: CHAPTER_2_DOI }]);
		await waitFor(() => expect(citationsInputs(fetchMock)).toHaveLength(2));

		expect(
			citationsInputs(fetchMock).map((input) => input.chapterDois),
		).toEqual([[CHAPTER_1_DOI, CHAPTER_2_DOI].sort(), [CHAPTER_2_DOI]]);
	});

	it('never sends chapters for a chapter embed', async () => {
		const fetchMock = route({
			[CHAPTER_AS_WORK_DOI_URL]: chapterAsMainWork,
		});
		const { Wrapper } = createSelectableWrapper();
		const { result } = renderHook(() => useCitations(CHAPTER_AS_WORK_DOI), {
			wrapper: Wrapper,
		});

		await waitFor(() => expect(result.current.hasCitations).toBe(true));

		expect(citationsInputs(fetchMock)).toEqual([
			{ doi: CHAPTER_AS_WORK_DOI, first: 20 },
		]);
	});

	it('sends no request for an invalid DOI', async () => {
		const fetchMock = route({ [BOOK_DOI_URL]: workWithChapters });
		const { Wrapper } = createSelectableWrapper();

		renderHook(() => useCitations('not a doi'), { wrapper: Wrapper });
		await new Promise((resolve) => setTimeout(resolve, 30));

		expect(citationsInputs(fetchMock)).toEqual([]);
		expect(BOOK_DOI).toBeTruthy();
	});
});
