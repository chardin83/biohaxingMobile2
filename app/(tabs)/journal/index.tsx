import { useIsFocused, useTheme } from '@react-navigation/native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Animated, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Gesture } from 'react-native-gesture-handler';

import DayEdit, { type DayEditTab } from '@/components/journal/DayEdit';
import { JournalGoalFocusContext } from '@/components/journal/JournalGoalAnchor';
import { JournalHeaderActionContext } from '@/components/journal/JournalHeaderAction';
import JournalComponent from '@/components/JournalComponent';
import Container, { ContainerScrollRef } from '@/components/ui/Container';
import { fromDateKey } from '@/utils/dateUtils';

const JOURNAL_SIDE_PADDING = 18;
const previewHeaderActions = { setAction: () => undefined };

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
  const journalRef = useRef<any>(null);
  const containerRef = useRef<ContainerScrollRef>(null);
  const { colors } = useTheme();
  const { height } = useWindowDimensions();
  const [width, setWidth] = useState(0);
  const pageDistance = width + JOURNAL_SIDE_PADDING * 2;
  const [showDatePreviews, setShowDatePreviews] = useState(false);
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
    (target: View) => {
      if (!canFocusGoal || !focusRequest || handledFocusRequest.current === focusRequest) return;
      handledFocusRequest.current = focusRequest;
      containerRef.current?.scrollToElement(target);
    },
    [canFocusGoal, focusRequest]
  );
  const goalFocus = useMemo(
    () => ({ tipId: canFocusGoal ? params.focusTipId : undefined, requestId: focusRequest, onFocus: handleGoalFocus }),
    [canFocusGoal, params.focusTipId, focusRequest, handleGoalFocus]
  );

  const revealContent = useCallback(() => containerRef.current?.scrollTo({ y: 0, animated: true }), []);

  const handleDayPress = (day: string) => {
    setSelectedDate(day);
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
  }, [params.selectedDate]);

  useEffect(() => {
    if (params.openTab) {
      setActiveDayEditTab(params.openTab);
    }
  }, [params.openTab]);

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
      <View
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={[styles.datePreview, { width, left }]}
      >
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
          renderLayout={(tabs, content) => (
            <Container
              ref={containerRef}
              background="gradient"
              gradientLocations={colors.gradients?.sunrise?.locations1 as any}
              contentContainerStyle={{ paddingBottom: Math.max(200, height / 2), paddingHorizontal: JOURNAL_SIDE_PADDING }}
              stickyHeaderIndices={[0]}
              removeClippedSubviews={false}
              scrollGesture={scrollGesture}
            >
              <View style={[styles.stickyHeader, { backgroundColor: colors.background }]}>
                <JournalComponent onDayPress={handleDayPress} selectedDate={selectedDate} ref={journalRef} />
                {tabs}
              </View>
              <View style={styles.pager} onLayout={event => setWidth(event.nativeEvent.layout.width)}>
                <Animated.View style={{ transform: [{ translateX: offset }] }}>
                  {renderDatePreview(previousDate, -pageDistance)}
                  {renderDatePreview(nextDate, pageDistance)}
                  <View key={selectedDate}>{content}</View>
                </Animated.View>
              </View>
            </Container>
          )}
        />
      </JournalGoalFocusContext.Provider>
    )
  );
}

const styles = StyleSheet.create({
  pager: { overflow: 'hidden' },
  datePreview: { position: 'absolute', top: 0 },
  stickyHeader: { paddingHorizontal: 2, paddingTop: 8 },
});
