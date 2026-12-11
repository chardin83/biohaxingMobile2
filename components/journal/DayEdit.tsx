import { useTheme } from 'expo-router/react-navigation';
import React, { lazy, Suspense, useCallback, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { KeyboardAvoidingView, Platform, Pressable, StyleSheet, View } from 'react-native';

import { useHabitTracking } from '@/hooks/useHabitTracking';
import { tips } from '@/locales/tips';
import { useStorage } from '@/src/context/StorageContext';

import { ThemedText } from '../ThemedText';
import { DeferredScreenContent } from '../ui/DeferredScreenContent';
import JournalGoalAnchor, { JournalGoalFocusContext } from './JournalGoalAnchor';
import { JournalHeaderActionContext } from './JournalHeaderAction';
import { NutritionLoggerPlaceholder } from './NutritionLoggerPlaceholder';

const NutritionLoggerTab = lazy(() => import('./NutritionLoggerTab'));
const OtherLoggerTab = lazy(() => import('./OtherLoggerTab'));
const SupplementsLoggerTab = lazy(() => import('./SupplementsLoggerTab').then(module => ({ default: module.SupplementsLoggerTab })));
const TrainingLoggerTab = lazy(() => import('./TrainingLoggerTab').then(module => ({ default: module.TrainingLoggerTab })));

export type DayEditTab = 'supplements' | 'meal' | 'training' | 'other';

interface DayEditProps {
  preview?: boolean;
  reanalyzeTipId?: string;
  reanalyzeRequestId?: string;
  onReanalyzeRequestHandled?: () => void;
  selectedDate: string;

  onTipCompleted?: (targetY?: number) => void;

  initialTab?: DayEditTab;

  activeTab?: DayEditTab;

  onActiveTabChange?: (tab: DayEditTab) => void;

  preselectedSupplementId?: string;
  revealContent?: () => void;
  renderLayout?: (tabs: React.ReactNode, content: React.ReactNode, headerAction: React.ReactNode) => React.ReactNode;
}

const toLocalDateKey = (value: Date): string => {
  const year = value.getFullYear();

  const month = String(value.getMonth() + 1).padStart(2, '0');

  const day = String(value.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
};

const DayEdit: React.FC<DayEditProps> = ({
  selectedDate,
  preview = false,
  reanalyzeTipId,
  reanalyzeRequestId,
  onReanalyzeRequestHandled,
  onTipCompleted,
  initialTab,
  activeTab: controlledActiveTab,
  onActiveTabChange,
  preselectedSupplementId,
  renderLayout,
  revealContent,
}) => {
  const [headerAction, setHeaderAction] = useState<React.ReactNode>(null);
  const headerActions = useMemo(() => ({ setAction: setHeaderAction, revealContent }), [revealContent]);
  const [uncontrolledActiveTab, setUncontrolledActiveTab] = useState<DayEditTab>(initialTab ?? 'meal');

  const activeTab = controlledActiveTab ?? uncontrolledActiveTab;
  const goalFocus = React.useContext(JournalGoalFocusContext);

  const { takenDates, dailyNutritionTracking, dailyTrainingTracking, plans, metricEntries } = useStorage();

  const { getTrackedDates } = useHabitTracking();

  const { t } = useTranslation();

  const { colors } = useTheme();

  const mealLoggerOffsetYRef = useRef(0);

  /*
   * Kosttillskott
   */
  const hasSupplementsToday = (takenDates[selectedDate]?.length ?? 0) > 0;

  /*
   * Måltider
   */
  const hasMealsToday = (dailyNutritionTracking[selectedDate]?.entries?.length ?? 0) > 0;

  /*
   * Träning
   */
  const hasTrainingToday = (dailyTrainingTracking[selectedDate]?.length ?? 0) > 0;

  /*
   * Alla habit trackingKeys som hör
   * till aktiva "övrigt"-planer.
   */
  const otherTrackingKeys = useMemo(() => {
    return new Set<string>(
      plans.other.flatMap(plan => {
        const tip = tips.find(candidate => candidate.id === plan.tipId);

        return tip?.habitTargets?.map(target => target.trackingKey).filter(Boolean) ?? [];
      })
    );
  }, [plans.other]);

  /*
   * Manuellt registrerade habits.
   */
  const manuallyTrackedOtherDates = useMemo(() => getTrackedDates(otherTrackingKeys), [getTrackedDates, otherTrackingKeys]);

  const hasManuallyTrackedOtherToday = manuallyTrackedOtherDates.includes(selectedDate);

  /*
   * Automatiskt registrerade metrics
   * som används av ett "övrigt"-mål.
   */
  const hasMetricTrackedOtherToday = useMemo(() => {
    return metricEntries.some(entry => {
      if (!otherTrackingKeys.has(entry.metricId)) {
        return false;
      }

      const entryDate = toLocalDateKey(new Date(entry.recordedAt));

      return entryDate === selectedDate;
    });
  }, [metricEntries, otherTrackingKeys, selectedDate]);

  const hasOtherToday = hasManuallyTrackedOtherToday || hasMetricTrackedOtherToday;

  const selectTab = useCallback(
    (tab: DayEditTab) => {
      if (controlledActiveTab === undefined) {
        setUncontrolledActiveTab(tab);
      }

      onActiveTabChange?.(tab);
    },
    [controlledActiveTab, onActiveTabChange]
  );

  const handleNutritionTipCompleted = useCallback(
    (nutritionLoggerY?: number) => {
      if (typeof nutritionLoggerY === 'number') {
        onTipCompleted?.(mealLoggerOffsetYRef.current + nutritionLoggerY);

        return;
      }

      onTipCompleted?.();
    },
    [onTipCompleted]
  );

  React.useEffect(() => {
    if (initialTab && controlledActiveTab === undefined) {
      setUncontrolledActiveTab(initialTab);
    }
  }, [controlledActiveTab, initialTab]);

  const tabs = (
    <View style={styles.tabContainer}>
      <Pressable
        style={[
          styles.tabWrapper,
          activeTab === 'meal' && {
            borderBottomColor: colors.primary,
          },
        ]}
        accessibilityRole="tab"
        accessibilityState={{ selected: activeTab === 'meal' }}
        onPress={() => selectTab('meal')}
      >
        <View style={styles.tabContent}>
          <ThemedText
            type="title3"
            uppercase
            selectable={false}
            style={{
              color: colors.textTertiary,
            }}
          >
            {t('journal:dayEdit.tabMeal')}
          </ThemedText>

          {hasMealsToday && (
            <View
              style={[
                styles.badge,
                {
                  backgroundColor: colors.checkmarkMeal,
                },
              ]}
            />
          )}
        </View>
      </Pressable>

      <Pressable
        style={[
          styles.tabWrapper,
          activeTab === 'other' && {
            borderBottomColor: colors.primary,
          },
        ]}
        accessibilityRole="tab"
        accessibilityState={{ selected: activeTab === 'other' }}
        onPress={() => selectTab('other')}
      >
        <View style={styles.tabContent}>
          <ThemedText
            type="title3"
            uppercase
            selectable={false}
            style={{
              color: colors.textTertiary,
            }}
          >
            {t('journal:dayEdit.tabOther')}
          </ThemedText>

          {hasOtherToday && (
            <View
              style={[
                styles.badge,
                {
                  backgroundColor: colors.checkmarkOther,
                },
              ]}
            />
          )}
        </View>
      </Pressable>

      <Pressable
        style={[
          styles.tabWrapper,
          activeTab === 'supplements' && {
            borderBottomColor: colors.primary,
          },
        ]}
        accessibilityRole="tab"
        accessibilityState={{ selected: activeTab === 'supplements' }}
        onPress={() => selectTab('supplements')}
      >
        <View style={styles.tabContent}>
          <ThemedText
            type="title3"
            uppercase
            selectable={false}
            style={{
              color: colors.textTertiary,
            }}
          >
            {t('journal:dayEdit.tabSupplements')}
          </ThemedText>

          {hasSupplementsToday && (
            <View
              style={[
                styles.badge,
                {
                  backgroundColor: colors.checkmarkSupplement,
                },
              ]}
            />
          )}
        </View>
      </Pressable>

      <Pressable
        style={[
          styles.tabWrapper,
          activeTab === 'training' && {
            borderBottomColor: colors.primary,
          },
        ]}
        accessibilityRole="tab"
        accessibilityState={{ selected: activeTab === 'training' }}
        onPress={() => selectTab('training')}
      >
        <View style={styles.tabContent}>
          <ThemedText
            type="title3"
            uppercase
            selectable={false}
            style={{
              color: colors.textTertiary,
            }}
          >
            {t('journal:dayEdit.tabTraining')}
          </ThemedText>

          {hasTrainingToday && (
            <View
              style={[
                styles.badge,
                {
                  backgroundColor: colors.checkmarkTraining,
                },
              ]}
            />
          )}
        </View>
      </Pressable>
    </View>
  );

  const content = (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={styles.container}>
        {activeTab === 'supplements' && (
          <Suspense fallback={null}>
            <JournalGoalAnchor tipId={goalFocus?.tipId ?? ''}>
              <SupplementsLoggerTab selectedDate={selectedDate} preselectedSupplementId={preselectedSupplementId} />
            </JournalGoalAnchor>
          </Suspense>
        )}

        {activeTab === 'meal' && (
          <View
            onLayout={event => {
              mealLoggerOffsetYRef.current = event.nativeEvent.layout.y;
            }}
          >
            <Suspense fallback={<NutritionLoggerPlaceholder preview={preview} />}>
              <DeferredScreenContent waitForPaint placeholder={<NutritionLoggerPlaceholder preview={preview} />}>
                <NutritionLoggerTab
                  selectedDate={selectedDate}
                  onTipCompleted={handleNutritionTipCompleted}
                  preview={preview}
                  reanalyzeTipId={reanalyzeTipId}
                  reanalyzeRequestId={reanalyzeRequestId}
                  onReanalyzeRequestHandled={onReanalyzeRequestHandled}
                />
              </DeferredScreenContent>
            </Suspense>
          </View>
        )}

        <Suspense fallback={null}>
          {activeTab === 'training' && <TrainingLoggerTab selectedDate={selectedDate} />}
          {activeTab === 'other' && <OtherLoggerTab selectedDate={selectedDate} />}
        </Suspense>
      </View>
    </KeyboardAvoidingView>
  );

  if (preview) return content;
  if (!renderLayout)
    return (
      <>
        {tabs}
        {content}
      </>
    );

  return <JournalHeaderActionContext.Provider value={headerActions}>{renderLayout(tabs, content, headerAction)}</JournalHeaderActionContext.Provider>;
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 2,
  },

  tabContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 20,
  },

  tabWrapper: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },

  tabContent: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },

  badge: {
    position: 'absolute',
    top: -4,
    right: -12,
    width: 10,
    height: 10,
    borderRadius: 5,
  },
});

export default DayEdit;
