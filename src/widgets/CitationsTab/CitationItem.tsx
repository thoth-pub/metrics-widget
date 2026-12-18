import { type CitationLink, citationAuthors, citationHref } from '@/shared';

/**
 * One citing work. Every text comes from a third party and is rendered as text, never as HTML. The link opens in
 * a new tab and only ever to an https URL (see `citationHref`).
 */
export const CitationItem = ({
	link,
	showCitedWork,
}: {
	link: CitationLink;
	/** Name the cited work when the scope is wider than the book. */
	showCitedWork: boolean;
}) => {
	const href = citationHref(link);
	const title = link.citingTitle?.trim() || 'Untitled work';
	const authors = citationAuthors(link);
	const meta = [link.citingVenue, link.citingPublicationYear]
		.filter((part) => part !== null && part !== '')
		.join(', ');

	return (
		<li className="flex flex-col gap-0.5 border-b border-divider pb-2 text-sm">
			{href ? (
				<a
					href={href}
					target="_blank"
					rel="noopener noreferrer"
					className="font-semibold text-link underline-offset-2 hover:underline"
				>
					{title}
				</a>
			) : (
				<span className="font-semibold">{title}</span>
			)}
			{authors && <span className="text-xs">{authors}</span>}
			{meta && <span className="text-xs text-typography-alt">{meta}</span>}
			{showCitedWork && link.citedWork.fullTitle && (
				<span className="text-xs text-typography-alt">
					Cites: {link.citedWork.fullTitle}
				</span>
			)}
		</li>
	);
};
