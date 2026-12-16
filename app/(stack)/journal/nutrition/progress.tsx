import { useRouter } from 'expo-router';
import { useTheme } from 'expo-router/react-navigation';
import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { GestureDetector, useNativeGesture, usePanGesture, useSimultaneousGestures } from 'react-native-gesture-handler';

import { Collapsible } from '@/components/Collapsible';
import DailyProgressWeek from '@/components/journal/progress/DailyProgressWeek';
import PastWeeksProgress, { PastWeekProgress } from '@/components/journal/progress/PastWeekProgress';
import ProgressDateNavigator from '@/components/journal/progress/ProgressDateNavigator';
import ProgressTipHeader from '@/components/journal/progress/ProgressTipHeader';
import { ThemedText } from '@/components/ThemedText';
import TipTarget from '@/components/TipTarget';
import Badge from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import Container from '@/components/ui/Container';
import { useNutritionTipTargets } from '@/hooks/nutrition/useNutritionTipTargets';
import { useProgressWeeks } from '@/hooks/useWeekProgress';
import { tips } from '@/locales/tips';
import { getNutritionCompletion, restoreCompletedNutritionTargets } from '@/services/targetProgress/completedNutritionProgress';
import { aggregateWeeklyNutritionTracking, getWeeklyNutritionValueCount } from '@/services/targetProgress/nutritionTracking';
import type { TipTargetItem, WeeklyNutritionTracking, WeeklyTrackingItem } from '@/src/context/storage/nutrition/nutritionTypes';
import { useStorage } from '@/src/context/StorageContext';
import { NutritionTargetPeriod } from '@/types/nutrition/nutritionTargets';
import { formatMonthDay, fromDateKey, toDateKey } from '@/utils/dateUtils';
import { getNutritionPlansForDate } from '@/utils/nutritionPlansForDate';

const getWeeklyProgressText = (tipId: string, weekStartISO: string, weeklyNutritionTracking: WeeklyNutritionTracking): string | null => {
  const tip = tips.find(candidate => candidate.id === tipId);

  if (!tip) {
    return null;
  }

  const trackingTargets = (tip.trackingTargets ?? []).filter(target => Number.isFinite(target.amount) && (target.amount ?? 0) > 0);

  if (trackingTargets.length === 0) {
    return null;
  }

  const weekData = aggregateWeeklyNutritionTracking(weeklyNutritionTracking, weekStartISO);

  const getActual = (trackingKey: string): number => getWeeklyNutritionValueCount(weekData[trackingKey]);

  const preferredTarget = trackingTargets.find(target => getActual(target.trackingKey) < (target.amount ?? 0)) ?? trackingTargets[0];
  const amount = preferredTarget.amount ?? 0;
  const actual = getActual(preferredTarget.trackingKey);
  return `${Math.round(actual)}/${Math.round(amount)}`;
};

// ── Types ──────────────────────────────────────────────────────────────────────

type TipHistoryItem = {
  tipId: string;
  title: string;
  period: NutritionTargetPeriod;
  startedAt: string;
  endedAt?: string;
};

// ── Component ──────────────────────────────────────────────────────────────────

const isDateKeyBefore = (a: string, b: string): boolean => a < b;
const PARTIAL_PROGRESS_ICON = '◐';

const toWeeklyTrackingItems = (value: WeeklyTrackingItem[] | number | undefined): WeeklyTrackingItem[] | undefined => {
  if (!Array.isArray(value)) {
    return undefined;
  }

  return value;
};

const getTargetRatio = (targets: TipTargetItem[] | undefined): number => {
  if (!targets || targets.length === 0) {
    return 0;
  }

  const total = targets.reduce((sum, target) => {
    if (target.amount <= 0) {
      return sum;
    }

    return sum + Math.min(target.actual / target.amount, 1);
  }, 0);

  return total / targets.length;
};

