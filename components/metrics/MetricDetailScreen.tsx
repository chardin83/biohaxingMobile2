import BottomSheet from '@gorhom/bottom-sheet';
import { useIsFocused, useLocalSearchParams, useRouter } from 'expo-router';
import { useTheme } from 'expo-router/react-navigation';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { type ImageStyle, Platform, StyleSheet, useWindowDimensions, View, type ViewInstance, type ViewStyle } from 'react-native';
import DropDownPicker from 'react-native-dropdown-picker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import ProgressDateNavigator from '@/components/journal/progress/ProgressDateNavigator';
import { ThemedText } from '@/components/ThemedText';
import AIShortcut, { AI_SHORTCUT_HEIGHT } from '@/components/ui/AIShortcut';
import { Card } from '@/components/ui/Card';
import Container, { type ContainerScrollRef } from '@/components/ui/Container';
import { IconSymbol } from '@/components/ui/IconSymbol';
import OptionSelector from '@/components/ui/inputs/OptionSelector';
import { type MetricId, metrics } from '@/locales/metrics';
import { tips } from '@/locales/tips';
import { buildMetricAnalysisContext } from '@/services/metricAnalysis';
import { Colors } from '@/src/theme/Colors';
import { formatMetricDuration } from '@/utils/metricDuration';

import { MetricValuesBottomSheet } from '../sections/metrics/MetricValuesBottomSheet';
import MetricAnalysis from './MetricAnalysis';
import { useMetricConfig } from './metricChartConfig';
import MetricHistoryLink from './MetricHistoryLink';
import { MetricTrendChart } from './MetricTrendChart';
import TipGoalConfirmation from './TipGoalConfirmation';

type TimeWindowOption = 7 | 30 | 90;

