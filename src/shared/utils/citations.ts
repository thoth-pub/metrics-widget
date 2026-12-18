import type { CitationLink, CitationYearCount } from '../interfaces/Citations';
import { buildDoiUrl, normalizeDoi } from './doi';

/**
 * Where a citing work's title links to: its `https:` URL without credentials, else its DOI at doi.org, else
 * nowhere (plain text). Never any other scheme: the response is third-party text.
 */
export const citationHref = (
	link: Pick<CitationLink, 'citingUrl' | 'citingDoi'>,
): string | null => {
	const url = link.citingUrl;

	if (url && /^https:\/\/[^/?#@\s]+([/?#]\S*)?$/.test(url)) {
		return url;
	}

	if (link.citingDoi) {
		const normalized = normalizeDoi(link.citingDoi);

		return normalized ? buildDoiUrl(normalized) || null : null;
	}

	return null;
};

/** "A, B, C et al." when the work has more authors than the names listed. */
export const citationAuthors = (link: Pick<CitationLink, 'citingAuthors'>) => {
	const authors = link.citingAuthors;

	if (!authors || authors.names.length === 0) return null;

	const hasMore =
		authors.total !== null && authors.total > authors.names.length;

	return `${authors.names.join(', ')}${hasMore ? ' et al.' : ''}`;
};

export type CitationYearBar = { key: string; label: string; count: number };

/** The most single-year bars; older years are summed into one "Before <year>" bar. */
export const CITATION_YEAR_BARS = 25;

/**
 * The by-year bars, oldest first. Citing works with no known year are not drawn (they stay in the total).
 */
export const citationYearBars = (
	rows: CitationYearCount[],
	limit = CITATION_YEAR_BARS,
): CitationYearBar[] => {
	const dated = rows
		.filter((row): row is { year: number; count: number } => row.year !== null)
		.sort((a, b) => a.year - b.year);
	const recent = dated.slice(-limit);
	const older = dated.slice(0, dated.length - recent.length);
	const bars: CitationYearBar[] = [];

	if (older.length > 0 && recent.length > 0) {
		bars.push({
			key: 'before',
			label: `Before ${recent[0].year}`,
			count: older.reduce((sum, row) => sum + row.count, 0),
		});
	}

	for (const row of recent) {
		bars.push({
			key: String(row.year),
			label: String(row.year),
			count: row.count,
		});
	}

	return bars;
};
