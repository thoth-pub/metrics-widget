import { ClientError, GraphQLClient } from 'graphql-request';
import { config } from '../../config';
import type { CitationsInput, CitationsPage } from '../../interfaces/Citations';
import {
	errorFromGraphQLErrors,
	errorFromHttpStatus,
	type MetricWidgetError,
	MetricWidgetFailedError,
} from '../metricWidgetService/errors';
import { METRIC_WIDGET_CITATIONS_QUERY } from './document';
import { validateCitationsPage } from './validation';

export * from './document';
export { validateCitationsPage } from './validation';

/** Maps anything `graphql-request` throws to a widget error; the response body and variables are dropped. */
const toError = (error: unknown): MetricWidgetError => {
	if (error instanceof ClientError) {
		const errors = error.response?.errors as unknown;

		if (Array.isArray(errors) && errors.length > 0) {
			return errorFromGraphQLErrors(errors);
		}

		const status = error.response?.status ?? 0;

		if (status >= 200 && status < 300) {
			return new MetricWidgetFailedError('UNKNOWN_ERROR_TYPE');
		}

		return errorFromHttpStatus(status);
	}

	return new MetricWidgetFailedError(
		error instanceof TypeError ? 'NETWORK_ERROR' : 'NOT_GRAPHQL',
		true,
	);
};

/**
 * Reads Thoth's public `metricWidgetCitations` query from `config.metaApi.url`. Anonymous: no credential, no
 * extra header, no cookie. A server that does not serve it (switch off, unknown work, unentitled publisher)
 * answers `METRIC_WIDGET_UNAVAILABLE`, which the tab treats as "no Citations tab".
 */
class MetricWidgetCitationsService {
	private client = new GraphQLClient(config.metaApi.url, {
		credentials: 'omit',
	});

	public async getCitations(input: CitationsInput): Promise<CitationsPage> {
		let data: { metricWidgetCitations?: unknown } | null | undefined;

		try {
			data = await this.client.request<{ metricWidgetCitations?: unknown }>(
				METRIC_WIDGET_CITATIONS_QUERY,
				{ input },
			);
		} catch (error) {
			throw toError(error);
		}

		if (
			data?.metricWidgetCitations === undefined ||
			data.metricWidgetCitations === null
		) {
			throw new MetricWidgetFailedError('NO_DATA');
		}

		return validateCitationsPage(data.metricWidgetCitations);
	}
}

export default MetricWidgetCitationsService;