export default function MetricDetailScreen() {
  const router = useRouter();
  const isFocused = useIsFocused();
  const { width, height } = useWindowDimensions();

  const { colors, dark } = useTheme();

  const { t } = useTranslation();

  const params = useLocalSearchParams<{
    tipId?: string | string[];
    metricId?: string | string[];
  }>();

  const [comparisonMetricId, setComparisonMetricId] = React.useState<MetricId | ''>('');
  const [comparisonDropdownOpen, setComparisonDropdownOpen] = React.useState(false);
  const { top: topInset, bottom: bottomInset } = useSafeAreaInsets();
  const shortcutBarHeight = AI_SHORTCUT_HEIGHT + bottomInset;
  const comparisonMenuTopPadding = Platform.OS === 'android' ? topInset + 8 : 8;
  const [selectedDays, setSelectedDays] = React.useState<TimeWindowOption>(30);

  const [periodEnd, setPeriodEnd] = React.useState(() => new Date().toISOString().slice(0, 10));
  const movePeriod = (direction: number) => {
    setPeriodEnd(current => {
      const shifted = new Date(`${current}T00:00:00Z`);
      shifted.setUTCDate(shifted.getUTCDate() + direction * selectedDays);
      return [shifted.toISOString().slice(0, 10), new Date().toISOString().slice(0, 10)].sort((a, b) => a.localeCompare(b))[0];
    });
  };

  const resolvedTipId = React.useMemo(() => {
    const value = Array.isArray(params.tipId) ? params.tipId[0] : params.tipId;

    return value || null;
  }, [params.tipId]);

  const resolvedMetricId = React.useMemo<MetricId | null>(() => {
    const value = Array.isArray(params.metricId) ? params.metricId[0] : params.metricId;

    if (!value || !Object.hasOwn(metrics, value)) {
      return null;
    }

    return value as MetricId;
  }, [params.metricId]);

  const tip = React.useMemo(() => {
    if (!resolvedTipId) {
      return undefined;
    }

    return tips.find(candidate => candidate.id === resolvedTipId);
  }, [resolvedTipId]);

  const selectedConfig = useMetricConfig({
    metricId: resolvedMetricId,
  });

  const comparisonConfig = useMetricConfig({ metricId: comparisonMetricId || null });

  const containerRef = React.useRef<ContainerScrollRef>(null);
  const androidBlurTarget = React.useRef<ViewInstance>(null);
  const analysisRef = React.useRef<ViewInstance>(null);
  const analysisVisibility = React.useRef({ scrollY: 0, viewportHeight: 0, analysisY: 0, analysisHeight: 0 });
  const [isAnalysisVisible, setIsAnalysisVisible] = React.useState(false);

  const updateAnalysisVisibility = () => {
    const { scrollY, viewportHeight, analysisY, analysisHeight } = analysisVisibility.current;
    const visibleHeight = Math.min(analysisY + analysisHeight, scrollY + viewportHeight - shortcutBarHeight) - Math.max(analysisY, scrollY + topInset);
    setIsAnalysisVisible(analysisHeight > 0 && visibleHeight >= Math.min(64, analysisHeight));
  };

  const scrollToAnalysis = () => {
    if (analysisRef.current) containerRef.current?.scrollToElement(analysisRef.current, { topOffset: 100 });
  };

  const metricValuesBottomSheetRef = React.useRef<BottomSheet>(null);

  const openMetricValuesTable = React.useCallback(() => {
    metricValuesBottomSheetRef.current?.snapToIndex(1);
  }, []);

  if (!resolvedMetricId || !selectedConfig) {
    return (
      <Container background="gradient" showBackButton onBackPress={() => router.back()}>
        <View style={styles.content}>
          <ThemedText type="title">{t('common:general.error')}</ThemedText>
        </View>
      </Container>
    );
  }

  const themeGradients = dark ? Colors.dark.gradients : Colors.light.gradients;

  const description = t(`metrics:${resolvedMetricId}.description`, {
    defaultValue: '',
  });

  const analysisEnd = new Date(`${periodEnd}T00:00:00Z`);
  const analysisMetric = buildMetricAnalysisContext(selectedConfig, selectedDays, analysisEnd);
  analysisMetric.unit ??= metrics[resolvedMetricId].canonicalUnit;
  analysisMetric.description = description;
  const analysisContext = {
    metric: analysisMetric,
    comparison:
      comparisonMetricId && comparisonConfig
        ? buildMetricAnalysisContext(
            { ...comparisonConfig, unit: comparisonConfig.unit ?? metrics[comparisonMetricId].canonicalUnit },
            selectedDays,
            analysisEnd
          )
        : undefined,
  };

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <Container
        ref={containerRef}
        androidBlurTarget={androidBlurTarget}
        contentContainerStyle={{ paddingBottom: shortcutBarHeight + 16 }}
        onLayout={({ nativeEvent }) => {
          analysisVisibility.current.viewportHeight = nativeEvent.layout.height;
          updateAnalysisVisibility();
        }}
        onScroll={({ nativeEvent }) => {
          analysisVisibility.current.scrollY = nativeEvent.contentOffset.y;
          updateAnalysisVisibility();
        }}
        scrollEventThrottle={16}
        background="default"
        gradientLocations={themeGradients.sunrise.locations2 as any}
        showBackButton
        onBackPress={() => router.back()}
      >
        <View style={styles.content}>
          <View style={styles.metricHeading}>
            <IconSymbol name={metrics[resolvedMetricId].iconName} size={38} color={colors.icon} />
            <ThemedText type="title" style={styles.metricTitle}>
              {selectedConfig.metricName}
            </ThemedText>
          </View>
          {tip?.goalConfirmation && <TipGoalConfirmation key={tip.id} tip={tip} />}

          <ThemedText style={styles.subtitle}>{description}</ThemedText>

          <View>
            <View style={styles.periodRow}>
              <OptionSelector<'7' | '30' | '90'>
                compact
                value={String(selectedDays) as '7' | '30' | '90'}
                onChange={value => setSelectedDays(Number(value) as TimeWindowOption)}
                options={(['7', '30', '90'] as const).map(value => ({
                  value,
                  label: value,
                  accessibilityLabel: t('metrics:aiAnalysis.periodDays', { count: Number(value) }),
                }))}
              />
              <ProgressDateNavigator
                compact
                label={[analysisMetric.period.from, periodEnd]
                  .map(date => {
                    const dayMonth = date.slice(5).split('-').reverse().join('/');
                    return date.slice(0, 4) === String(new Date().getFullYear()) ? dayMonth : `${dayMonth} ${date.slice(0, 4)}`;
                  })
                  .join(' – ')}
                canGoForward={periodEnd < new Date().toISOString().slice(0, 10)}
                onBack={() => movePeriod(-1)}
                onForward={() => movePeriod(1)}
              />
            </View>
            <MetricHistoryLink metricId={resolvedMetricId} metricName={selectedConfig.metricName} />
          </View>

          <Card title={t('metrics:trendChart.compareMetrics')}>
            <DropDownPicker<MetricId | ''>
              open={comparisonDropdownOpen}
              setOpen={setComparisonDropdownOpen}
              value={comparisonMetricId}
              setValue={setComparisonMetricId}
              items={[
                { label: t('metrics:trendChart.noComparison'), value: '' },
                ...(Object.keys(metrics) as MetricId[]).map(id => ({ label: t(`metrics:${metrics[id].nameKey}`, { defaultValue: id }), value: id })),
              ]}
              listMode="MODAL"
              modalProps={{ statusBarTranslucent: Platform.OS === 'android' }}
              searchable
              searchPlaceholder={t('metrics:trendChart.compareMetrics')}
              style={{ backgroundColor: colors.cardBackground, borderColor: colors.borderLight }}
              textStyle={{ color: colors.text }}
              arrowIconStyle={{ tintColor: colors.text } as ImageStyle & ViewStyle}
              closeIconStyle={{ tintColor: colors.text } as ImageStyle & ViewStyle}
              modalContentContainerStyle={{ backgroundColor: colors.background }}
              closeIconContainerStyle={styles.comparisonCloseButton}
              searchContainerStyle={{ borderBottomColor: colors.borderLight, paddingTop: comparisonMenuTopPadding }}
              searchTextInputStyle={{ color: colors.text, borderColor: colors.borderLight }}
            />
          </Card>

          <MetricTrendChart
            landscapeFullscreen={Platform.OS !== 'web' && isFocused && width > height}
            comparison={
              comparisonConfig && comparisonMetricId
                ? {
                    data: comparisonConfig.data,
                    metricName: comparisonConfig.metricName,
                    unit: comparisonConfig.unit ?? metrics[comparisonMetricId].canonicalUnit,
                    color: colors.warmColor,
                    valueFormatter: comparisonConfig.unit === 'min' ? formatMetricDuration : comparisonConfig.valueFormatter,
                    yAxisBounds: comparisonConfig.yAxisBounds,
                  }
                : undefined
            }
            data={selectedConfig.data}
            metricName={selectedConfig.metricName}
            unit={selectedConfig.unit || undefined}
            valueFormatter={selectedConfig.unit === 'min' ? formatMetricDuration : selectedConfig.valueFormatter}
            daysToShow={selectedDays}
            endDate={periodEnd}
            accentColor={selectedConfig.accentColor}
            xAxisLabelFormatter={selectedConfig.xAxisLabelFormatter}
            referenceLines={selectedConfig.referenceLines}
            showPeriodAverage={selectedConfig.showPeriodAverage}
            glycemicIndexCoverage={selectedConfig.glycemicIndexCoverage}
            yAxisBounds={selectedConfig.yAxisBounds}
            onViewRegisteredValues={openMetricValuesTable}
          />
        </View>
        <View
          ref={analysisRef}
          collapsable={false}
          style={styles.analysisSection}
          onLayout={({ nativeEvent }) => {
            analysisVisibility.current.analysisY = nativeEvent.layout.y;
            analysisVisibility.current.analysisHeight = nativeEvent.layout.height;
            updateAnalysisVisibility();
          }}
        >
          <MetricAnalysis
            key={JSON.stringify(analysisContext)}
            scrollRef={containerRef}
            context={analysisContext}
            metricId={resolvedMetricId}
            hasData={analysisMetric.values.length > 0}
            days={selectedDays}
            metricNames={[selectedConfig.metricName, ...(comparisonMetricId && comparisonConfig ? [comparisonConfig.metricName] : [])]}
          />
        </View>

        <MetricValuesBottomSheet bottomSheetRef={metricValuesBottomSheetRef} metricId={resolvedMetricId} metricName={selectedConfig.metricName} />
      </Container>
      {!isAnalysisVisible && (
        <AIShortcut androidBlurTarget={androidBlurTarget} label={t('metrics:aiAnalysis.title')} bottomInset={bottomInset} onPress={scrollToAnalysis} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  analysisSection: { marginTop: 12 },
  comparisonCloseButton: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  periodRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  metricHeading: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  metricTitle: { flex: 1 },
  content: {
    gap: 12,
  },

  subtitle: {
    marginBottom: 8,
  },
});
