import { useLocalSearchParams, useRouter } from 'expo-router';
import { useIsFocused, useTheme } from 'expo-router/react-navigation';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Animated, StyleSheet, useWindowDimensions,View, type ViewInstance } from 'react-native';
import { Gesture } from 'react-native-gesture-handler';

import DayEdit, { type DayEditTab } from '@/components/journal/DayEdit';
import { JournalGoalFocusContext } from '@/components/journal/JournalGoalAnchor';
import { JournalHeaderActionContext } from '@/components/journal/JournalHeaderAction';
import JournalHeaderAurora from '@/components/journal/JournalHeaderAurora';
import JournalProgressSummary from '@/components/journal/JournalProgressSummary';
import JournalComponent from '@/components/JournalComponent';
import Container, { ContainerScrollRef } from '@/components/ui/Container';
import { DeferredScreenContent } from '@/components/ui/DeferredScreenContent';
import type { ProgressCategory } from '@/src/context/storage/app/seenProgressStorage';
import { useStorage } from '@/src/context/StorageContext';
import { fromDateKey } from '@/utils/dateUtils';

const JOURNAL_SIDE_PADDING = 18;
const previewHeaderActions = { setAction: () => undefined };
const progressCategoryByTab: Partial<Record<DayEditTab, ProgressCategory>> = { other: 'habits', training: 'training' };