export default function NutritionProgressScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { t, i18n } = useTranslation();
  const { plans, archivedPlans, nutritionCompletions: nutritionXpClaims, weeklyNutritionTracking } = useStorage();
  const language = i18n.resolvedLanguage ?? i18n.language;

  const {
    weeks: pastWeeks,
    selectedWeek,
    selectedWeekStart,
    setSelectedWeekStart,
    dayLabels,
    dateRangeLabel,
    goBackWeeks,
    goForwardWeeks,
    canGoForward,
  } = useProgressWeeks(language);

  const [selectedTipDay, setSelectedTipDay] = useState<string>('');

  const goToOlderWeeks = () => {
    goBackWeeks();
    setSelectedTipDay('');
  };

  const goToNewerWeeks = () => {
    if (!canGoForward) return;
    goForwardWeeks();
    setSelectedTipDay('');
  };

  const nativeScroll = useNativeGesture();
  const weekSwipe = usePanGesture({
    maxPointers: 1,
    activeOffsetX: [-20, 20],
    failOffsetY: [-16, 16],
    runOnJS: true,
    onDeactivate: ({ translationX, translationY, canceled }) => {
      if (canceled || Math.abs(translationX) < 55 || Math.abs(translationX) <= Math.abs(translationY)) return;
      if (translationX > 0) goToOlderWeeks();
      else goToNewerWeeks();
    },
  });
  const pageGesture = useSimultaneousGestures(nativeScroll, weekSwipe);

  const progressDateKeys = useMemo(() => Array.from(new Set(pastWeeks.flatMap(week => week.days))), [pastWeeks]);

  const nutritionTargetsByDate = useNutritionTipTargets(progressDateKeys);

  const todayKey = useMemo(() => toDateKey(new Date()), []);

  const plansByDate = useMemo(
    () =>
      new Map(
        progressDateKeys
          .filter(dateKey => dateKey <= todayKey)
          .map(dateKey => [dateKey, getNutritionPlansForDate(dateKey, plans?.nutrition, archivedPlans?.nutrition)])
      ),
    [progressDateKeys, todayKey, plans?.nutrition, archivedPlans?.nutrition]
  );

  const isTipActiveOn = (tipId: string, dateKey: string) => plansByDate.get(dateKey)?.some(plan => plan.tipId === tipId) ?? false;

  const trackedTips = useMemo<TipHistoryItem[]>(() => {
    const selectedPlans = new Map<string, ReturnType<typeof getNutritionPlansForDate>[number]>();
    for (const dateKey of new Set([...selectedWeek.days, ...progressDateKeys])) {
      for (const entry of plansByDate.get(dateKey) ?? []) {
        if (!selectedPlans.has(entry.tipId)) selectedPlans.set(entry.tipId, entry);
      }
    }
    const activeTipIds = new Set((plans?.nutrition ?? []).map(entry => entry.tipId));
    const visibleTips = [...selectedPlans.values()].flatMap(entry => {
      const tip = tips.find(candidate => candidate.id === entry.tipId);
      if (!tip?.targetPeriod) return [];
      return [
        {
          tipId: entry.tipId,
          title: t(`tips:${entry.tipId}.title`),
          period: tip.targetPeriod as NutritionTargetPeriod,
          startedAt: entry.startedAt,
          endedAt: 'endedAt' in entry ? entry.endedAt : undefined,
        },
      ];
    });
    return visibleTips.sort((left, right) => {
      const activeOrder = Number(activeTipIds.has(right.tipId)) - Number(activeTipIds.has(left.tipId));
      return activeOrder || left.title.localeCompare(right.title, language);
    });
  }, [language, plans?.nutrition, plansByDate, progressDateKeys, selectedWeek.days, t]);

  const dailyTips = useMemo(() => trackedTips.filter(tip => tip.period === 'daily'), [trackedTips]);
  const weeklyTips = useMemo(() => trackedTips.filter(tip => tip.period === 'weekly'), [trackedTips]);

  const isClaimed = (tipId: string, period: NutritionTargetPeriod, key: string) => !!nutritionXpClaims?.[`${tipId}|${period}|${key}`];

  const getProgressColor = (actual: number, total: number): string => {
    if (!Number.isFinite(actual) || !Number.isFinite(total) || total <= 0 || actual <= 0) {
      return colors.textMuted;
    }
    if (actual < total) return colors.goldSoft;
    return colors.accentColor;
  };

  React.useEffect(() => {
    setSelectedTipDay(todayKey);
  }, [todayKey]);

  const getStreakStatus = (tipId: string): { streak: number; isYesterdayStreak: boolean } => {
    const today = new Date();
    const todayDateKey = toDateKey(today);

    const startFrom = new Date(today);
    let isYesterdayStreak = false;

    if (!isClaimed(tipId, 'daily', todayDateKey)) {
      startFrom.setDate(startFrom.getDate() - 1);
      const yesterdayKey = toDateKey(startFrom);
      if (!isClaimed(tipId, 'daily', yesterdayKey)) {
        return { streak: 0, isYesterdayStreak: false };
      }
      isYesterdayStreak = true;
    }

    let streak = 0;
    const cursor = new Date(startFrom);
    while (true) {
      const key = toDateKey(cursor);
      if (!isClaimed(tipId, 'daily', key)) break;
      streak++;
      cursor.setDate(cursor.getDate() - 1);
    }

    return { streak, isYesterdayStreak };
  };

  const toggleSelectedTipDay = (dateKey: string, isDisabled: boolean) => {
    if (isDisabled) return;
    setSelectedTipDay(prev => (prev === dateKey ? '' : dateKey));
  };

  const renderDailyTip = (tip: TipHistoryItem) => {
    const startDateKey = toDateKey(new Date(tip.startedAt));
    const weekBeforeStart = isDateKeyBefore(selectedWeek.end, startDateKey);
    const startLabel = formatMonthDay(fromDateKey(startDateKey), language);
    const isStartWeek = selectedWeek.start <= startDateKey && startDateKey <= selectedWeek.end;
    const endDateKey = tip.endedAt ? toDateKey(new Date(tip.endedAt)) : undefined;
    const endLabel = endDateKey && endDateKey <= selectedWeek.end ? formatMonthDay(fromDateKey(endDateKey), language) : undefined;
    const { streak, isYesterdayStreak } = getStreakStatus(tip.tipId);
    const visibleDays = selectedWeek.days.filter((d: string) => isTipActiveOn(tip.tipId, d));
    const claimedDays = visibleDays.filter((d: string) => isClaimed(tip.tipId, 'daily', d));
    const claimedCount = claimedDays.length;
    const isSelectedDayBeforeStart = !!selectedTipDay && isDateKeyBefore(selectedTipDay, startDateKey);
    const selectedDayTargets = selectedTipDay ? (nutritionTargetsByDate[selectedTipDay]?.[tip.tipId] ?? []) : [];

    const pastWeekProgress: PastWeekProgress[] = pastWeeks.map(week => {
      const pastDays = week.days.filter(dateKey => isTipActiveOn(tip.tipId, dateKey));

      return {
        start: week.start,
        label: week.label,
        completed: pastDays.filter(dateKey => isClaimed(tip.tipId, 'daily', dateKey)).length,
        total: pastDays.length,
        days: week.days.map(dateKey => {
          const disabled = !isTipActiveOn(tip.tipId, dateKey);
          const fulfilled = !disabled && isClaimed(tip.tipId, 'daily', dateKey);
          const ratio = getTargetRatio(nutritionTargetsByDate[dateKey]?.[tip.tipId]);

          return {
            date: dateKey,
            ratio: fulfilled ? 1 : ratio,
            fulfilled,
            disabled,
          };
        }),
      };
    });

    return (
      <Card key={tip.tipId} style={styles.tipCard} transparent={false}>
        <ProgressTipHeader
          tipId={tip.tipId}
          title={tip.title}
          progress={visibleDays.length ? `${claimedCount}/${visibleDays.length}` : '–'}
          progressColor={getProgressColor(claimedCount, visibleDays.length)}
        />
        <ThemedText type="caption" style={[styles.selectedWeekRange, { color: colors.textMuted }]}>
          {selectedWeek.label}
          {(isStartWeek || weekBeforeStart) && (
            <ThemedText type="pill" style={{ color: colors.goldSuperSoft }}>
              {` • ${t('journal:progress.startsOn', { date: startLabel })}`}
            </ThemedText>
          )}
          {endLabel && (
            <ThemedText type="pill" style={{ color: colors.goldSuperSoft }}>
              {` • ${t('journal:progress.endsOn', { date: endLabel })}`}
            </ThemedText>
          )}
        </ThemedText>
        <DailyProgressWeek
          days={selectedWeek.days}
          dayLabels={dayLabels}
          todayKey={todayKey}
          selectedDate={selectedTipDay}
          startDate={startDateKey}
          getStatus={dateKey => {
            if (!isTipActiveOn(tip.tipId, dateKey)) return { state: 'disabled', ratio: 0 };
            const fulfilled = isClaimed(tip.tipId, 'daily', dateKey);
            const ratio = getTargetRatio(nutritionTargetsByDate[dateKey]?.[tip.tipId]);

            if (fulfilled) {
              return {
                state: 'fulfilled',
                ratio: 1,
              };
            }
            if (ratio > 0) {
              return {
                state: 'partial',
                ratio,
              };
            }

            return {
              state: 'none',
              ratio: 0,
            };
          }}
          onSelectDate={dateKey => toggleSelectedTipDay(dateKey, dateKey > todayKey)}
        />
        {isSelectedDayBeforeStart && !weekBeforeStart && (
          <ThemedText type="default" style={[styles.notActiveText, styles.selectedDayInfoText, { color: colors.textMuted }]}>
            {t('journal:progress.notActiveStarts', { date: startLabel })}
          </ThemedText>
        )}
        {!!selectedTipDay && !isSelectedDayBeforeStart && selectedDayTargets.length > 0 && (
          <View style={styles.weekSummaryBlock}>
            {selectedDayTargets.map(target => (
              <TipTarget
                key={`${tip.tipId}-${selectedTipDay}-${target.tag}`}
                tip={{ tipId: tip.tipId, title: tip.title, dateKey: selectedTipDay }}
                target={target}
                colors={colors}
              />
            ))}
          </View>
        )}
        {visibleDays.length > 0 && streak > 0 && (
          <Badge style={[styles.streakBadge, { backgroundColor: colors.accentWeak }]}>
            <View style={styles.streakMainRow}>
              <ThemedText type="explainer" style={styles.streakBadgeText}>
                {'🔥 '}
                {t('journal:progress.currentStreak')}
              </ThemedText>
              <ThemedText type="default" style={[styles.streakBadgeText, { color: colors.primary }]}>
                {t('journal:progress.currentStreakDays', { count: streak })}
              </ThemedText>
            </View>
            {isYesterdayStreak && (
              <ThemedText type="explainer" style={[styles.streakReminderText]}>
                {t('journal:progress.streakReminder')}
              </ThemedText>
            )}
          </Badge>
        )}
        <ThemedText type="explainer" style={[styles.pastWeeksHeading]}>
          {t('journal:progress.last4Weeks')}
        </ThemedText>
        <PastWeeksProgress
          weeks={pastWeekProgress}
          selectedWeekStart={selectedWeekStart ?? pastWeeks[3].start}
          daysLabel={t('journal:progress.days')}
          onSelectWeek={weekStart => {
            setSelectedWeekStart(weekStart);
            setSelectedTipDay('');
          }}
        />
        {visibleDays.length === 0 && <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: colors.overlayDark }]} />}
      </Card>
    );
  };

  const renderWeeklyTip = (tip: TipHistoryItem) => {
    const activeInSelectedWeek = selectedWeek.days.some(dateKey => isTipActiveOn(tip.tipId, dateKey));
    const startDateKey = toDateKey(new Date(tip.startedAt));
    const endDateKey = tip.endedAt ? toDateKey(new Date(tip.endedAt)) : undefined;
    const weekData = aggregateWeeklyNutritionTracking(weeklyNutritionTracking, selectedWeek.start);
    const tipObj = tips.find(candidate => candidate.id === tip.tipId);
    const summaryTargets: TipTargetItem[] = [];

    for (const target of tipObj?.trackingTargets ?? []) {
      const value = weekData[target.trackingKey];
      const actual = getWeeklyNutritionValueCount(value);

      const amount = target.amount ?? 0;
      if (amount <= 0) {
        continue;
      }

      summaryTargets.push({
        tag: target.trackingKey,
        unit: target.unit,
        period: 'weekly',
        amount,
        actual,
        foodActual: actual,
        supplementActual: 0,
        isMet: actual >= amount,
        label: t(`journal:nutritionLogger.weeklyTrackingLabels.${target.trackingKey}`),
        trackedItems: toWeeklyTrackingItems(value),
      });
    }

    return (
      <Card key={tip.tipId} style={styles.tipCard} transparent={false}>
        <ProgressTipHeader tipId={tip.tipId} title={tip.title} />
        {!activeInSelectedWeek && (
          <ThemedText type="caption" style={[styles.selectedWeekRange, { color: colors.textMuted }]}>
            {selectedWeek.label}
            {selectedWeek.end < startDateKey && (
              <ThemedText type="pill" style={{ color: colors.goldSuperSoft }}>
                {` • ${t('journal:progress.startsOn', { date: formatMonthDay(fromDateKey(startDateKey), language) })}`}
              </ThemedText>
            )}
            {endDateKey && endDateKey < selectedWeek.start && (
              <ThemedText type="pill" style={{ color: colors.goldSuperSoft }}>
                {` • ${t('journal:progress.endsOn', { date: formatMonthDay(fromDateKey(endDateKey), language) })}`}
              </ThemedText>
            )}
          </ThemedText>
        )}
        <View style={styles.weekStatusRow}>
          {pastWeeks.map(week => {
            const activeInWeek = week.days.some(dateKey => isTipActiveOn(tip.tipId, dateKey));
            const fulfilled = activeInWeek && isClaimed(tip.tipId, 'weekly', week.start);
            const weekProgressText = activeInWeek ? getWeeklyProgressText(tip.tipId, week.start, weeklyNutritionTracking) : null;
            let weekProgressColor = colors.textMuted;
            let weekActual = 0;
            if (weekProgressText) {
              const [actualRaw, amountRaw] = weekProgressText.split('/');
              const actual = Number(actualRaw);
              const amount = Number(amountRaw);
              weekActual = actual;
              weekProgressColor = getProgressColor(actual, amount);
            }
            const hasPartialProgress = weekActual > 0;
            const isSelected = (selectedWeekStart ?? pastWeeks[3].start) === week.start;
            let weekStatusIconColor = colors.textMuted;
            if (fulfilled) {
              weekStatusIconColor = colors.primary;
            } else if (hasPartialProgress) {
              weekStatusIconColor = colors.goldSoft;
            }
            let weekStatusIcon = activeInWeek ? '✗' : '–';
            if (fulfilled) {
              weekStatusIcon = '✓';
            } else if (hasPartialProgress) {
              weekStatusIcon = PARTIAL_PROGRESS_ICON;
            }
            return (
              <TouchableOpacity
                key={`${tip.tipId}-${week.start}`}
                onPress={() => setSelectedWeekStart(week.start)}
                style={[
                  styles.weekStatusCell,
                  { backgroundColor: isSelected ? colors.background : colors.secondaryBackground, borderColor: colors.textWeak },
                  isSelected && styles.weekStatusCellSelected,
                  isSelected && { borderColor: colors.primary },
                ]}
              >
                <ThemedText type="caption" style={[styles.weekStatusDate, { color: colors.textMuted }]}>
                  {week.label}
                </ThemedText>
                <View
                  style={[
                    styles.weekStatusIconRing,
                    {
                      backgroundColor: fulfilled ? colors.accentWeak : colors.overlayLight,
                    },
                  ]}
                >
                  <ThemedText style={[styles.weekStatusIcon, { color: weekStatusIconColor }]}>{weekStatusIcon}</ThemedText>
                </View>
                <ThemedText type="explainer" style={[styles.weekStatusProgress, { color: weekProgressColor }]}>
                  {weekProgressText}
                </ThemedText>
              </TouchableOpacity>
            );
          })}
        </View>

        {activeInSelectedWeek && (
          <View style={styles.weekSummaryBlock}>
            {restoreCompletedNutritionTargets(summaryTargets, getNutritionCompletion(nutritionXpClaims, tip.tipId, 'weekly', selectedWeek.start)).map(
              target => (
                <TipTarget key={`${tip.tipId}-${target.tag}-${target.period}`} tip={tip} target={target} colors={colors} />
              )
            )}
          </View>
        )}
        {!activeInSelectedWeek && <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: colors.overlayDark }]} />}
      </Card>
    );
  };

  return (
    <Container
      background="default"
      showBackButton
      headerTitle={t('journal:progress.title')}
      onBackPress={() => router.back()}
      scrollable={false}
      contentContainerStyle={styles.containerContent}
    >
      <GestureDetector gesture={pageGesture}>
        <ScrollView contentContainerStyle={styles.content} stickyHeaderIndices={[0]}>
          <View style={[styles.stickyHeader, { backgroundColor: colors.background }]}>
            <ProgressDateNavigator label={dateRangeLabel} canGoForward={canGoForward} onBack={goToOlderWeeks} onForward={goToNewerWeeks} />
          </View>

          {dailyTips.length > 0 && (
            <Collapsible title={t('journal:nutritionLogger.periodDaily')} titleType="title3" contentStyle={styles.collapsibleContent}>
              {dailyTips.map(renderDailyTip)}
            </Collapsible>
          )}

          {weeklyTips.length > 0 && (
            <Collapsible title={t('journal:nutritionLogger.periodWeekly')} titleType="title3" contentStyle={styles.collapsibleContent}>
              {weeklyTips.map(renderWeeklyTip)}
            </Collapsible>
          )}

          {trackedTips.length === 0 && (
            <ThemedText type="caption" style={{ color: colors.textMuted }}>
              {t('journal:progress.noTargets')}
            </ThemedText>
          )}
        </ScrollView>
      </GestureDetector>
    </Container>
  );
}

