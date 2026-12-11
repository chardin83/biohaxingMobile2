import { useTheme } from 'expo-router/react-navigation';
import React, { forwardRef, useEffect, useImperativeHandle, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { Calendar, type CalendarProps, LocaleConfig } from 'react-native-calendars';

import { ThemedText } from '@/components/ThemedText';
import { IconSymbol } from '@/components/ui/IconSymbol';
import { useHabitTracking } from '@/hooks/useHabitTracking';
import { tips } from '@/locales/tips';
import { useStorage } from '@/src/context/StorageContext';
import { globalStyles } from '@/src/theme/globalStyles';
import { getFirstDayOfWeek, getLocalizedWeekdayLabels, toDateKey } from '@/utils/dateUtils';

const addDays = (dateString: string, days: number): string => {
  const date = new Date(`${dateString}T12:00:00`);

  date.setDate(date.getDate() + days);

  return toDateKey(date);
};

const isAfterDate = (dateString: string, maxDate: string): boolean => dateString > maxDate;

const formatDayLabel = (dateString: string, language: string): string => {
  const date = new Date(`${dateString}T12:00:00`);

  return date.toLocaleDateString(language, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};

const buildIntlJournalLocale = (language: string, todayLabel: string) => {
  const baseYear = 2024;

  const normalizeShort = (value: string) => value.replaceAll('.', '');

  const longMonthFormat = new Intl.DateTimeFormat(language, { month: 'long' });
  const shortMonthFormat = new Intl.DateTimeFormat(language, { month: 'short' });
  const monthDates = Array.from({ length: 12 }, (_value, monthIndex) => new Date(baseYear, monthIndex, 1));
  const monthNames = monthDates.map(date => longMonthFormat.format(date));
  const monthNamesShort = monthDates.map(date => normalizeShort(shortMonthFormat.format(date)));

  // LocaleConfig förväntar sig
  // söndag först.
  const dayNames = getLocalizedWeekdayLabels(language, {
    format: 'long',
    weekStartsOn: 'sunday',
  });

  const dayNamesShort = getLocalizedWeekdayLabels(language, {
    format: 'short',
    weekStartsOn: 'sunday',
    stripDots: true,
  }).map(normalizeShort);

  return {
    monthNames,
    monthNamesShort,
    dayNames,
    dayNamesShort,
    today: todayLabel,
  };
};

const configureJournalLocale = (language: string, todayLabel: string) => {
  LocaleConfig.locales[language] = buildIntlJournalLocale(language, todayLabel);

  LocaleConfig.defaultLocale = language;
};

interface JournalComponentProps {
  onDayPress?: (date: string) => void;

  selectedDate?: string;
}

interface JournalComponentRef {
  addMarkForDate: (date: string) => void;

  removeMarkForDate: (date: string) => void;
}

type JournalDot = {
  key: string;
  color: string;
};

type JournalMark = {
  dots?: JournalDot[];
  marked?: boolean;
  selected?: boolean;
};

const JournalComponent = forwardRef<JournalComponentRef, JournalComponentProps>(({ onDayPress, selectedDate: selectedDateProp }, ref) => {
  const { t, i18n } = useTranslation();

  const { colors } = useTheme();

  const { takenDates, setTakenDates, dailyNutritionTracking, dailyTrainingTracking, plans, metricEntries } = useStorage();

  const { getTrackedDates } = useHabitTracking();

  const today = useMemo(() => toDateKey(new Date()), []);

  const [journalKey, setJournalKey] = useState(i18n.language + colors.background);

  const [isLocaleReady, setIsLocaleReady] = useState(false);

  const [selectedDate, setSelectedDate] = useState<string>(selectedDateProp ?? today);

  const [isExpanded, setIsExpanded] = useState(false);

  const firstDay = getFirstDayOfWeek(i18n.language);

  useImperativeHandle(
    ref,
    () => ({
      addMarkForDate: (date: string) => {
        setTakenDates(prev => ({
          ...prev,
          [date]: prev[date] ?? [],
        }));
      },

      removeMarkForDate: (date: string) => {
        setTakenDates(prev => {
          const updated = {
            ...prev,
          };

          delete updated[date];

          return updated;
        });
      },
    }),
    [setTakenDates]
  );

  useEffect(() => {
    configureJournalLocale(i18n.language, t('today'));

    setJournalKey(i18n.language + colors.background);

    setIsLocaleReady(true);
  }, [i18n.language, t, colors.background]);

  useEffect(() => {
    if (selectedDateProp && selectedDateProp !== selectedDate) {
      setSelectedDate(selectedDateProp);
    }
  }, [selectedDateProp, selectedDate]);

  const otherTrackingKeys = useMemo(() => {
    if (!isExpanded) return new Set<string>();

    return new Set<string>(
      plans.other.flatMap(plan => {
        const tip = tips.find(candidate => candidate.id === plan.tipId);

        return tip?.habitTargets?.map(target => target.trackingKey).filter(Boolean) ?? [];
      })
    );
  }, [isExpanded, plans.other]);

  const manuallyTrackedOtherDates = useMemo(() => (isExpanded ? getTrackedDates(otherTrackingKeys) : []), [isExpanded, getTrackedDates, otherTrackingKeys]);

  const metricTrackedOtherDates = useMemo(() => {
    if (!isExpanded) return [];

    return metricEntries.filter(entry => otherTrackingKeys.has(entry.metricId)).map(entry => toDateKey(new Date(entry.recordedAt)));
  }, [isExpanded, metricEntries, otherTrackingKeys]);

  const otherActivityDates = useMemo(
    () => Array.from(new Set([...manuallyTrackedOtherDates, ...metricTrackedOtherDates])),
    [manuallyTrackedOtherDates, metricTrackedOtherDates]
  );

  const otherActivityDateSet = useMemo(() => new Set(otherActivityDates), [otherActivityDates]);

  const dynamicMarkedDates = useMemo(() => {
    if (!isExpanded) return undefined;

    const allDates = new Set<string>([
      ...Object.keys(dailyNutritionTracking),
      ...Object.keys(takenDates),
      ...Object.keys(dailyTrainingTracking),
      ...otherActivityDates,
      selectedDate,
    ]);

    const markedDates: Record<string, JournalMark> = {};

    allDates.forEach(date => {
      const dots: JournalDot[] = [];

      if ((dailyNutritionTracking[date]?.entries?.length ?? 0) > 0) {
        dots.push({
          key: 'meal',
          color: colors.checkmarkMeal,
        });
      }

      if ((takenDates[date]?.length ?? 0) > 0) {
        dots.push({
          key: 'supplement',
          color: colors.checkmarkSupplement,
        });
      }

      if ((dailyTrainingTracking[date]?.length ?? 0) > 0) {
        dots.push({
          key: 'training',
          color: colors.checkmarkTraining,
        });
      }

      if (otherActivityDateSet.has(date)) {
        dots.push({
          key: 'other',
          color: colors.checkmarkOther,
        });
      }

      markedDates[date] = {
        dots,
        marked: dots.length > 0,
        selected: date === selectedDate,
      };
    });

    return markedDates;
  }, [
    isExpanded,
    dailyNutritionTracking,
    takenDates,
    dailyTrainingTracking,
    otherActivityDates,
    otherActivityDateSet,
    selectedDate,
    colors.checkmarkMeal,
    colors.checkmarkSupplement,
    colors.checkmarkTraining,
    colors.checkmarkOther,
  ]);

  const handleDayPress = (day: { dateString: string }) => {
    if (isAfterDate(day.dateString, today)) {
      return;
    }

    setSelectedDate(day.dateString);

    setIsExpanded(false);

    onDayPress?.(day.dateString);
  };

  const goToPreviousDay = () => {
    const nextDate = addDays(selectedDate, -1);

    setSelectedDate(nextDate);

    setIsExpanded(false);

    onDayPress?.(nextDate);
  };

  const goToNextDay = () => {
    const nextDate = addDays(selectedDate, 1);

    if (isAfterDate(nextDate, today)) {
      return;
    }

    setSelectedDate(nextDate);

    setIsExpanded(false);

    onDayPress?.(nextDate);
  };

  const canGoToNextDay = !isAfterDate(addDays(selectedDate, 1), today);

  const journalTheme: CalendarProps['theme'] = {
    calendarBackground: 'transparent',

    dayTextColor: colors.text,

    todayTextColor: colors.primary,

    selectedDayBackgroundColor: colors.primary,

    selectedDayTextColor: colors.background,

    textSectionTitleColor: colors.textLight,

    textDisabledColor: colors.textMuted,

    monthTextColor: colors.text,

    arrowColor: colors.primary,
  };

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        {isExpanded ? (
          <TouchableOpacity
            style={styles.toggleButton}
            onPress={() => setIsExpanded(false)}
            accessibilityRole="button"
            accessibilityState={{
              expanded: true,
            }}
            accessibilityLabel="Collapse journal"
          >
            <IconSymbol name="calendar" size={20} color={colors.primary} />
          </TouchableOpacity>
        ) : (
          <View style={styles.dayNavRow}>
            <TouchableOpacity onPress={goToPreviousDay} style={styles.dayNavButton} accessibilityRole="button" accessibilityLabel="Previous day">
              <IconSymbol name="chevron.left" size={20} color={colors.primary} />
            </TouchableOpacity>

            <View style={styles.dayLabelContainer}>
              <ThemedText type="defaultSemiBold">{formatDayLabel(selectedDate, i18n.language)}</ThemedText>
            </View>

            <TouchableOpacity
              style={styles.toggleButton}
              onPress={() => setIsExpanded(true)}
              accessibilityRole="button"
              accessibilityState={{
                expanded: false,
              }}
              accessibilityLabel="Expand journal"
            >
              <IconSymbol name="calendar" size={20} color={colors.primary} />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={goToNextDay}
              style={styles.dayNavButton}
              disabled={!canGoToNextDay}
              accessibilityRole="button"
              accessibilityLabel="Next day"
              accessibilityState={{
                disabled: !canGoToNextDay,
              }}
            >
              <IconSymbol name="chevron.right" size={20} color={canGoToNextDay ? colors.primary : colors.textMuted} />
            </TouchableOpacity>
          </View>
        )}
      </View>

      {isExpanded && isLocaleReady && (
        <Calendar
          key={`${journalKey}-month`}
          current={selectedDate}
          firstDay={firstDay}
          onDayPress={handleDayPress}
          markingType="multi-dot"
          markedDates={dynamicMarkedDates}
          theme={journalTheme}
          style={styles.calendar}
          maxDate={today}
          disableAllTouchEventsForDisabledDays
          enableSwipeMonths
        />
      )}
    </View>
  );
});

JournalComponent.displayName = 'JournalComponent';

const styles = StyleSheet.create({
  container: {
    padding: 10,
    marginTop: 12,
  },

  calendar: {
    backgroundColor: 'transparent',
    borderRadius: globalStyles.borders.borderRadius,
    overflow: 'hidden',
  },

  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },

  dayNavRow: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 4,
  },

  dayNavButton: {
    padding: 4,
  },

  dayLabelContainer: {
    alignItems: 'center',
  },

  toggleButton: {
    padding: 4,
  },
});

export default JournalComponent;
