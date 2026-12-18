// One operation with one root field (the server allows one widget field per request). Only the fields the tab
// draws are selected: no source, first-seen time or match counts exist on this read.
export const METRIC_WIDGET_CITATIONS_QUERY = `
  query MetricWidgetCitations($input: MetricWidgetCitationsInput!) {
    metricWidgetCitations(input: $input) {
      linkCount
      lastRefreshedAt
      byCitingYear { year count }
      links {
        linkId
        citingTitle
        citingDoi
        citingType
        citingPublicationYear
        citingPublicationDate
        citingVenue
        citingAuthors { names total }
        citingUrl
        citedWork { doi fullTitle }
      }
      pageInfo { hasNextPage endCursor }
    }
  }
`;
