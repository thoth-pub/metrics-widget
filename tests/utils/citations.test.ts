import { describe, expect, it } from 'vitest';
import {
	citationAuthors,
	citationHref,
	citationYearBars,
} from '@/shared/utils';

describe('citationHref', () => {
	it('keeps an https URL without credentials', () => {
		expect(
			citationHref({ citingUrl: 'https://example.org/a?b#c', citingDoi: null }),
		).toBe('https://example.org/a?b#c');
	});

	it.each([
		'javascript:alert(1)',
		'data:text/html,<b>x</b>',
		'http://example.org/',
		'//example.org/',
		'https://user:pw@example.org/',
		'https://ex ample.org/',
		'https://',
	])('refuses %s and falls back to the DOI', (citingUrl) => {
		expect(citationHref({ citingUrl, citingDoi: '10.5555/x.1' })).toBe(
			'https://doi.org/10.5555/x.1',
		);
		expect(citationHref({ citingUrl, citingDoi: null })).toBeNull();
	});

	it('links nowhere for a DOI that is not one', () => {
		expect(
			citationHref({ citingUrl: null, citingDoi: 'javascript:alert(1)' }),
		).toBeNull();
	});
});

describe('citationAuthors', () => {
	it('lists names and adds et al. only when there are more authors', () => {
		expect(
			citationAuthors({ citingAuthors: { names: ['A', 'B'], total: 2 } }),
		).toBe('A, B');
		expect(
			citationAuthors({ citingAuthors: { names: ['A', 'B'], total: 9 } }),
		).toBe('A, B et al.');
		expect(
			citationAuthors({ citingAuthors: { names: ['A'], total: null } }),
		).toBe('A');
		expect(citationAuthors({ citingAuthors: null })).toBeNull();
		expect(
			citationAuthors({ citingAuthors: { names: [], total: 4 } }),
		).toBeNull();
	});
});

describe('citationYearBars', () => {
	it('orders years oldest first and leaves undated works out of the bars', () => {
		expect(
			citationYearBars([
				{ year: 2023, count: 2 },
				{ year: null, count: 5 },
				{ year: 2021, count: 1 },
			]),
		).toEqual([
			{ key: '2021', label: '2021', count: 1 },
			{ key: '2023', label: '2023', count: 2 },
		]);
	});

	it('sums older years into one Before bar past the limit', () => {
		const rows = [2000, 2001, 2002, 2003].map((year) => ({ year, count: 1 }));

		expect(citationYearBars(rows, 2)).toEqual([
			{ key: 'before', label: 'Before 2002', count: 2 },
			{ key: '2002', label: '2002', count: 1 },
			{ key: '2003', label: '2003', count: 1 },
		]);
	});
});
