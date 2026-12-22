import { useTheme } from 'expo-router/react-navigation';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, LayoutChangeEvent, Modal, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Menu } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Defs, Line, LinearGradient, Path, Rect, Stop, Text as SvgText } from 'react-native-svg';

import { Collapsible } from '@/components/Collapsible';
import { ThemedText } from '@/components/ThemedText';
import AppButton from '@/components/ui/AppButton';
import { CloseButton } from '@/components/ui/CloseButton';
import { IconSymbol } from '@/components/ui/IconSymbol';
import { LIFE_STYLE_ITEMS, type LifeStyleId } from '@/constants/lifeStyle';
import { useNumberFormat } from '@/hooks/useNumberFormat';
import { useStorage } from '@/src/context/StorageContext';
import { lifeStyleChartColors } from '@/src/theme/Colors';
import { getGlycemicIndexCoverage, type GlycemicIndexCoveragePoint } from '@/utils/glycemicIndex';
import { formatChartDate } from '@/utils/metricComparison';
import { formatDurationAxis, formatMetricDuration } from '@/utils/metricDuration';
import { buildSupplementPeriod } from '@/utils/supplementPeriod';

import { LifeStyleFactorBottomSheet, LifeStyleFactorTitle } from './LifeStyleFactorBottomSheet';
import MetricSourceNotice from './MetricSourceNotice';
import SupplementLogDetails from './SupplementLogDetails';

export interface MetricTrendPoint {
  readonly sources?: readonly string[];
  readonly date: string;
  readonly value: number;
}

export type MetricTrendOption = {
  readonly value: string;
  readonly label: string;
  readonly data: MetricTrendPoint[];
  readonly metricName: string;
};

export type MetricTrendSelector = {
  readonly options: readonly MetricTrendOption[];
  readonly value: string;
  readonly onChange: (value: string) => void;
};

type AxisEntry = {
  readonly id: 'max' | 'mid' | 'min';
  readonly value: number;
};

type LifeStyleFilter = { id: LifeStyleId; value: boolean };

export type MetricComparisonSeries = {
  readonly periodEnd?: string;
  readonly legendLabel?: string;
  readonly onRemove?: () => void;
  readonly textColor?: string;
  readonly pillColor?: string;
  readonly pillBackground?: string;
  readonly data: MetricTrendPoint[];
  readonly metricName: string;
  readonly unit?: string;
  readonly color: string;
  readonly valueFormatter?: (value: number) => string;
  readonly yAxisBounds?: { min: number; max: number };
};

interface MetricTrendChartProps {
  readonly landscapeFullscreen?: boolean;
  readonly comparison?: MetricComparisonSeries;
  readonly data: MetricTrendPoint[];
  readonly metricName: string;
  readonly unit?: string;
  readonly showYAxisUnit?: boolean;
  readonly valueFormatter?: (value: number) => string;
  readonly showPeriodAverage?: boolean;
  readonly glycemicIndexCoverage?: readonly GlycemicIndexCoveragePoint[];
  readonly daysToShow?: number;
  readonly endDate?: string;
  readonly height?: number;
  readonly yAxisBounds?: { min: number; max: number };
  readonly accentColor?: string;
  readonly onViewRegisteredValues?: () => void;
  readonly xAxisLabelFormatter?: (date: string) => string;
  readonly referenceLines?: Array<{
    value: number;
    label?: string;
    color?: string;
    labelOffsetY?: number;
    strokeOpacity?: number;
  }>;
  readonly seriesSelector?: MetricTrendSelector;
}

const CHART_PADDING = {
  top: 12,
  right: 8,
  bottom: 28,
  left: 8,
};

const CHART_ROW_MARGIN_LEFT = -20;
const Y_AXIS_COLUMN_WIDTH = 40;
const Y_AXIS_COLUMN_MARGIN_RIGHT = 4;
const CHART_FRAME_OFFSET = CHART_ROW_MARGIN_LEFT + Y_AXIS_COLUMN_WIDTH + Y_AXIS_COLUMN_MARGIN_RIGHT;

const Y_AXIS_LABEL_LINE_HEIGHT = 20;
const Y_AXIS_LABEL_OFFSET = Y_AXIS_LABEL_LINE_HEIGHT / 2;
const X_AXIS_LABEL_WIDTH = 44;
const EMPTY_GRID_LINE_COUNT = 3;
const Y_AXIS_HEADROOM = 0.65;

type EmptyChartLabel = {
  readonly id: 'start' | 'mid' | 'end';
  readonly left: number;
  readonly textAlign: 'left' | 'center' | 'right';
};

function formatShortDate(date: string) {
  const [, month, day] = date.split('-');
  return `${day}/${month}`;
}

function formatComparisonValue(value: number | undefined, comparison?: MetricComparisonSeries): string {
  if (value === undefined || !comparison) return '—';
  const unitSuffix = comparison.unit ? ` ${comparison.unit}` : '';
  return comparison.valueFormatter?.(value) ?? `${Number(value.toFixed(1))}${unitSuffix}`;
}

function toDateTimestamp(date: string) {
  const parsed = new Date(`${date}T00:00:00.000Z`).getTime();
  return Number.isNaN(parsed) ? 0 : parsed;
}

function formatComparisonTooltip(
  comparison: MetricComparisonSeries,
  points: readonly MetricTrendPoint[],
  selectedDate: string,
  endDate: string,
  language: string
) {
  const point = points.find(item => item.date === selectedDate);
  const value = formatComparisonValue(point?.value, comparison);
  if (!comparison.periodEnd) return `${comparison.metricName}: ${value}`;

  const offset = toDateTimestamp(selectedDate) - toDateTimestamp(endDate);
  const date = new Date(toDateTimestamp(comparison.periodEnd) + offset).toISOString().slice(0, 10);
  return `${formatChartDate(date, language)}: ${value}`;
}

function getTodayUtcDateString() {
  return new Date().toISOString().slice(0, 10);
}

