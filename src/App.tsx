import {
	type Doi,
	isValidDoi,
	MetricWidgetEndDateContext,
	type Tab,
	useCitations,
	useMetaData,
	useNewMetricWidgetEndDate,
} from '@/shared';
import {
	DataPlaceholder,
	ErrorBoundary,
	Tabs,
	TabsList,
	TabsTrigger,
	Wrapper,
} from '@/shared/ui';
import {
	ChartBar,
	ChartLine,
	CircleX,
	Earth,
	Globe,
	Map as MapIcon,
	Quote,
} from 'lucide-react';
import { lazy, useEffect, useState } from 'react';
import { TABS } from './shared/constants';
import { MeasuresTab } from './widgets';

const CountriesTab = lazy(() =>
	import('./widgets/CountriesTab/CountriesTab').then((module) => ({
		default: module.CountriesTab,
	})),
);

const CitationsTab = lazy(() =>
	import('./widgets/CitationsTab/CitationsTab').then((module) => ({
		default: module.CitationsTab,
	})),
);

const MapTab = lazy(() =>
	import('./widgets/MapTab/MapTab').then((module) => ({
		default: module.MapTab,
	})),
);

const RegionsTab = lazy(() =>
	import('./widgets/RegionsTab/RegionsTab').then((module) => ({
		default: module.RegionsTab,
	})),
);

const TimelineTab = lazy(() =>
	import('./widgets/TimelineTab/TimelineTab').then((module) => ({
		default: module.TimelineTab,
	})),
);

const textStyles = 'hidden @xs:block';

function App({ doi }: { doi: Doi }) {
	const isValid = isValidDoi(doi);
	const { error, refetch } = useMetaData(doi);

	const [isInfoOpen, setIsInfoOpen] = useState(false);
	const [activeTab, setActiveTab] = useState<Tab>(TABS.MEASURES);
	// The Citations tab exists only while the first citations read has found at least one link in scope. It stays
	// as it was while a new scope (a chapter selection) is read, and any failure leaves it hidden.
	const citations = useCitations(doi);
	const [hasCitations, setHasCitations] = useState(false);

	useEffect(() => {
		if (!citations.isSettled) return;
		setHasCitations(citations.hasCitations);
		// A vanished tab must not come back selected: fall back for real, not only for display.
		if (!citations.hasCitations) {
			setActiveTab((tab) => (tab === TABS.CITATIONS ? TABS.MEASURES : tab));
		}
	}, [citations.isSettled, citations.hasCitations]);

	const shownTab =
		activeTab === TABS.CITATIONS && !hasCitations ? TABS.MEASURES : activeTab;
	// One `E` for every tab of this widget instance.
	const endDate = useNewMetricWidgetEndDate();

	if (!isValid) {
		return (
			<Wrapper>
				<DataPlaceholder icon={<CircleX />} title="Invalid DOI" />
			</Wrapper>
		);
	}

	if (error) {
		return <ErrorBoundary onRetry={() => refetch()} />;
	}

	const toggleInfo = () => setIsInfoOpen((prev) => !prev);

	const changeTab = (tab: string) => {
		setActiveTab(tab as Tab);
		setIsInfoOpen(false);
	};

	return (
		<Wrapper>
			<MetricWidgetEndDateContext value={endDate}>
				<Tabs value={shownTab} className="h-full" onValueChange={changeTab}>
					<MeasuresTab
						doi={doi}
						isInfoOpen={isInfoOpen}
						toggleInfo={toggleInfo}
					/>
					<TimelineTab
						doi={doi}
						isInfoOpen={isInfoOpen}
						toggleInfo={toggleInfo}
						isActive={shownTab === TABS.TIMELINE}
					/>
					<MapTab doi={doi} isInfoOpen={isInfoOpen} toggleInfo={toggleInfo} />
					<RegionsTab
						doi={doi}
						isInfoOpen={isInfoOpen}
						toggleInfo={toggleInfo}
					/>
					<CountriesTab
						doi={doi}
						isInfoOpen={isInfoOpen}
						toggleInfo={toggleInfo}
					/>
					{hasCitations && (
						<CitationsTab
							doi={doi}
							isInfoOpen={isInfoOpen}
							toggleInfo={toggleInfo}
						/>
					)}
					<TabsList className="w-full shrink-0 h-(--mw-footer-height)">
						<TabsTrigger value={TABS.MEASURES}>
							<ChartBar /> <span className={textStyles}>Measures</span>
						</TabsTrigger>
						<TabsTrigger value={TABS.TIMELINE}>
							<ChartLine /> <span className={textStyles}>Timeline</span>
						</TabsTrigger>
						<TabsTrigger value={TABS.MAP}>
							<MapIcon /> <span className={textStyles}>Map</span>
						</TabsTrigger>
						<TabsTrigger value={TABS.REGIONS}>
							<Globe /> <span className={textStyles}>Regions</span>
						</TabsTrigger>
						<TabsTrigger value={TABS.COUNTRIES}>
							<Earth /> <span className={textStyles}>Countries</span>
						</TabsTrigger>
						{hasCitations && (
							<TabsTrigger value={TABS.CITATIONS}>
								<Quote /> <span className={textStyles}>Citations</span>
							</TabsTrigger>
						)}
					</TabsList>
				</Tabs>
			</MetricWidgetEndDateContext>
		</Wrapper>
	);
}

export default App;
