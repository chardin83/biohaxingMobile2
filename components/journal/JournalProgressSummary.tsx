import { useTheme } from 'expo-router/react-navigation';
import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import type { ProgressCategory } from '@/src/context/storage/app/seenProgressStorage';
import { useStorage } from '@/src/context/StorageContext';
import { Collapsible } from '@/components/Collapsible';
import { ThemedText } from '@/components/ThemedText';
import { CloseButton } from '@/components/ui/CloseButton';
import { IconSymbol } from '@/components/ui/IconSymbol';
import type { GoalProgressDay } from '@/services/targetProgress/automaticHabitSummary';
import { getCompletedHabitGoals } from '@/services/targetProgress/completedHabitGoals';
import { formatMonthDay, fromDateKey, toDateKey } from '@/utils/dateUtils';

import JournalTipCheck from './JournalTipCheck';

type CompletedGoal = { tipId: string; trackingKey?: string };

export default function JournalProgressSummary({
  category = 'habits',
  active,
  journalFocused,
  selectedDate,
  entryRequestId,
  onSelectDate,
  onSelectGoal,
  onCloseOlderDays,
}: Readonly<{
  category?: ProgressCategory;
  active: boolean;
  journalFocused: boolean;
  selectedDate: string;
  entryRequestId?: string;
  onSelectDate: (date: string) => void;
  onSelectGoal: (tipId: string, trackingKey?: string) => void;
  onCloseOlderDays: () => void;
}>) {
  const { colors } = useTheme();
  const { t, i18n } = useTranslation();
  const { automaticHabitSummary, dailyHabitTracking, markProgressSeen, plans } = useStorage();
  const [days, setDays] = useState<GoalProgressDay[]>([]);
  const [earnedXP, setEarnedXP] = useState(0);
  const [dismissed, setDismissed] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [collapsedDate, setCollapsedDate] = useState<string>();
  const [showEntrySubtitle, setShowEntrySubtitle] = useState(false);
  const reviewedEntryRequest = useRef<string | undefined>(undefined);
  const isTraining = category === 'training';
  const unreadDays = isTraining ? automaticHabitSummary?.newTrainingGoalsByDay : automaticHabitSummary?.newHabitGoalsByDay;
  const unreadXP = (isTraining ? automaticHabitSummary?.newTrainingGoalsXP : automaticHabitSummary?.newHabitGoalsXP) ?? 0;

  useEffect(() => {
    setCollapsedDate(undefined);
    setExpanded(false);
    setShowEntrySubtitle(false);
  }, [selectedDate]);

  useEffect(() => {
    if (journalFocused) return;
    setDays([]);
    setEarnedXP(0);
    setDismissed(false);
    setExpanded(false);
    setCollapsedDate(undefined);
    setShowEntrySubtitle(false);
  }, [journalFocused]);

  useEffect(() => {
    if (!journalFocused || !active || !automaticHabitSummary?.isReady || !unreadDays?.length) return;
    setDays(previous => {
      const byDate = new Map(previous.map(day => [day.date, day]));
      for (const day of unreadDays) {
        if (day.count > (byDate.get(day.date)?.count ?? 0)) byDate.set(day.date, day);
      }
      return [...byDate.values()].sort((first, second) => second.date.localeCompare(first.date));
    });
  }, [journalFocused, active, automaticHabitSummary?.isReady, unreadDays]);

  useEffect(() => {
    if (journalFocused && active && automaticHabitSummary?.isReady) {
      setEarnedXP(previous => Math.max(previous, unreadXP));
    }
  }, [journalFocused, active, automaticHabitSummary?.isReady, unreadXP]);

  useEffect(() => {
    if (!journalFocused || !active || !automaticHabitSummary?.isReady || !entryRequestId || reviewedEntryRequest.current === entryRequestId) return;
    reviewedEntryRequest.current = entryRequestId;
    setShowEntrySubtitle(true);
    markProgressSeen(category, selectedDate).catch(console.error);
  }, [journalFocused, active, automaticHabitSummary?.isReady, entryRequestId, category, selectedDate, markProgressSeen]);

  if (!journalFocused || !active || dismissed || !days.length) return null;

  const palette = colors.dashboardSync;
  const today = new Date();
  const todayKey = toDateKey(today);
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayKey = toDateKey(yesterday);
  const count = days.reduce((total, day) => total + day.count, 0);
  const remaining = unreadDays?.reduce((total, day) => total + day.count, 0) ?? 0;
  const selectedDay = days.find(day => day.date === selectedDate);
  const recentDays = days.slice(0, 2);
  const visibleDays = selectedDay && !recentDays.includes(selectedDay) ? [...recentDays, selectedDay].sort((a, b) => b.date.localeCompare(a.date)) : recentDays;
  const olderDays = days.slice(2).filter(day => day.date !== selectedDate);
  const visibleTipIds = new Set(
    plans[isTraining ? 'training' : 'other']
      .filter(plan => Number.isFinite(Date.parse(plan.startedAt)) && toDateKey(new Date(plan.startedAt)) <= selectedDate)
      .map(plan => plan.tipId)
  );
  const completedGoals: CompletedGoal[] = isTraining
    ? (automaticHabitSummary?.trainingGoalCompletions?.filter(goal => goal.date === selectedDate) ?? [])
    : getCompletedHabitGoals(dailyHabitTracking, selectedDate);

  const renderDay = (day: GoalProgressDay) => {
    const date = formatMonthDay(fromDateKey(day.date), i18n.resolvedLanguage ?? i18n.language);
    let label = date;
    if (day.date === todayKey) label = t('journal:otherTips.progressSummary.today', { date });
    if (day.date === yesterdayKey) label = t('journal:otherTips.progressSummary.yesterday', { date });
    const selected = day.date === selectedDate;
    const isOpen = selected && collapsedDate !== selectedDate;
    return (
      <View key={day.date} style={selected && [styles.selectedDay, { backgroundColor: palette.progressRowBackground }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ selected, expanded: isOpen }}
          onPress={() => {
            setCollapsedDate(isOpen ? day.date : undefined);
            onSelectDate(day.date);
            if (!selected && expanded) onCloseOlderDays();
          }}
          style={[styles.row, styles.dateButton]}
        >
          <ThemedText style={[styles.date, { color: palette.text }]}>{label}</ThemedText>
          {day.count > 0 && (
            <ThemedText type="defaultSemiBold" style={{ color: palette.journalGoalCount }}>
              {t('journal:otherTips.progressSummary.dayCount', { count: day.count })}
            </ThemedText>
          )}
          <IconSymbol
            name="chevron.right"
            size={24}
            color={colors.primary}
            style={selected ? { transform: [{ rotate: isOpen ? '-90deg' : '90deg' }] } : undefined}
          />
        </Pressable>
        {isOpen && (
          <View style={styles.dayDetails}>
            <View style={[styles.divider, { backgroundColor: palette.innerBorder }]} />
            {completedGoals.length ? (
              completedGoals.map(({ tipId, trackingKey }) => {
                const titleKey = `tips:${tipId}.title`;
                const key = trackingKey ? `${tipId}|${trackingKey}` : tipId;
                const goalLabel = (
                  <>
                    <JournalTipCheck size={19} circleColor={colors.primary} />
                    <ThemedText style={[styles.date, { color: palette.text }]}>
                      {t(trackingKey ? [`tips:${tipId}.habitTargets.${trackingKey}`, titleKey] : titleKey, { defaultValue: tipId })}
                    </ThemedText>
                  </>
                );
                if (!visibleTipIds.has(tipId))
                  return (
                    <View key={key} style={styles.row}>
                      {goalLabel}
                    </View>
                  );
                return (
                  <Pressable key={key} accessibilityRole="button" onPress={() => onSelectGoal(tipId, trackingKey)} style={[styles.row, styles.goalButton]}>
                    {goalLabel}
                    <IconSymbol name="chevron.right" size={24} color={colors.primary} />
                  </Pressable>
                );
              })
            ) : (
              <ThemedText type="caption" style={{ color: palette.text }}>
                {t(isTraining ? 'journal:otherTips.progressSummary.noCompletedTrainingGoals' : 'journal:otherTips.progressSummary.noCompletedGoals')}
              </ThemedText>
            )}
          </View>
        )}
      </View>
    );
  };

  return (
    <View style={[styles.card, isTraining && styles.trainingCard, { backgroundColor: palette.progressBackground, borderColor: palette.progressBorder }]}>
      <View style={styles.row}>
        <View style={[styles.icon, { backgroundColor: palette.iconBackground }]}>
          <IconSymbol name={isTraining ? 'trainingRunning' : 'lotus'} size={29} color={palette.accent} />
        </View>
        <View style={styles.heading}>
          <View style={styles.headingTitle}>
            <ThemedText type="defaultSemiBold" style={{ color: palette.text }}>
              {t('journal:otherTips.progressSummary.title', { count })}
            </ThemedText>
            <View testID="journal-xp-badge" style={[styles.xpBadge, { backgroundColor: colors.xp }]}>
              <ThemedText type="defaultSemiBold" style={{ color: palette.xpBadgeText }}>
                {t('common:dashboard.sync.earnedXPAmount', { amount: new Intl.NumberFormat(i18n.resolvedLanguage ?? i18n.language).format(earnedXP) })}
              </ThemedText>
            </View>
          </View>
          <ThemedText type="caption" style={{ color: palette.text }}>
            {!showEntrySubtitle && remaining < count
              ? t('journal:otherTips.progressSummary.remaining', { count: remaining })
              : t('journal:otherTips.progressSummary.subtitle')}
          </ThemedText>
        </View>
        <CloseButton
          onPress={() => {
            setDismissed(true);
            markProgressSeen(category).catch(console.error);
          }}
          color={palette.accent}
          style={styles.closeButton}
        />
      </View>
      <View style={[styles.divider, { backgroundColor: palette.innerBorder }]} />
      {visibleDays.map(renderDay)}
      {olderDays.length > 0 && (
        <Collapsible
          title={t(expanded ? 'journal:otherTips.progressSummary.showFewer' : 'journal:otherTips.progressSummary.showMore')}
          titleStyle={{ color: colors.primary }}
          chevronPosition="right"
          chevronColor={colors.primary}
          headingStyle={styles.toggle}
          contentStyle={styles.olderDays}
          isOpen={expanded}
          onOpenChange={open => {
            setExpanded(open);
            if (!open) onCloseOlderDays();
          }}
        >
          {olderDays.map(renderDay)}
        </Collapsible>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1.5, borderRadius: 16, padding: 13, marginBottom: 10, gap: 10 },
  trainingCard: { marginTop: 18 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  heading: { flex: 1, gap: 2, paddingRight: 38 },
  headingTitle: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 6 },
  xpBadge: { borderRadius: 999, paddingHorizontal: 8 },
  closeButton: { position: 'absolute', top: -13, right: -13 },
  date: { flex: 1 },
  dateButton: { minHeight: 44, paddingHorizontal: 10 },
  goalButton: { minHeight: 44 },
  selectedDay: { borderRadius: 12 },
  dayDetails: { paddingHorizontal: 10, paddingBottom: 10, gap: 8 },
  icon: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
  divider: { height: StyleSheet.hairlineWidth },
  toggle: { minHeight: 44 },
  olderDays: { marginLeft: 0, marginTop: 0, gap: 10 },
});
