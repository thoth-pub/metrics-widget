/** The variables of one `metricWidgetCitations` read. Absent optional fields are left out. */
export type CitationsInput = {
	doi: string;
	/** Child works to include with the book. Omitted means the work only (unlike `metricWidget`). */
	chapterDois?: string[];
	first?: number;
	after?: string;
};

export type CitationAuthors = {
	names: string[];
	total: number | null;
};

/** One citing work. Every text is third-party plain text and is rendered as text, never as HTML. */
export type CitationLink = {
	linkId: string;
	citingTitle: string | null;
	citingDoi: string | null;
	citingType: string | null;
	citingPublicationYear: number | null;
	citingPublicationDate: string | null;
	citingVenue: string | null;
	citingAuthors: CitationAuthors | null;
	citingUrl: string | null;
	citedWork: { doi: string | null; fullTitle: string | null };
};

export type CitationYearCount = {
	year: number | null;
	count: number;
};

/** One page. The aggregates are meaningful on the first page only. */
export type CitationsPage = {
	linkCount: number;
	lastRefreshedAt: string | null;
	byCitingYear: CitationYearCount[];
	links: CitationLink[];
	pageInfo: { hasNextPage: boolean; endCursor: string | null };
};