function buildPath(points: { x: number; y: number }[]) {
  return points.map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x} ${point.y}`).join(' ');
}

function buildAreaPath(points: { x: number; y: number }[], chartBottom: number) {
  if (points.length === 0) {
    return '';
  }

  const linePath = buildPath(points);
  const lastPoint = points.at(-1);
  const firstPoint = points.at(0);

  if (!lastPoint || !firstPoint) {
    return '';
  }

  return `${linePath} L ${lastPoint.x} ${chartBottom} L ${firstPoint.x} ${chartBottom} Z`;
}

type LogTrackProps = {
  kind: 'lifestyle' | 'supplement';
  days: { date: string; count: number }[];
  selectedDate: string;
  width: number;
  getXForDate: (date: string) => number;
  onSelect: (date: string) => void;
  onTouch: (x: number) => void;
};

function LogTrack({ kind, days, selectedDate, width, getXForDate, onSelect, onTouch }: Readonly<LogTrackProps>) {
  const { t } = useTranslation('metrics');
  const { colors } = useTheme();
  const isSupplement = kind === 'supplement';
  const maxCount = isSupplement ? Math.max(1, ...days.map(day => day.count)) : Object.keys(LIFE_STYLE_ITEMS).length;
  const marker = isSupplement ? colors.accentStrong : lifeStyleChartColors.marker;
  const highlight = isSupplement ? colors.primary : lifeStyleChartColors.highlight;
  return (
    <View style={styles.lifeStyleRow}>
      <View style={styles.lifeStyleIcon} accessibilityLabel={t(isSupplement ? 'trendChart.supplements' : 'trendChart.lifeStyleLog')}>
        <IconSymbol name={isSupplement ? 'pill' : 'book'} size={16} color={colors.textMuted} />
      </View>
      <View style={styles.lifeStyleTrack}>
        <Svg width={width} height={24}>
          <Line x1={CHART_PADDING.left} x2={width - CHART_PADDING.right} y1={12} y2={12} stroke={colors.borderLight} strokeWidth={1} />
          {days.map(({ date, count }) => {
            const x = getXForDate(date);
            if (!count || x < CHART_PADDING.left || x > width - CHART_PADDING.right) return null;
            return (
              <Circle
                key={date}
                testID={`${kind}-dot-${date}`}
                onPress={() => onSelect(date)}
                accessibilityLabel={t(isSupplement ? 'trendChart.supplementEntries' : 'trendChart.lifeStyleEntries', { date, count })}
                cx={x}
                cy={12}
                r={date === selectedDate ? 5 : 4}
                fill={date === selectedDate ? highlight : marker}
                opacity={0.25 + 0.75 * Math.min(count / maxCount, 1)}
              />
            );
          })}
        </Svg>
        <View
          testID={`metric-chart-${kind}-touch-area`}
          style={StyleSheet.absoluteFill}
          onStartShouldSetResponder={() => true}
          onResponderGrant={event => onTouch(event.nativeEvent.locationX)}
          onResponderMove={event => onTouch(event.nativeEvent.locationX)}
        />
      </View>
    </View>
  );
}

function getLogHighlights(
  dates: string[],
  getXForDate: ((date: string) => number) | undefined,
  chartWidth: number,
  daysToShow: number
) {
  if (!getXForDate) return [];

  const plotRight = chartWidth - CHART_PADDING.right;
  const halfDayWidth = (plotRight - CHART_PADDING.left) / (2 * Math.max(1, daysToShow - 1));
  return dates.flatMap(date => {
    const x = getXForDate(date);
    if (x < CHART_PADDING.left || x > plotRight) return [];
    const left = Math.max(CHART_PADDING.left, x - halfDayWidth);
    return [{ date, left, width: Math.min(plotRight, x + halfDayWidth) - left }];
  });
}

export function MetricTrendChart(props: Readonly<MetricTrendChartProps>) {
  const { colors } = useTheme();
  const { t } = useTranslation('metrics');
  const { landscapeFullscreen = false } = props;
  const [fullscreen, setFullscreen] = React.useState(landscapeFullscreen);
  React.useEffect(() => {
    setFullscreen(landscapeFullscreen);
  }, [landscapeFullscreen]);
  const [ready, setReady] = React.useState(false);

  React.useEffect(() => {
    let nextFrame: number | undefined;
    const frame = requestAnimationFrame(() => {
      nextFrame = requestAnimationFrame(() => setReady(true));
    });
    return () => {
      cancelAnimationFrame(frame);
      if (nextFrame !== undefined) cancelAnimationFrame(nextFrame);
    };
  }, []);

  if (!ready) {
    return (
      <View style={[styles.container, { borderTopColor: colors.borderLight }]}>
        <ThemedText type="title3">{t('trendChart.title', { metric: props.metricName })}</ThemedText>
        <View style={[styles.loadingChart, { minHeight: props.height ?? 180 }]} accessibilityState={{ busy: true }}>
          <ActivityIndicator accessible accessibilityRole="progressbar" size="large" color={props.accentColor ?? colors.primary} />
        </View>
      </View>
    );
  }

  return (
    <>
      <MetricTrendChartContent {...props} onExpand={() => setFullscreen(true)} />
      {fullscreen && <FullscreenChart chart={props} onClose={() => setFullscreen(false)} />}
    </>
  );
}

function FullscreenChart({ chart, onClose }: Readonly<{ chart: MetricTrendChartProps; onClose: () => void }>) {
  const { colors } = useTheme();
  const { t } = useTranslation('metrics');
  const insets = useSafeAreaInsets();
  const windowSize = useWindowDimensions();
  const [size, setSize] = React.useState({ width: windowSize.width, height: windowSize.height });
  const rotate = size.height > size.width;
  const width = Math.max(size.width, size.height);
  const height = Math.min(size.width, size.height);
  const selected = chart.seriesSelector?.options.find(option => option.value === chart.seriesSelector?.value);
  const title = selected?.metricName ?? chart.metricName;

  return (
    <Modal
      animationType="fade"
      presentationStyle="fullScreen"
      supportedOrientations={chart.landscapeFullscreen == null ? ['portrait'] : ['portrait', 'landscape-left', 'landscape-right']}
      onRequestClose={onClose}
    >
      <View
        style={[styles.fullscreen, { backgroundColor: colors.background }]}
        onLayout={({ nativeEvent: { layout } }) => setSize({ width: layout.width, height: layout.height })}
      >
        <View
          testID="fullscreen-chart"
          style={{
            width,
            height,
            paddingTop: rotate ? 0 : insets.top,
            paddingLeft: 28 + (rotate ? insets.top ?? 0 : insets.left ?? 0),
            paddingRight: 20 + (rotate ? insets.bottom : insets.right ?? 0),
            transform: [{ rotate: rotate ? '90deg' : '0deg' }],
          }}
        >
          <View style={styles.chartTitleRow}>
            <ThemedText type="title3" numberOfLines={1} style={styles.chartTitle}>
              {title}{chart.comparison ? ` · ${chart.comparison.metricName}` : ''}
            </ThemedText>
            <CloseButton onPress={onClose} accessibilityLabel={t('trendChart.closeFullscreen')} />
          </View>
          <MetricTrendChartContent {...chart} height={height - 96 - (rotate ? 0 : (insets.top ?? 0) + insets.bottom)} />
        </View>
      </View>
    </Modal>
  );
}

function ComparisonPill({ comparison }: Readonly<{ comparison?: MetricComparisonSeries }>) {
  const { t } = useTranslation('metrics');
  if (!comparison?.onRemove) return null;
  const { pillColor: color = comparison.color, metricName, onRemove, pillBackground } = comparison;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('comparison.remove', { name: metricName })}
      onPress={onRemove}
      hitSlop={6}
      style={[styles.comparisonPill, { backgroundColor: pillBackground }]}
    >
      {!pillBackground && <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.pillTint, { backgroundColor: color }]} />}
      <IconSymbol name="chart" size={16} color={color} />
      <ThemedText type="caption" style={[styles.pillLabel, { color }]}>{metricName}</ThemedText>
      <IconSymbol name="close" size={16} color={color} />
    </Pressable>
  );
}

function summarizeTrend(chartData: readonly MetricTrendPoint[]) {
  const values = chartData.map(entry => entry.value);
  values.sort((a, b) => a - b);
  if (!values.length) return {};

  const middle = Math.floor(values.length / 2);
  return {
    meanValue: values.reduce((sum, value) => sum + value, 0) / values.length,
    medianValue: values.length % 2 ? values[middle] : (values[middle - 1] + values[middle]) / 2,
    minValue: values[0],
    maxValue: values.at(-1),
  };
}

function comparisonChange(
  current: number,
  previous: number,
  format: (value: number) => string,
  formatPercent: (value: number) => string,
  unchanged: string
) {
  const difference = current - previous;
  if (difference === 0) return unchanged;
  const magnitude = format(Math.abs(difference));
  const change = `${difference > 0 ? '↑' : '↓'} ${magnitude}`;
  if (previous === 0) return change;

  const percent = formatPercent(Math.abs(difference / previous) * 100);
  if (percent === formatPercent(0)) {
    return magnitude === format(0) ? unchanged : `${change} (${percent}%)`;
  }
  return `${change} (${difference > 0 ? '+' : '-'}${percent}%)`;
}

interface MetricTrendSummaryProps {
  readonly children: React.ReactNode;
  readonly chartData: readonly MetricTrendPoint[];
  readonly previousMean?: number;
  readonly comparisonPeriod?: { data: readonly MetricTrendPoint[]; color: string };
  readonly unit?: string;
  readonly duration: boolean;
  readonly formatValue: (value: number) => string;
  readonly subtitleStyle: { color: string };
}

function MetricTrendSummary({ children, chartData, previousMean, comparisonPeriod, unit, duration, formatValue, subtitleStyle }: MetricTrendSummaryProps) {
  const { t } = useTranslation('metrics');
  const formatChange = useNumberFormat(1, 1);
  const displayValue = (value?: number) => (value == null ? '—' : formatValue(value));
  const latestValue = chartData.at(-1)?.value;
  const { meanValue, medianValue, minValue, maxValue } = React.useMemo(() => summarizeTrend(chartData), [chartData]);
  const compared = React.useMemo(() => summarizeTrend(comparisonPeriod?.data ?? []), [comparisonPeriod?.data]);
  const renderComparison = (previous?: number, current?: number) => {
    if (previous == null || !comparisonPeriod) return null;
    return (
      <>
        <ThemedText type="caption" style={{ color: comparisonPeriod.color }}>{formatValue(previous)}</ThemedText>
        {current != null && (
          <ThemedText type="caption" style={subtitleStyle}>{comparisonChange(current, previous, formatValue, formatChange, t('comparison.unchanged'))}</ThemedText>
        )}
      </>
    );
  };
  const meanChange = meanValue == null || previousMean == null ? undefined : meanValue - previousMean;
  const magnitude = Math.abs(meanChange ?? 0);
  const changeMagnitude = duration ? Math.round(magnitude) : Number(magnitude.toFixed(1));
  const changeLabel = duration ? formatValue(changeMagnitude) : [formatChange(changeMagnitude), unit].filter(Boolean).join(' ');
  let changeArrow = '→';
  if (meanChange != null && changeMagnitude > 0) {
    changeArrow = meanChange > 0 ? '↑' : '↓';
  }

  return (
    <>
      <View>
        <View style={styles.summary}>
          <View style={styles.summaryItem}>
            <ThemedText type="caption" style={subtitleStyle}>
              {t('metrics:trendChart.meanLabel')}
            </ThemedText>
            <ThemedText type="title2">{displayValue(meanValue)}</ThemedText>
            {renderComparison(compared.meanValue, meanValue)}
          </View>
          <View style={styles.summaryItem}>
            <ThemedText type="caption" style={subtitleStyle}>
              {t('metrics:trendChart.medianLabel')}
            </ThemedText>
            <ThemedText type="title2">{displayValue(medianValue)}</ThemedText>
            {renderComparison(compared.medianValue, medianValue)}
          </View>
        </View>
        {meanChange != null && (
          <ThemedText type="caption" style={subtitleStyle}>
            {changeArrow} {changeLabel} {t('trendChart.vsPreviousPeriod')}
          </ThemedText>
        )}
      </View>
      {children}
      <View style={styles.summary}>
        <View style={styles.summaryItem}>
          <ThemedText type="caption" style={subtitleStyle}>
            {t('metrics:trendChart.latestLabel')}
          </ThemedText>
          <ThemedText type="defaultSemiBold">{displayValue(latestValue)}</ThemedText>
          {renderComparison(comparisonPeriod?.data.at(-1)?.value)}
        </View>
        <View style={styles.summaryItem}>
          <ThemedText type="caption" style={subtitleStyle}>
            {t('metrics:trendChart.lowLabel')}
          </ThemedText>
          <ThemedText type="defaultSemiBold">{displayValue(minValue)}</ThemedText>
          {renderComparison(compared.minValue)}
        </View>
        <View style={styles.summaryItem}>
          <ThemedText type="caption" style={subtitleStyle}>
            {t('metrics:trendChart.highLabel')}
          </ThemedText>
          <ThemedText type="defaultSemiBold">{displayValue(maxValue)}</ThemedText>
          {renderComparison(compared.maxValue)}
        </View>
      </View>
    </>
  );
}

function getSeriesDisplay(unit?: string, formatter?: (value: number) => string) {
  const duration = formatter === formatMetricDuration;
  return {
    duration,
    axisUnit: duration ? 'h:min' : unit,
    axisFormatter: duration ? formatDurationAxis : formatter,
    legendSuffix: unit && !duration ? ` (${unit})` : '',
  };
}

function MetricTrendChartContent({
  onExpand,
  data: defaultData,
  metricName: defaultMetricName,
  unit,
  showYAxisUnit = true,
  valueFormatter,
  daysToShow = 7,
  endDate = getTodayUtcDateString(),
  height = 180,
  accentColor,
  onViewRegisteredValues,
  xAxisLabelFormatter,
  referenceLines,
  showPeriodAverage = true,
  glycemicIndexCoverage,
  yAxisBounds,
  seriesSelector,
  comparison,
}: Readonly<MetricTrendChartProps & { onExpand?: () => void }>) {
  const { colors } = useTheme();
  const { t, i18n } = useTranslation('metrics');
  const primaryDisplay = getSeriesDisplay(unit, valueFormatter);
  const comparisonTextStyle = comparison?.textColor ? { color: comparison.textColor } : undefined;
  const comparisonDisplay = getSeriesDisplay(comparison?.unit, comparison?.valueFormatter);
  const formatNumber = useNumberFormat(1);
  const [chartWidth, setChartWidth] = React.useState(0);
  const { lifeStyleLog, takenDates = {} } = useStorage();
  const [supplementId, setSupplementId] = React.useState<string>();
  const toggleSupplement = (id: string) => {
    setSelectedLifeStyleFilter(undefined);
    setSupplementId(current => current === id ? undefined : id);
  };
  const [menuVisible, setMenuVisible] = React.useState(false);
  const [selectedDate, setSelectedDate] = React.useState<string>();
  const [selectedLifeStyleFilter, setSelectedLifeStyleFilter] = React.useState<LifeStyleFilter>();
  const [lifeStyleInfoFactor, setLifeStyleInfoFactor] = React.useState<LifeStyleId>();
  const isLifeStyleFilterSelected = (id: LifeStyleId, value: boolean) => selectedLifeStyleFilter?.id === id && selectedLifeStyleFilter.value === value;
  const toggleLifeStyleFilter = (id: LifeStyleId, value: boolean) => {
    setSupplementId(undefined);
    setSelectedLifeStyleFilter(current => (current?.id === id && current.value === value ? undefined : { id, value }));
  };
  React.useEffect(() => {
    setSelectedDate(undefined);
    setSupplementId(undefined);
  }, [endDate, daysToShow]);
  const selectedOption = seriesSelector?.options.find(option => option.value === seriesSelector.value);
  const data = selectedOption?.data ?? defaultData;
  const metricName = selectedOption?.metricName ?? defaultMetricName;
  const lineColor = accentColor ?? colors.accentStrong;
  const dynamicStyles = React.useMemo(
    () =>
      StyleSheet.create({
        containerBorder: {
          borderTopColor: colors.borderLight,
        },
        subtitleText: {
          color: colors.textMuted,
        },
        tooltipText: {
          color: colors.text,
        },
        emptyText: {
          color: colors.textMuted,
          textAlign: 'center',
        },
        emptyTitle: {
          color: colors.text,
        },
        emptyIconFrame: {
          borderColor: colors.primary,
        },
        chartRow: {
          marginLeft: -20,
        },
        yAxisColumn: {
          height,
        },
        yAxisUnit: {
          color: colors.textMuted,
          top: 0,
        },
        yAxisValue: {
          color: colors.textMuted,
        },
        chartFrame: {
          backgroundColor: colors.overlayLight,
          borderColor: colors.borderLight,
        },
        axisLabelText: {
          color: colors.textMuted,
        },
      }),
    [colors.borderLight, colors.overlayLight, colors.primary, colors.text, colors.textMuted, height]
  );

  const { chartData, previousMean } = React.useMemo(() => {
    const day = 86400000;
    const end = toDateTimestamp(endDate);
    const start = end - (daysToShow - 1) * day;
    const previousStart = start - daysToShow * day;
    const current: MetricTrendPoint[] = [];
    let previousSum = 0;
    let previousCount = 0;
    for (const point of data) {
      if (!Number.isFinite(point.value)) continue;
      const date = toDateTimestamp(point.date);
      if (date >= start && date <= end) {
        current.push(point);
      } else if (date >= previousStart && date < start) {
        previousSum += point.value;
        previousCount++;
      }
    }
    current.sort((a, b) => toDateTimestamp(a.date) - toDateTimestamp(b.date));
    return {
      chartData: current,
      previousMean: previousCount ? previousSum / previousCount : undefined,
    };
  }, [data, daysToShow, endDate]);

  const formatValue = React.useCallback(
    (value: number) => {
      if (valueFormatter) {
        return valueFormatter(value);
      }

      const unitSuffix = unit ? ` ${unit}` : '';
      return `${formatNumber(value)}${unitSuffix}`;
    },
    [formatNumber, unit, valueFormatter]
  );

  const displayedReferenceLines = React.useMemo(() => {
    if (!showPeriodAverage || comparison || chartData.length === 0) return referenceLines ?? [];
    const average = chartData.reduce((total, point) => total + point.value, 0) / chartData.length;
    return [
      ...(referenceLines ?? []),
      {
        value: average,
        label: t('trendChart.periodAverage', { value: formatValue(average) }),
        color: lineColor,
        strokeOpacity: 0.6,
      },
    ];
  }, [chartData, comparison, formatValue, lineColor, referenceLines, showPeriodAverage, t]);

  const subtitleText = React.useMemo(() => {
    if (endDate !== getTodayUtcDateString()) {
      const start = new Date(toDateTimestamp(endDate) - (daysToShow - 1) * 86400000).toISOString().slice(0, 10);
      return `${formatShortDate(start)} – ${formatShortDate(endDate)}`;
    }
    const isWholeWeeks = daysToShow % 7 === 0;
    if (isWholeWeeks) {
      const weekCount = daysToShow / 7;
      return t('metrics:trendChart.subtitleWeeks', {
        count: weekCount,
        defaultValue: weekCount === 1 ? 'Last week' : `Last ${weekCount} weeks`,
      });
    }

    return t('metrics:trendChart.subtitleDays', {
      count: daysToShow,
      defaultValue: daysToShow === 1 ? 'Last day' : `Last ${daysToShow} days`,
    });
  }, [endDate, daysToShow, t]);

  const periodControls = (
    <View style={styles.periodControls}>
      <ThemedText type="caption" style={dynamicStyles.subtitleText}>
        {subtitleText}
      </ThemedText>
      {seriesSelector && seriesSelector.options.length > 0 && (
        <Menu
          visible={menuVisible}
          onDismiss={() => setMenuVisible(false)}
          anchor={
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('trendChart.selectSeries')}
              accessibilityValue={{ text: selectedOption?.label }}
              accessibilityState={{ expanded: menuVisible }}
              onPress={() => setMenuVisible(true)}
              style={[styles.seriesButton, { borderColor: colors.borderLight }]}
            >
              <ThemedText type="caption">{selectedOption?.label}</ThemedText>
              <IconSymbol name="chevron.right" size={24} color={colors.text} style={styles.downChevron} />
            </Pressable>
          }
        >
          {seriesSelector.options.map(option => (
            <Menu.Item
              key={option.value}
              title={option.label}
              trailingIcon={option.value === seriesSelector.value ? 'check' : undefined}
              accessibilityState={{ selected: option.value === seriesSelector.value }}
              onPress={() => {
                seriesSelector.onChange(option.value);
                setMenuVisible(false);
              }}
            />
          ))}
        </Menu>
      )}
    </View>
  );

  const coverageText = React.useMemo(() => {
    if (!glycemicIndexCoverage) return null;
    const end = endDate;
    const start = new Date(toDateTimestamp(end) - (daysToShow - 1) * 86400000).toISOString().slice(0, 10);
    const coverage = getGlycemicIndexCoverage(glycemicIndexCoverage, start, end);
    return coverage === undefined ? t('glycemic_index.noCarbohydrates') : t('glycemic_index.coverage', { value: Math.round(coverage) });
  }, [endDate, daysToShow, glycemicIndexCoverage, t]);
  const coverageLabel =
    coverageText !== null ? (
      <View testID="gi-period-coverage">
        <ThemedText type="caption" style={dynamicStyles.subtitleText}>
          {coverageText}
        </ThemedText>
        <ThemedText type="caption" style={dynamicStyles.subtitleText}>
          {t('glycemic_index.coverageExplanation')}
        </ThemedText>
      </View>
    ) : null;

  const handleLayout = React.useCallback((event: LayoutChangeEvent) => {
    const nextWidth = Math.round(event.nativeEvent.layout.width);
    setChartWidth(currentWidth => (currentWidth === nextWidth ? currentWidth : nextWidth));
  }, []);

  const xAxisDates = React.useMemo(() => {
    const MS_PER_DAY = 24 * 60 * 60 * 1000;

    const todayTs = toDateTimestamp(endDate);
    const windowStartTs = todayTs - (daysToShow - 1) * MS_PER_DAY;

    const getDateString = (timestamp: number) => new Date(timestamp).toISOString().slice(0, 10);

    if (daysToShow <= 7) {
      return Array.from({ length: daysToShow }, (_, index) => getDateString(windowStartTs + index * MS_PER_DAY));
    }

    const middleTs = windowStartTs + (todayTs - windowStartTs) / 2;

    return [getDateString(windowStartTs), getDateString(middleTs), getDateString(todayTs)];
  }, [daysToShow, endDate]);

  const comparisonEnd = comparison?.periodEnd;
  const comparisonData = React.useMemo(() => {
    const end = toDateTimestamp(comparisonEnd ?? endDate);
    const offset = toDateTimestamp(endDate) - end;
    const start = end - (daysToShow - 1) * 86400000;
    return (comparison?.data ?? [])
      .filter(point => {
        const date = toDateTimestamp(point.date);
        return Number.isFinite(point.value) && date >= start && date <= end;
      })
      .map(point => ({
        ...point,
        date: new Date(toDateTimestamp(point.date) + offset).toISOString().slice(0, 10),
      }))
      .sort((a, b) => a.date.localeCompare(b.date));
  }, [comparison?.data, comparisonEnd, daysToShow, endDate]);
  const chartGeometry = React.useMemo(() => {
    if (chartWidth === 0 || (chartData.length === 0 && comparisonData.length === 0)) {
      return null;
    }

    const innerWidth = Math.max(chartWidth - CHART_PADDING.left - CHART_PADDING.right, 1);
    const innerHeight = Math.max(height - CHART_PADDING.top - CHART_PADDING.bottom, 1);
    const dataValues = chartData.map(entry => entry.value);
    const referenceValues = displayedReferenceLines.map(line => line.value);
    const comparisonValues = comparisonData.map(point => point.value);
    const allValues = [...dataValues, ...referenceValues];
    if (comparisonEnd) allValues.push(...comparisonValues);
    const rawMin = yAxisBounds?.min ?? Math.min(...(allValues.length ? allValues : [0, 1]));
    const rawMax = yAxisBounds?.max ?? Math.max(...(allValues.length ? allValues : [0, 1]));

    const baseRange = Math.max(rawMax - rawMin, 1);
    const paddedMin = yAxisBounds?.min ?? Math.max(0, rawMin - baseRange * 0.2);
    const paddedMax = rawMax + baseRange * Y_AXIS_HEADROOM;
    const paddedRange = Math.max(paddedMax - paddedMin, 1);

    const axisEntries: AxisEntry[] = [
      { id: 'max', value: rawMax },
      { id: 'mid', value: (rawMax + rawMin) / 2 },
      { id: 'min', value: rawMin },
    ];
    const gridLines = axisEntries.map(({ value }) => CHART_PADDING.top + ((paddedMax - value) / paddedRange) * innerHeight);

    const referenceLinePoints = displayedReferenceLines.map(line => ({
      y: CHART_PADDING.top + ((paddedMax - line.value) / paddedRange) * innerHeight,
      value: line.value,
      label: line.label,
      color: line.color,
      strokeOpacity: line.strokeOpacity,
      labelY: Math.max(
        CHART_PADDING.top + 10,
        Math.min(height - CHART_PADDING.bottom - 2, CHART_PADDING.top + ((paddedMax - line.value) / paddedRange) * innerHeight + (line.labelOffsetY ?? -4))
      ),
    }));

    const MS_PER_DAY = 24 * 60 * 60 * 1000;

    const todayTs = toDateTimestamp(endDate);
    const windowStartTs = todayTs - (daysToShow - 1) * MS_PER_DAY;
    const windowRange = Math.max(todayTs - windowStartTs, 1);

    const getXForDate = (date: string) => {
      const ts = toDateTimestamp(date);

      return CHART_PADDING.left + ((ts - windowStartTs) / windowRange) * innerWidth;
    };

    const primaryY = (value: number) => CHART_PADDING.top + ((paddedMax - value) / paddedRange) * innerHeight;
    const points = chartData.map(entry => {
      const x = getXForDate(entry.date);

      const y = primaryY(entry.value);

      return { x, y };
    });

    const comparisonMin = comparison?.yAxisBounds?.min ?? Math.min(...comparisonValues);
    const comparisonMax = comparison?.yAxisBounds?.max ?? Math.max(...comparisonValues);
    const comparisonRange = Math.max(comparisonMax - comparisonMin, 1);
    const comparisonBottom = comparison?.yAxisBounds?.min ?? comparisonMin - comparisonRange * 0.2;
    const comparisonTop = comparisonMax + comparisonRange * Y_AXIS_HEADROOM;
    const comparisonY = comparisonEnd ? primaryY : (value: number) => CHART_PADDING.top + ((comparisonTop - value) / Math.max(comparisonTop - comparisonBottom, 1)) * innerHeight;
    const comparisonPoints = comparisonData.map(point => ({ date: point.date, x: getXForDate(point.date), y: comparisonY(point.value) }));
    const comparisonAxis = comparisonData.length
      ? [comparisonMax, (comparisonMax + comparisonMin) / 2, comparisonMin].map((value, index) => ({ id: index, value, y: comparisonY(value) }))
      : [];

    const xAxisPoints = xAxisDates.map(date => ({
      date,
      x: getXForDate(date),
    }));

    return {
      getXForDate,
      comparisonPoints,
      comparisonAxis,
      axisEntries,
      points,
      chartBottom: CHART_PADDING.top + innerHeight,
      gridLines,
      referenceLinePoints,
      xAxisPoints,
    };
  }, [chartData, comparisonData, comparisonEnd, comparison?.yAxisBounds, chartWidth, daysToShow, endDate, height, displayedReferenceLines, xAxisDates, yAxisBounds]);

  const yAxisEntries = chartGeometry?.axisEntries ?? [];
  const selectDateAtX = (x: number) => {
    const fraction = Math.max(0, Math.min(1, (x - CHART_PADDING.left) / Math.max(chartWidth - CHART_PADDING.left - CHART_PADDING.right, 1)));
    const daysAgo = daysToShow - 1 - Math.round(fraction * (daysToShow - 1));
    setSelectedDate(new Date(toDateTimestamp(endDate) - daysAgo * 86400000).toISOString().slice(0, 10));
  };
  const selectedValue = chartData.find(point => point.date === selectedDate)?.value;
  const lifeStyleDate = selectedDate ?? endDate;
  const lifeStyleDay = lifeStyleLog[lifeStyleDate] ?? {};
  const selectedLifeStyleIds = (Object.keys(lifeStyleDay) as LifeStyleId[]).filter(id => lifeStyleDay[id] !== undefined);
  const periodLifeStyleDays = Object.entries(lifeStyleLog).filter(([date]) => date >= xAxisDates[0] && date <= endDate);
  const periodLifeStyleFilters = (Object.keys(LIFE_STYLE_ITEMS) as LifeStyleId[])
    .map(id => ({
      id,
      answers: [true, false].map(value => ({
        value,
        count: periodLifeStyleDays.filter(([, day]) => day[id]?.value === value).length,
      })),
    }))
    .filter(({ answers }) => answers.some(({ count }) => count > 0));
  const supplements = React.useMemo(
    () => buildSupplementPeriod(takenDates, xAxisDates[0], endDate),
    [takenDates, xAxisDates, endDate]
  );
  const selectedSupplement = supplements.items.find(item => item.id === supplementId);
  const highlightedDates = selectedSupplement ? [...selectedSupplement.dates] : periodLifeStyleDays
    .filter(([, day]) => selectedLifeStyleFilter && day[selectedLifeStyleFilter.id]?.value === selectedLifeStyleFilter.value)
    .map(([date]) => date);
  const highlights = getLogHighlights(highlightedDates, chartGeometry?.getXForDate, chartWidth, daysToShow);
  const highlightColor = selectedSupplement ? colors.accentStrong : lifeStyleChartColors.highlight;
  const selectionVisible = selectedDate !== undefined && xAxisDates[0] !== undefined && selectedDate >= xAxisDates[0];
  const yAxisLabelStyles = React.useMemo(
    () =>
      (chartGeometry?.gridLines ?? []).map(
        gridY =>
          StyleSheet.create({
            value: {
              top: gridY - Y_AXIS_LABEL_OFFSET,
            },
          }).value
      ),
    [chartGeometry?.gridLines]
  );

  if (chartData.length === 0 && comparisonData.length === 0) {
    const emptyGridLineRows = Array.from({ length: EMPTY_GRID_LINE_COUNT }, (_, index) => index);
    const emptyAxisLabels: EmptyChartLabel[] = [
      { id: 'start', left: CHART_PADDING.left, textAlign: 'left' },
      { id: 'mid', left: chartWidth / 2, textAlign: 'center' },
      { id: 'end', left: Math.max(chartWidth - CHART_PADDING.right, CHART_PADDING.left), textAlign: 'right' },
    ];

    return (
      <View style={[styles.container, dynamicStyles.containerBorder]}>
        <View style={styles.header}>
          <ThemedText type="title3">{t('metrics:trendChart.title', { metric: metricName })}</ThemedText>
          {periodControls}
          <ComparisonPill comparison={comparison} />
          {coverageLabel}
        </View>

        <View style={[styles.chartRow, dynamicStyles.chartRow]}>
          <View style={[styles.yAxisColumn, dynamicStyles.yAxisColumn]}>
            {!!unit && (
              <ThemedText type="caption" style={[styles.yAxisUnit, dynamicStyles.yAxisUnit]}>
                {primaryDisplay.axisUnit}
              </ThemedText>
            )}
            {emptyGridLineRows.map(index => (
              <ThemedText
                key={`empty-y-${index}`}
                type="caption"
                style={[
                  styles.yAxisValue,
                  dynamicStyles.yAxisValue,
                  {
                    top: CHART_PADDING.top + ((height - CHART_PADDING.top - CHART_PADDING.bottom) * index) / (EMPTY_GRID_LINE_COUNT - 1) - Y_AXIS_LABEL_OFFSET,
                  },
                ]}
              >
                -
              </ThemedText>
            ))}
          </View>

          <View testID="metric-chart-frame" onLayout={handleLayout} style={[styles.chartFrame, dynamicStyles.chartFrame, styles.emptyChartFrame]}>
            {chartWidth > 0 && (
              <Svg width={chartWidth} height={height}>
                {emptyGridLineRows.map(index => {
                  const y = CHART_PADDING.top + ((height - CHART_PADDING.top - CHART_PADDING.bottom) * index) / (EMPTY_GRID_LINE_COUNT - 1);
                  return (
                    <Line
                      key={`empty-grid-${index}`}
                      x1={CHART_PADDING.left}
                      x2={chartWidth - CHART_PADDING.right}
                      y1={y}
                      y2={y}
                      stroke={colors.borderLight}
                      strokeDasharray="4 6"
                      strokeWidth={1}
                    />
                  );
                })}
              </Svg>
            )}

            <View style={styles.emptyState}>
              <View style={[styles.emptyIconFrame, dynamicStyles.emptyIconFrame]}>
                <IconSymbol name="chart" size={22} color={colors.primary} />
              </View>
              <ThemedText type="defaultSemiBold" style={dynamicStyles.emptyTitle}>
                {t('metrics:trendChart.emptyTitle')}
              </ThemedText>
              <ThemedText type="explainer" style={dynamicStyles.emptyText}>
                {t('metrics:trendChart.empty', { metric: metricName })}
              </ThemedText>
            </View>
          </View>
        </View>

        <View style={styles.axisLabels}>
          {emptyAxisLabels.map(label => {
            let labelLeft = CHART_FRAME_OFFSET + label.left - X_AXIS_LABEL_WIDTH;

            if (label.id === 'start') {
              labelLeft = CHART_FRAME_OFFSET + CHART_PADDING.left;
            } else if (label.id === 'mid') {
              labelLeft = CHART_FRAME_OFFSET + label.left - X_AXIS_LABEL_WIDTH / 2;
            }

            return (
              <View
                key={label.id}
                style={[
                  styles.axisLabelItem,
                  {
                    left: labelLeft,
                  },
                ]}
              >
                <ThemedText type="caption" style={[styles.axisLabelText, dynamicStyles.axisLabelText, { textAlign: label.textAlign }]}>
                  -
                </ThemedText>
              </View>
            );
          })}
        </View>

        {!!onViewRegisteredValues && (
          <AppButton onPress={onViewRegisteredValues} title={t('trendChart.viewRegisteredValues')} variant="secondary" style={styles.ctaButton} />
        )}
      </View>
    );
  }

  const plot = (
    <>
      <View style={[styles.chartRow, dynamicStyles.chartRow]}>
        <View style={[styles.yAxisColumn, dynamicStyles.yAxisColumn]}>
          {!!unit && showYAxisUnit && (
            <ThemedText type="caption" style={[styles.yAxisUnit, dynamicStyles.yAxisUnit]}>
              {primaryDisplay.axisUnit}
            </ThemedText>
          )}
          {yAxisEntries.map(({ id, value }, index) => (
            <ThemedText key={id} type="caption" style={[styles.yAxisValue, dynamicStyles.yAxisValue, yAxisLabelStyles[index]]}>
              {primaryDisplay.axisFormatter?.(value) ?? value.toFixed(1)}
            </ThemedText>
          ))}
        </View>
        <View testID="metric-chart-frame" onLayout={handleLayout} style={[styles.chartFrame, dynamicStyles.chartFrame]}>
          {chartGeometry && (
            <Svg width={chartWidth} height={height}>
              <Defs>
                <LinearGradient id="hrvAreaGradient" x1="0" y1="0" x2="0" y2="1">
                  <Stop offset="0" stopColor={lineColor} stopOpacity="0.28" />
                  <Stop offset="1" stopColor={lineColor} stopOpacity="0.04" />
                </LinearGradient>
                <LinearGradient id="lifeStyleHighlightGradient" x1="0%" y1="0%" x2="0%" y2="100%">
                  <Stop offset="0%" stopColor={highlightColor} stopOpacity={0.06} />
                  <Stop offset="35%" stopColor={highlightColor} stopOpacity={0.28} />
                  <Stop offset="100%" stopColor={highlightColor} stopOpacity={0.28} />
                </LinearGradient>
              </Defs>
              {highlights.map(({ date, left, width }) => (
                <Rect
                  key={date}
                  testID={`${selectedSupplement ? 'supplement' : 'lifestyle'}-highlight-${date}`}
                  x={left}
                  y={CHART_PADDING.top}
                  width={width}
                  height={chartGeometry.chartBottom - CHART_PADDING.top}
                  fill="url(#lifeStyleHighlightGradient)"
                />
              ))}
              {chartGeometry.gridLines.map((gridY, index) => (
                <Line
                  key={chartGeometry.axisEntries[index]?.id ?? `grid-${gridY}`}
                  x1={CHART_PADDING.left}
                  x2={chartWidth - CHART_PADDING.right}
                  y1={gridY}
                  y2={gridY}
                  stroke={colors.borderLight}
                  strokeDasharray="4 6"
                  strokeWidth={1}
                />
              ))}
              {chartGeometry.referenceLinePoints.map(referenceLine => {
                const color = referenceLine.color ?? colors.textMuted;
                return (
                  <React.Fragment key={`reference-${referenceLine.label}-${referenceLine.value}`}>
                    <Line
                      testID="metric-chart-reference-line"
                      accessibilityLabel={referenceLine.label}
                      x1={CHART_PADDING.left}
                      x2={chartWidth - CHART_PADDING.right}
                      y1={referenceLine.y}
                      y2={referenceLine.y}
                      stroke={color}
                      strokeOpacity={referenceLine.strokeOpacity}
                      strokeDasharray="3 4"
                      strokeWidth={1.5}
                    />
                  </React.Fragment>
                );
              })}
              <Path d={buildAreaPath(chartGeometry.points, chartGeometry.chartBottom)} fill="url(#hrvAreaGradient)" />
              <Path d={buildPath(chartGeometry.points)} fill="none" stroke={lineColor} strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} />
              {comparison && (
                <Path testID="comparison-line" d={buildPath(chartGeometry.comparisonPoints)} fill="none" stroke={comparison.color} strokeWidth={3} />
              )}
              {comparison &&
                chartGeometry.comparisonPoints.map(point => (
                  <Circle key={`comparison-${point.date}`} cx={point.x} cy={point.y} r={3} fill={comparison.color} />
                ))}
              {chartGeometry.points.map((point, index) => {
                const isLatestPoint = index === chartGeometry.points.length - 1;
                return (
                  <Circle
                    key={`${chartData[index].date}-${chartData[index].value}`}
                    cx={point.x}
                    cy={point.y}
                    r={isLatestPoint ? 5 : 4}
                    fill={isLatestPoint ? lineColor : colors.cardBackground}
                    stroke={lineColor}
                    strokeWidth={2}
                  />
                );
              })}
              {chartGeometry.referenceLinePoints.map(referenceLine => (
                <SvgText
                  key={`reference-label-${referenceLine.label}-${referenceLine.value}`}
                  x={CHART_PADDING.left + 2}
                  y={referenceLine.labelY}
                  fontSize="10"
                  fill={referenceLine.color ?? colors.textMuted}
                >
                  {referenceLine.label ?? String(referenceLine.value)}
                </SvgText>
              ))}
              {selectionVisible && (
                <Line
                  x1={chartGeometry.getXForDate(selectedDate)}
                  x2={chartGeometry.getXForDate(selectedDate)}
                  y1={CHART_PADDING.top}
                  y2={chartGeometry.chartBottom}
                  stroke={colors.textMuted}
                  strokeDasharray="3 3"
                />
              )}
            </Svg>
          )}
          {chartGeometry && (
            <View
              testID="metric-chart-touch-area"
              style={StyleSheet.absoluteFill}
              onStartShouldSetResponder={() => true}
              onResponderGrant={event => selectDateAtX(event.nativeEvent.locationX)}
              onResponderMove={event => selectDateAtX(event.nativeEvent.locationX)}
            />
          )}
          {selectionVisible && (
            <View
              testID="metric-chart-tooltip"
              pointerEvents="none"
              accessibilityLiveRegion="polite"
              style={[styles.tooltip, { backgroundColor: colors.chartTooltipBackground, borderColor: colors.borderLight }]}
            >
              <ThemedText type="defaultSemiBold" style={dynamicStyles.tooltipText}>
                {formatChartDate(selectedDate, i18n.language)}
              </ThemedText>
              <View style={styles.tooltipRow}>
                <View style={[styles.legendDot, { backgroundColor: lineColor }]} />
                <ThemedText type="caption" style={[dynamicStyles.tooltipText, styles.tooltipValue]}>
                  {metricName}: {selectedValue === undefined ? '—' : formatValue(selectedValue)}
                </ThemedText>
              </View>
              {comparison && (
                <View style={styles.tooltipRow}>
                  <View style={[styles.legendDot, { backgroundColor: comparison.color }]} />
                  <ThemedText type="caption" style={[dynamicStyles.tooltipText, styles.tooltipValue, comparisonTextStyle]}>
                    {formatComparisonTooltip(comparison, comparisonData, selectedDate, endDate, i18n.language)}
                  </ThemedText>
                </View>
              )}
            </View>
          )}
        </View>
        {comparison && !comparisonEnd && (
          <View testID="comparison-y-axis" style={[styles.yAxisColumn, dynamicStyles.yAxisColumn]}>
            <ThemedText type="caption" style={[styles.yAxisUnit, { color: comparison.textColor ?? comparison.color }]}>
              {comparisonDisplay.axisUnit}
            </ThemedText>
            {chartGeometry?.comparisonAxis.map(axis => (
              <ThemedText key={axis.id} type="caption" style={[styles.yAxisValue, { top: axis.y - Y_AXIS_LABEL_OFFSET, color: comparison.textColor ?? comparison.color }]}>
                {comparisonDisplay.axisFormatter?.(axis.value) ?? Number(axis.value.toFixed(1))}
              </ThemedText>
            ))}
          </View>
        )}
      </View>

      {!!chartGeometry && (
        <View style={styles.axisLabels}>
          {chartGeometry.xAxisPoints.map(point => {
            const label = xAxisLabelFormatter ? xAxisLabelFormatter(point.date) : formatShortDate(point.date);

            const left = point.x - X_AXIS_LABEL_WIDTH / 2;

            return (
              <View key={`xlabel-${point.date}`} style={[styles.axisLabelItem, { left }]}>
                <ThemedText type="caption" style={[styles.axisLabelText, dynamicStyles.axisLabelText]}>
                  {label}
                </ThemedText>
              </View>
            );
          })}
        </View>
      )}
    </>
  );

  if (!onExpand) return plot;

  return (
    <View style={[styles.container, dynamicStyles.containerBorder]}>
      <View style={styles.header}>
        <View>
          <View style={styles.chartTitleRow}>
            <ThemedText type="title3" style={styles.chartTitle}>{t('metrics:trendChart.title', { metric: metricName })}</ThemedText>
            <Pressable accessibilityRole="button" accessibilityLabel={t('trendChart.openFullscreen')} onPress={onExpand} style={styles.expandButton}>
              <IconSymbol name="rotateChart" size={24} color={colors.text} />
            </Pressable>
          </View>
          {periodControls}
          <ComparisonPill comparison={comparison} />
          {coverageLabel}
        </View>
        <MetricTrendSummary
          chartData={chartData}
          previousMean={comparisonEnd ? undefined : previousMean}
          comparisonPeriod={comparison?.periodEnd ? { data: comparisonData, color: comparison.textColor ?? comparison.color } : undefined}
          unit={unit}
          duration={primaryDisplay.duration}
          formatValue={formatValue}
          subtitleStyle={dynamicStyles.subtitleText}
        >
          <MetricSourceNotice
            data={data} days={daysToShow} endDate={endDate}
            metricName={comparison && metricName} includePrevious={!comparisonEnd}
          />
          {comparison && (
            <MetricSourceNotice
              data={comparison.data} days={daysToShow} endDate={comparisonEnd ?? endDate}
              metricName={comparison.metricName} includePrevious={!comparisonEnd}
            />
          )}
        </MetricTrendSummary>
      </View>

      {plot}
      {comparisonEnd && !comparisonData.length && <ThemedText type="caption">{t('comparison.empty')}</ThemedText>}

      <View style={styles.legend}>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: lineColor }]} />
          <ThemedText type="caption">
            {metricName}
            {primaryDisplay.legendSuffix}
          </ThemedText>
        </View>

        {comparison && (
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: comparison.color }]} />
            <ThemedText type="caption" style={comparisonTextStyle}>
              {comparison.legendLabel ?? comparison.metricName}
              {comparisonDisplay.legendSuffix}
            </ThemedText>
          </View>
        )}
        {selectedSupplement && (
          <View style={[styles.lifeStyleFilterChip, { backgroundColor: colors.accentWeak }]}>
            <ThemedText type="caption">{selectedSupplement.name}</ThemedText>
            <CloseButton
              onPress={() => setSupplementId(undefined)}
              accessibilityLabel={t('trendChart.clearSupplementFilter')}
              style={styles.lifeStyleFilterCloseButton}
            />
          </View>
        )}
        {selectedLifeStyleFilter && (
          <View style={styles.lifeStyleFilterChip}>
            <ThemedText type="caption">{t(`common:lifeStyle.items.${selectedLifeStyleFilter.id}.shortName`)}</ThemedText>
            <ThemedText type="caption"> – {t(selectedLifeStyleFilter.value ? 'common:filter.yes' : 'common:filter.no')}</ThemedText>
            <CloseButton
              onPress={() => setSelectedLifeStyleFilter(undefined)}
              accessibilityLabel={t('trendChart.clearLifeStyleFilter')}
              style={styles.lifeStyleFilterCloseButton}
            />
          </View>
        )}
      </View>

      {!!chartGeometry && (
        <>
          <LogTrack
            kind="lifestyle"
            days={periodLifeStyleDays.map(([date, day]) => ({ date, count: Object.values(day).filter(Boolean).length }))}
            selectedDate={lifeStyleDate}
            width={chartWidth}
            getXForDate={chartGeometry.getXForDate}
            onSelect={setSelectedDate}
            onTouch={selectDateAtX}
          />
          <LogTrack
            kind="supplement"
            days={supplements.days}
            selectedDate={lifeStyleDate}
            width={chartWidth}
            getXForDate={chartGeometry.getXForDate}
            onSelect={setSelectedDate}
            onTouch={selectDateAtX}
          />

          <View
            testID="metric-chart-lifestyle-details"
            style={[styles.lifeStyleDetails, { backgroundColor: colors.cardBackground, borderColor: colors.borderLight }]}
          >
            <View style={styles.lifeStyleDetailHeader}>
              <IconSymbol name="book" size={40} color={lifeStyleChartColors.marker} />
              <View style={styles.lifeStyleDetailLabel}>
                <ThemedText type="defaultSemiBold">{t('trendChart.lifeStyleLog')}</ThemedText>
                <ThemedText type="caption" style={{ color: colors.textMuted }}>
                  {formatShortDate(lifeStyleDate)} {lifeStyleDate.slice(0, 4)}
                </ThemedText>
              </View>
            </View>
            <View style={[styles.lifeStyleDivider, { backgroundColor: colors.borderLight }]} />
            {selectedLifeStyleIds.length === 0 ? (
              <ThemedText type="caption" style={{ color: colors.textMuted }}>
                {t('trendChart.noLifeStyleEntries')}
              </ThemedText>
            ) : (
              <View style={styles.lifeStyleDetailRows}>
                {selectedLifeStyleIds.map(id => {
                  const value = lifeStyleDay[id]?.value === true;
                  const selected = isLifeStyleFilterSelected(id, value);
                  const name = t(`common:lifeStyle.items.${id}.name`);
                  const answer = t(value ? 'common:filter.yes' : 'common:filter.no');
                  return (
                    <View key={id} style={[styles.lifeStyleDetailRow, selected && styles.selectedLifeStyleDetailRow]}>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`${name}, ${answer}`}
                        accessibilityState={{ selected }}
                        onPress={() => toggleLifeStyleFilter(id, value)}
                        style={styles.lifeStyleDetailSelection}
                      >
                        <LifeStyleFactorTitle name={name} onInfoPress={() => setLifeStyleInfoFactor(id)} />
                        <ThemedText type="defaultSemiBold">{answer}</ThemedText>
                      </Pressable>
                    </View>
                  );
                })}
              </View>
            )}
            {periodLifeStyleFilters.length > 0 && (
              <>
                <View style={[styles.lifeStyleDivider, { backgroundColor: colors.borderLight }]} />
                <Collapsible
                  initialCollapsed
                  title={t('trendChart.periodLifeStyleFactors')}
                  titleType="caption"
                  chevronPosition="right"
                  headingStyle={styles.otherLifeStyleHeading}
                  contentStyle={styles.otherLifeStyleRows}
                >
                  {periodLifeStyleFilters.map(({ id, answers }) => {
                    const name = t(`common:lifeStyle.items.${id}.shortName`);
                    return (
                      <View key={id} style={styles.otherLifeStyleRow}>
                        <LifeStyleFactorTitle name={name} onInfoPress={() => setLifeStyleInfoFactor(id)} />
                        {answers.map(({ value, count }) => {
                          const disabled = count === 0;
                          const selected = !disabled && isLifeStyleFilterSelected(id, value);
                          const mutedText = disabled && dynamicStyles.subtitleText;
                          const answer = t(value ? 'common:filter.yes' : 'common:filter.no');
                          const days = t('trendChart.lifeStyleDayCount', { count });
                          return (
                            <Pressable
                              key={String(value)}
                              accessibilityRole="button"
                              accessibilityLabel={`${name}, ${answer}, ${days}`}
                              accessibilityState={{ selected, disabled }}
                              disabled={disabled}
                              onPress={() => toggleLifeStyleFilter(id, value)}
                              style={[
                                styles.lifeStyleDayCountChip,
                                selected && styles.selectedLifeStyleDayCountChip,
                                disabled && styles.disabledLifeStyleDayCountChip,
                              ]}
                            >
                              <ThemedText type="caption" style={[styles.lifeStyleDayCountAnswer, mutedText]}>
                                {answer}
                              </ThemedText>
                              <ThemedText type="caption" style={mutedText}>
                                {days}
                              </ThemedText>
                            </Pressable>
                          );
                        })}
                      </View>
                    );
                  })}
                </Collapsible>
              </>
            )}
          </View>
          <SupplementLogDetails
            dateLabel={`${formatShortDate(lifeStyleDate)} ${lifeStyleDate.slice(0, 4)}`}
            entries={takenDates[lifeStyleDate] ?? []}
            items={supplements.items}
            selectedId={supplementId}
            onSelect={toggleSupplement}
          />
        </>
      )}

      {!!onViewRegisteredValues && (
        <AppButton onPress={onViewRegisteredValues} title={t('trendChart.viewRegisteredValues')} variant="secondary" style={styles.ctaButton} />
      )}
      {lifeStyleInfoFactor && <LifeStyleFactorBottomSheet factor={lifeStyleInfoFactor} onClose={() => setLifeStyleInfoFactor(undefined)} />}
    </View>
  );
}

const styles = StyleSheet.create({
  fullscreen: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  chartTitleRow: { flexDirection: 'row', alignItems: 'center', minHeight: 48 },
  chartTitle: { flex: 1 },
  expandButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  downChevron: { transform: [{ rotate: '90deg' }] },
  lifeStyleDetails: { marginTop: 8, borderWidth: 1, borderRadius: 12, padding: 12, gap: 8 },
  lifeStyleDetailHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  lifeStyleDivider: { height: StyleSheet.hairlineWidth, marginVertical: 4 },
  lifeStyleDetailRows: { gap: 2 },
  lifeStyleDetailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: 'transparent',
    borderRadius: 6,
  },
  lifeStyleDetailSelection: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 },
  selectedLifeStyleDetailRow: {
    backgroundColor: lifeStyleChartColors.selectedRow,
    borderColor: lifeStyleChartColors.marker,
  },
  otherLifeStyleHeading: { minHeight: 44 },
  otherLifeStyleRows: { marginLeft: 0, gap: 8 },
  otherLifeStyleRow: { minHeight: 44, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 8 },
  lifeStyleDayCountChip: {
    alignItems: 'center',
    justifyContent: 'center',
    borderColor: lifeStyleChartColors.selectedRow,
    borderWidth: 1,
    borderRadius: 12,
    width: 76,
    minHeight: 48,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  selectedLifeStyleDayCountChip: {
    backgroundColor: lifeStyleChartColors.selectedRow,
    borderColor: lifeStyleChartColors.marker,
  },
  disabledLifeStyleDayCountChip: {
    borderColor: lifeStyleChartColors.disabledChipBorder,
  },
  lifeStyleDayCountAnswer: { fontWeight: '700' },
  lifeStyleFilterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: lifeStyleChartColors.selectedRow,
    borderRadius: 14,
    paddingLeft: 8,
  },
  lifeStyleFilterCloseButton: { width: 28, height: 28 },
  lifeStyleDetailLabel: { flex: 1 },
  lifeStyleRow: { height: 24, marginTop: 8, position: 'relative' },
  lifeStyleIcon: { position: 'absolute', left: 0, top: 4 },
  lifeStyleTrack: { marginLeft: CHART_FRAME_OFFSET },
  tooltipRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  tooltipValue: { flexShrink: 1 },
  tooltip: { position: 'absolute', top: 8, left: 8, maxWidth: '85%', borderWidth: 1, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 6 },
  loadingChart: { alignItems: 'center', justifyContent: 'center' },
  container: {
    marginTop: 20,
    paddingTop: 16,
    borderTopWidth: 1,
  },
  header: {
    gap: 12,
    marginBottom: 12,
  },
  pillTint: { opacity: 0.14 },
  pillLabel: { flexShrink: 1 },
  comparisonPill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    maxWidth: '100%',
    gap: 6,
    marginTop: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 24,
    overflow: 'hidden',
  },
  periodControls: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 12 },
  seriesButton: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44, paddingHorizontal: 12, borderWidth: 1, borderRadius: 10 },
  summary: {
    flexDirection: 'row',
    gap: 10,
  },
  summaryItem: {
    flex: 1,
  },
  chartRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 8,
    marginLeft: CHART_ROW_MARGIN_LEFT,
  },
  yAxisColumn: {
    width: Y_AXIS_COLUMN_WIDTH,
    marginRight: Y_AXIS_COLUMN_MARGIN_RIGHT,
    position: 'relative',
  },
  yAxisUnit: {
    position: 'absolute',
    right: 0,
    textAlign: 'right',
  },
  yAxisValue: {
    position: 'absolute',
    right: 0,
    textAlign: 'right',
  },
  chartFrame: {
    minHeight: 180,
    borderWidth: 1,
    borderRadius: 18,
    overflow: 'hidden',
    flex: 1,
    maxWidth: '100%',
    width: '100%',
  },
  axisLabels: {
    position: 'relative',
    height: 18,
    marginTop: 6,
    marginLeft: CHART_FRAME_OFFSET,
  },
  axisLabelItem: {
    position: 'absolute',
    width: X_AXIS_LABEL_WIDTH,
  },
  axisLabelText: {
    textAlign: 'center',
  },
  ctaButton: {
    marginTop: 12,
  },
  emptyState: {
    ...StyleSheet.absoluteFill,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
  },
  emptyIconFrame: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyChartFrame: {
    justifyContent: 'center',
  },
  legend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 12,
    marginTop: 8,
  },

  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },

  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
});
