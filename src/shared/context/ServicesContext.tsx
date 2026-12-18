'use client';

import { createContext } from 'react';
import MetaService from '../services/metaService';
import MetricWidgetService from '../services/metricWidgetService';
import MetricWidgetCitationsService from '../services/metricWidgetCitationsService';

export type ServicesMap = {
	metaService: MetaService;
	metricWidgetService: MetricWidgetService;
	metricWidgetCitationsService: MetricWidgetCitationsService;
};

export const defaultServices: ServicesMap = {
	metaService: new MetaService(),
	metricWidgetService: new MetricWidgetService(),
	metricWidgetCitationsService: new MetricWidgetCitationsService(),
};

export const ServicesContext = createContext({
	...defaultServices,
});