const toLocalDateKey = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export default function Journal() {
  const router = useRouter();
  const clearReanalysisRequest = useCallback(() => router.setParams({ reanalyzeTipId: undefined }), [router]);
  const params = useLocalSearchParams<{
    selectedDate?: string;
    openTab?: DayEditTab;
    supplementId?: string;
    focusTipId?: string;
    reanalyzeTipId?: string;
    focusRequestId?: string;
    progressRequestId?: string;
  }>();
  const isFocused = useIsFocused();
  const [readyToFocus, setReadyToFocus] = useState(false);
  useEffect(() => {
    setReadyToFocus(false);
    if (!isFocused) return;
    const frame = requestAnimationFrame(() => setReadyToFocus(true));
    return () => cancelAnimationFrame(frame);
  }, [isFocused, params.focusRequestId]);
  const today = toLocalDateKey(new Date());
  const initialDate = params.selectedDate ?? today;
  const [selectedDate, setSelectedDate] = useState<string | null>(initialDate);
  const [activeDayEditTab, setActiveDayEditTab] = useState<DayEditTab>(params.openTab ?? 'meal');
  const [summaryFocus, setSummaryFocus] = useState<{ tipId: string; trackingKey?: string; date: string; tab: DayEditTab }>();
  const progressCategory = progressCategoryByTab[activeDayEditTab];
  const progressEntryRequestId = params.selectedDate === selectedDate && params.openTab === activeDayEditTab ? params.progressRequestId : undefined;
  const { markProgressSeen } = useStorage();
  const journalRef = useRef<any>(null);
  const containerRef = useRef<ContainerScrollRef>(null);
  const { colors } = useTheme();
  const { height } = useWindowDimensions();
  const [width, setWidth] = useState(0);
  const pageDistance = width + JOURNAL_SIDE_PADDING * 2;
  const [showDatePreviews, setShowDatePreviews] = useState(false);
  const [hasScrolled, setHasScrolled] = useState(false);
  const offset = useRef(new Animated.Value(0)).current;
  const settlingSwipe = useRef(false);
  useLayoutEffect(() => {
    offset.setValue(0);
    settlingSwipe.current = false;
    setShowDatePreviews(false);
  }, [offset, selectedDate, width]);
  const handledFocusRequest = useRef<string | undefined>(undefined);
  const focusRequest = params.focusRequestId ?? params.focusTipId;
  const canFocusGoal = isFocused && readyToFocus && selectedDate === initialDate && activeDayEditTab === (params.openTab ?? 'meal');
  const handleGoalFocus = useCallback(
    (target: ViewInstance) => {
      if (!canFocusGoal || !focusRequest || handledFocusRequest.current === focusRequest) return;
      handledFocusRequest.current = focusRequest;
      containerRef.current?.scrollToElement(target);
    },
    [canFocusGoal, focusRequest]
  );
  const goalFocus = useMemo(() => {
    if (isFocused && summaryFocus?.tab === activeDayEditTab && summaryFocus.date === selectedDate) {
      return {
        tipId: summaryFocus.tipId,
        trackingKey: summaryFocus.trackingKey,
        onFocus: (target: ViewInstance) => {
          containerRef.current?.scrollToElement(target);
          setSummaryFocus(current => (current === summaryFocus ? undefined : current));
        },
      };
    }
    return { tipId: canFocusGoal ? params.focusTipId : undefined, requestId: focusRequest, onFocus: handleGoalFocus };
  }, [isFocused, activeDayEditTab, summaryFocus, selectedDate, canFocusGoal, params.focusTipId, focusRequest, handleGoalFocus]);

  const revealContent = useCallback(() => containerRef.current?.scrollTo({ y: 0, animated: true }), []);
  const revealedProgressRequest = useRef<string | undefined>(undefined);

  const handleDayPress = (day: string) => {
    setSelectedDate(day);
    if (progressCategory) markProgressSeen(progressCategory, day).catch(console.error);
  };

  const handleTipCompleted = (targetY?: number) => {
    if (!isFocused || !readyToFocus || (focusRequest && handledFocusRequest.current !== focusRequest)) return;
    if (typeof targetY === 'number') {
      containerRef.current?.scrollTo({ y: Math.max(0, targetY - 120), animated: true });
      return;
    }
    containerRef.current?.scrollToEnd({ animated: true });
  };

  useEffect(() => {
    if (params.selectedDate) {
      setSelectedDate(params.selectedDate);
    }
  }, [params.selectedDate, params.progressRequestId]);

  useEffect(() => {
    if (params.openTab) {
      setActiveDayEditTab(params.openTab);
    }
  }, [params.openTab, params.progressRequestId]);

  useEffect(() => {
    if (!isFocused || !params.progressRequestId || revealedProgressRequest.current === params.progressRequestId) return;
    revealedProgressRequest.current = params.progressRequestId;
    revealContent();
  }, [isFocused, params.progressRequestId, revealContent]);

  const adjacentDate = (step: number) => {
    if (!selectedDate) return undefined;
    const date = fromDateKey(selectedDate);
    date.setDate(date.getDate() + step);
    const key = toLocalDateKey(date);
    return key <= today ? key : undefined;
  };
  const previousDate = adjacentDate(-1);
  const nextDate = adjacentDate(1);

  const scrollGesture = useMemo(() => {
    const dateSwipe = Gesture.Pan()
      .enabled(width > 0)
      .maxPointers(1)
      .activeOffsetX([-20, 20])
      .failOffsetY([-16, 16])
      .runOnJS(true)
      .onStart(() => {
        if (!settlingSwipe.current) setShowDatePreviews(true);
      })
      .onUpdate(({ translationX }) => {
        if (settlingSwipe.current) return;
        offset.setValue(Math.max(nextDate ? -pageDistance : 0, Math.min(pageDistance, translationX)));
      })
      .onEnd(({ translationX, velocityX }) => {
        if (settlingSwipe.current) return;
        const date = translationX > 0 ? previousDate : nextDate;
        const passedThreshold =
          Math.abs(translationX) >= width * 0.3 || (Math.abs(translationX) >= 35 && Math.abs(velocityX) >= 600 && velocityX * translationX > 0);
        const destination = passedThreshold ? date : undefined;
        settlingSwipe.current = true;
        Animated.timing(offset, {
          toValue: destination ? Math.sign(translationX) * pageDistance : 0,
          duration: 150,
          useNativeDriver: false,
        }).start(({ finished }) => {
          if (finished && destination) {
            offset.setValue(0);
            setSelectedDate(destination);
          }
          settlingSwipe.current = false;
          setShowDatePreviews(false);
        });
      })
      .onFinalize((_event, success) => {
        if (!success && !settlingSwipe.current) {
          offset.setValue(0);
          setShowDatePreviews(false);
        }
      });
    return Gesture.Simultaneous(Gesture.Native(), dateSwipe);
  }, [nextDate, offset, pageDistance, previousDate, width]);

  const renderDatePreview = (dateKey: string | undefined, left: number) =>
    dateKey && showDatePreviews ? (
      <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[styles.datePreview, { width, left }]}>
        <JournalGoalFocusContext.Provider value={null}>
          <JournalHeaderActionContext.Provider value={previewHeaderActions}>
            <DayEdit selectedDate={dateKey} activeTab={activeDayEditTab} preview />
          </JournalHeaderActionContext.Provider>
        </JournalGoalFocusContext.Provider>
      </View>
    ) : null;

  return (
    selectedDate && (
      <JournalGoalFocusContext.Provider value={goalFocus}>
        <DayEdit
          selectedDate={selectedDate}
          onTipCompleted={handleTipCompleted}
          initialTab={params.openTab}
          activeTab={activeDayEditTab}
          onActiveTabChange={setActiveDayEditTab}
          preselectedSupplementId={params.supplementId}
          revealContent={revealContent}
          reanalyzeTipId={isFocused && selectedDate === initialDate ? params.reanalyzeTipId : undefined}
          reanalyzeRequestId={params.focusRequestId}
          onReanalyzeRequestHandled={clearReanalysisRequest}
          renderLayout={(tabs, content, headerAction) => (
            <Container
              ref={containerRef}
              background="gradient"
              gradientLocations={colors.gradients?.sunrise?.locations1 as any}
              contentContainerStyle={[styles.pageContent, { paddingBottom: Math.max(200, height / 2) }]}
              stickyHeaderIndices={[0]}
              removeClippedSubviews={false}
              scrollGesture={scrollGesture}
              onScroll={event => setHasScrolled(event.nativeEvent.contentOffset.y > 0)}
              scrollEventThrottle={16}
            >
              <View
                testID="journal-sticky-header"
                style={[
                  styles.stickyHeader,
                  { backgroundColor: colors.gradients?.sunrise?.colors[0] ?? colors.background },
                  hasScrolled && { borderBottomColor: colors.border },
                ]}
              >
                <JournalHeaderAurora />
                <View style={styles.headerContent}>
                  <JournalComponent onDayPress={handleDayPress} selectedDate={selectedDate} ref={journalRef} />
                  {tabs}
                </View>
              </View>
              {headerAction && <View style={styles.headerAction}>{headerAction}</View>}
              <DeferredScreenContent
                defer={activeDayEditTab !== 'meal'}
                placeholder={
                  <View style={styles.skeleton} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
                    <View style={[styles.skeletonHeading, { backgroundColor: colors.textWeak }]} />
                    <View style={[styles.skeletonCard, { backgroundColor: colors.textWeak }]} />
                    <View style={[styles.skeletonCard, { backgroundColor: colors.textWeak }]} />
                  </View>
                }
              >
                {(['habits', 'training'] as const).map(category => (
                  <JournalProgressSummary
                    key={category}
                    category={category}
                    active={category === progressCategory}
                    journalFocused={isFocused}
                    selectedDate={selectedDate}
                    entryRequestId={category === progressCategory ? progressEntryRequestId : undefined}
                    onSelectDate={handleDayPress}
                    onCloseOlderDays={revealContent}
                    onSelectGoal={(tipId, trackingKey) => setSummaryFocus({ tipId, trackingKey, date: selectedDate, tab: activeDayEditTab })}
                  />
                ))}
                <View style={styles.pager} onLayout={event => setWidth(event.nativeEvent.layout.width)}>
                  <Animated.View style={{ transform: [{ translateX: offset }] }}>
                    {renderDatePreview(previousDate, -pageDistance)}
                    {renderDatePreview(nextDate, pageDistance)}
                    <View key={selectedDate}>{content}</View>
                  </Animated.View>
                </View>
              </DeferredScreenContent>
            </Container>
          )}
        />
      </JournalGoalFocusContext.Provider>
    )
  );
}

const styles = StyleSheet.create({
  pageContent: { paddingTop: 0, paddingHorizontal: JOURNAL_SIDE_PADDING },
  pager: { overflow: 'hidden' },
  datePreview: { position: 'absolute', top: 0 },
  stickyHeader: {
    marginHorizontal: -JOURNAL_SIDE_PADDING,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'transparent',
  },
  headerContent: { paddingHorizontal: JOURNAL_SIDE_PADDING + 2, paddingTop: 48 },
  headerAction: { paddingHorizontal: 2 },
  skeleton: { paddingTop: 16, paddingHorizontal: 2, gap: 12 },
  skeletonHeading: { height: 16, width: '35%', borderRadius: 8 },
  skeletonCard: { height: 76, borderRadius: 16 },
});