const styles = StyleSheet.create({
  containerContent: { flex: 1, paddingTop: 94, paddingBottom: 0 },
  stickyHeader: { paddingBottom: 1 },
  content: {
    paddingBottom: 40,
    gap: 8,
  },
  dateRangeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 8,
  },
  dateRange: {
    textAlign: 'center',
  },
  navArrow: {
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  periodHeading: {
    marginTop: 8,
    textTransform: 'capitalize',
  },
  collapsibleContent: {
    marginLeft: 0,
    marginTop: 4,
    gap: 12,
  },
  tipCard: {
    marginBottom: 0,
    overflow: 'hidden',
  },
  tipTitle: {
    flex: 1,
    marginBottom: 0,
  },
  tipHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
    gap: 8,
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tipCount: {
    marginRight: 2,
  },
  selectedWeekRange: {
    fontSize: 11,
    marginBottom: 6,
    marginTop: -10,
  },
  notActiveText: {
    marginBottom: 10,
  },
  selectedDayInfoText: {
    marginTop: 10,
    marginBottom: 0,
  },
  weekRow: {
    flexDirection: 'row',
    gap: 6,
    justifyContent: 'space-between',
  },
  dayColumn: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
    maxWidth: 36,
  },
  dayLabel: {
    fontSize: 10,
    textAlign: 'center',
  },
  dayLabelUnderlined: {
    textDecorationLine: 'underline',
  },
  dayCell: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayCellSelected: {
    borderWidth: 1.5,
  },
  dayCellBeforeStart: {
    opacity: 0.6,
  },
  dayCellIcon: {
    fontSize: 16,
    fontWeight: '700',
  },
  dayCellArrow: {
    marginTop: -14,
  },
  pastWeeksHeading: {
    marginTop: 10,
    marginBottom: 4,
  },
  streakBadge: {
    alignSelf: 'flex-start',
    borderRadius: 9,
    paddingHorizontal: 14,
    paddingVertical: 6,
    marginTop: 8,
    flexDirection: 'column',
    alignItems: 'flex-start',
  },
  streakBadgeText: {},
  streakMainRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  streakReminderText: {
    marginTop: 6,
  },
  pastWeeksRow: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 10,
  },
  pastWeekCell: {
    flex: 1,
    borderRadius: 8,
    borderWidth: 1,
    paddingVertical: 6,
    paddingHorizontal: 4,
    alignItems: 'center',
    gap: 2,
  },
  pastWeekCellCurrent: {
    borderWidth: 2,
  },
  pastWeekLabel: {
    fontSize: 9,
    textAlign: 'center',
  },
  pastWeekCount: {},
  pastWeekDaysLabel: {
    marginTop: -6,
  },
  miniBarRow: {
    flexDirection: 'row',
    gap: 2,
    alignItems: 'flex-end',
    height: 26,
    marginTop: 4,
    width: '100%',
  },
  miniBarTrack: {
    flex: 1,
    height: '100%',
    justifyContent: 'flex-end',
  },
  miniBarFill: {
    width: '100%',
    borderRadius: 2,
  },
  miniBarDone: {
    height: 16,
  },
  miniBarMiss: {
    height: 3,
  },
  miniBarFuture: {
    height: 0,
  },
  weekStatusRow: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 8,
  },
  weekStatusCell: {
    flex: 1,
    minHeight: 72,
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 4,
    paddingVertical: 6,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  weekStatusDate: {
    fontSize: 9,
    textAlign: 'center',
  },
  weekStatusCellSelected: {
    borderWidth: 1.5,
  },
  weekStatusIconRing: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekStatusIcon: {
    fontSize: 16,
    fontWeight: '700',
  },
  weekStatusProgress: {
    fontSize: 10,
    marginTop: -2,
  },
  weekSummaryBlock: {
    marginTop: 10,
    gap: 4,
  },
});
