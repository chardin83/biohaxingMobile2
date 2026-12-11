import { BlurTargetView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useTheme } from 'expo-router/react-navigation';
import React, { forwardRef, useImperativeHandle, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, RefreshControl, ScrollView, ScrollViewProps, StyleSheet, Text, useWindowDimensions, View, ViewProps } from 'react-native';
import { type ComposedGesture, GestureDetector } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import BackButton from '@/components/BackButton';
import { ThemedText } from '@/components/ThemedText';
import { useWearableStorageSync } from '@/hooks/useWearableStorageSync';
import { Colors } from '@/src/theme/Colors';
import { globalStyles } from '@/src/theme/globalStyles';

import { supportsAndroidBackdropBlur } from './tabbarUtils';

type GradientKey = keyof typeof Colors.dark.gradients;
type ContainerProps = ViewProps & {
  style?: any;
  background?: 'gradient' | 'default';
  gradientKey?: GradientKey;
  gradientLocations?: number[];
  showBackButton?: boolean;
  headerTitle?: string;
  onBackPress?: () => void;
  centerContent?: boolean;
  contentContainerStyle?: any;
  scrollable?: boolean;
  currentStep?: number;
  totalSteps?: number;
  footer?: React.ReactNode;
  syncWearableOnRefresh?: boolean;
  showWearableRefreshIndicator?: boolean;
  onScroll?: ScrollViewProps['onScroll'];
  scrollEventThrottle?: number;
  stickyHeaderIndices?: ScrollViewProps['stickyHeaderIndices'];
  removeClippedSubviews?: ScrollViewProps['removeClippedSubviews'];
  scrollGesture?: ComposedGesture;
  androidBlurTarget?: React.RefObject<View | null>;
};

export type ContainerScrollRef = {
  scrollToEnd(options?: { animated?: boolean }): void;
  scrollTo(options: { x?: number; y?: number; animated?: boolean }): void;
  scrollToElement(target: View, options?: { topOffset?: number; align?: 'top' | 'center' }): void;
};

const getDefaultPaddingTop = (showBackButton: boolean, showStepIndicator: boolean) => {
  if (showStepIndicator) return 130;
  return showBackButton ? 100 : 40;
};

const Container = forwardRef<ContainerScrollRef, ContainerProps>(
  (
    {
      children,
      style,
      background = 'default',
      gradientKey = 'sunrise',
      gradientLocations,
      showBackButton = false,
      headerTitle,
      onBackPress,
      centerContent = false,
      contentContainerStyle,
      scrollable = true,
      scrollGesture,
      currentStep,
      totalSteps,
      footer,
      syncWearableOnRefresh,
      showWearableRefreshIndicator = true,
      androidBlurTarget,
      ...rest
    },
    ref
  ) => {
    const internalScrollRef = useRef<ScrollView>(null);
    const { t } = useTranslation('common');
    const insets = useSafeAreaInsets();
    const { fontScale } = useWindowDimensions();
    const inlineFooter = fontScale >= 1.5;
    const [footerHeight, setFooterHeight] = useState(0);
    const [headerHeight, setHeaderHeight] = useState(0);

    const { sync, isSyncing } = useWearableStorageSync();

    useImperativeHandle(ref, () => ({
      scrollToEnd: options => internalScrollRef.current?.scrollToEnd(options),
      scrollTo: options => internalScrollRef.current?.scrollTo(options),
      scrollToElement: (target, { topOffset = 0, align = 'center' } = {}) => {
        // React Native exposes this native ref, but its ScrollView typings omit it.
        const scrollView = internalScrollRef.current as (ScrollView & { getInnerViewRef(): View | null }) | null;
        const contentView = scrollView?.getInnerViewRef();
        if (!scrollView || !contentView) return;
        target.measureLayout(contentView, (_x, y, _width, height) => {
          if (align === 'top') {
            scrollView.scrollTo({ y: Math.max(0, y - topOffset), animated: true });
            return;
          }
          scrollView.getNativeScrollRef()?.measure((_left, _top, _viewportWidth, viewportHeight) => {
            scrollView.scrollTo({ y: Math.max(0, y - Math.max(topOffset, (viewportHeight - height) / 2)), animated: true });
          });
        });
      },
    }));

    const { dark, colors } = useTheme();

    const chromeBackground = dark ? 'rgba(11,16,33,0.98)' : colors.background;
    const chromeFade = dark
      ? (['rgba(11,16,33,0)', 'rgba(11,16,33,0.68)', 'rgba(11,16,33,0.98)'] as const)
      : (['rgba(248,245,240,0)', 'rgba(248,245,240,0.68)', 'rgba(248,245,240,1)'] as const);
    const showStepIndicator = showBackButton && !!currentStep && !!totalSteps;
    const defaultPaddingTop = getDefaultPaddingTop(showBackButton, showStepIndicator);
    // Merge user contentContainerStyle with centerContent and default paddings
    const mergedContentContainerStyle = [
      { flexGrow: 1, paddingHorizontal: 18, paddingBottom: 200, paddingTop: defaultPaddingTop },
      contentContainerStyle,
      centerContent ? styles.centerContent : null,
      !inlineFooter && footerHeight > 0 && { paddingBottom: footerHeight + 24 },
      showStepIndicator && { paddingTop: Math.max(defaultPaddingTop, headerHeight + 20) },
    ];

    const footerContent = footer && (
      <View
        testID="container-footer"
        onLayout={event => setFooterHeight(event.nativeEvent.layout.height)}
        style={[styles.footerWrapper, inlineFooter && styles.inlineFooter, { paddingBottom: insets.bottom + 16, backgroundColor: chromeBackground }]}
        pointerEvents="box-none"
      >
        <LinearGradient pointerEvents="none" colors={chromeFade} locations={[0, 0.55, 1]} style={styles.footerFade} />
        {footer}
      </View>
    );

    const scrollContent = (
      <ScrollView
        ref={internalScrollRef}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        style={[styles.scrollView, style]}
        contentContainerStyle={mergedContentContainerStyle}
        refreshControl={
          syncWearableOnRefresh ? (
            <RefreshControl
              refreshing={showWearableRefreshIndicator && isSyncing}
              onRefresh={() => {
                sync()
                  .then(result => {
                    if (result !== 'healthConnectDisabled') return;
                    Alert.alert(t('settings:healthSync.androidTitle'), t('settings:healthSync.androidSyncDisabled'), [
                      { text: t('general.cancel'), style: 'cancel' },
                      { text: t('settings:healthSync.openSettings'), onPress: () => router.push('/(stack)/settings/health-sync') },
                    ]);
                  })
                  .catch(error => {
                    console.warn('Wearable refresh sync failed:', error);
                  });
              }}
              progressViewOffset={defaultPaddingTop}
            />
          ) : undefined
        }
        {...rest}
      >
        {children}
        {inlineFooter && footerContent}
      </ScrollView>
    );

    const scrollableContent = scrollGesture ? <GestureDetector gesture={scrollGesture}>{scrollContent}</GestureDetector> : scrollContent;

    const content = (
      <>
        {showBackButton && (
          <View
            style={[
              styles.backButtonWrapper,
              showStepIndicator
                ? [styles.backButtonWrapperWithStep, { paddingTop: insets.top + 10, backgroundColor: chromeBackground }]
                : styles.backButtonWrapperPlain,
            ]}
            testID="container-step-header"
            onLayout={event => setHeaderHeight(event.nativeEvent.layout.height)}
            pointerEvents="box-none"
          >
            {showStepIndicator && (
              <>
                <View style={[styles.headerSurface, { backgroundColor: chromeBackground }]} />

                <LinearGradient pointerEvents="none" colors={[chromeFade[2], chromeFade[1], chromeFade[0]]} locations={[0, 0.5, 1]} style={styles.headerFade} />
              </>
            )}

            <View style={styles.backButtonRow}>
              <BackButton onPress={onBackPress} style={styles.backButtonInline} />
              {headerTitle ? (
                <ThemedText type="title2" style={styles.headerTitle}>
                  {headerTitle}
                </ThemedText>
              ) : null}

              {showStepIndicator && (
                <Text style={[styles.stepText, { color: colors.text }]}>
                  {t('onboarding.stepOf', {
                    current: currentStep,
                    total: totalSteps,
                  })}
                </Text>
              )}
            </View>

            {showStepIndicator && (
              <View accessible={false} importantForAccessibility="no-hide-descendants" style={[styles.progressTrack, { backgroundColor: colors.border }]}>
                <View
                  style={[
                    styles.progressFill,
                    {
                      backgroundColor: colors.primary,
                      width: `${(currentStep! / totalSteps!) * 100}%`,
                    },
                  ]}
                />
              </View>
            )}
          </View>
        )}
        {scrollable ? (
          scrollableContent
        ) : (
          <View style={[style, ...mergedContentContainerStyle]} {...rest}>
            {children}
            {inlineFooter && footerContent}
          </View>
        )}
        {!inlineFooter && footerContent}
      </>
    );

    // Use theme-aware gradients and background
    const themeGradients = dark ? Colors.dark.gradients : Colors.light.gradients;
    const themeBackground = colors.background;
    const renderSurface = (surface: React.ReactNode) =>
      supportsAndroidBackdropBlur && androidBlurTarget ? (
        <BlurTargetView ref={androidBlurTarget} style={globalStyles.flex1}>{surface}</BlurTargetView>
      ) : surface;

    if (background === 'gradient') {
      const gradient = themeGradients[gradientKey] || themeGradients.sunrise;
      return renderSurface(
        <LinearGradient
          colors={gradient.colors as any}
          locations={gradientLocations as [number, number, ...number[]] | undefined}
          start={gradient.start}
          end={gradient.end}
          style={globalStyles.flex1}
        >
          {content}
        </LinearGradient>
      );
    }
    return renderSurface(<View style={[globalStyles.flex1, { backgroundColor: themeBackground }]}>{content}</View>);
  }
);

const styles = StyleSheet.create({
  inlineFooter: { position: 'relative', marginTop: 24 },
  backButtonWrapper: {
    zIndex: 10,
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,

    paddingHorizontal: 10,

    // viktigt eftersom fade:n går nedanför headern
    overflow: 'visible',
  },

  backButtonWrapperPlain: {
    top: 50,
  },

  backButtonWrapperWithStep: {
    top: 0,
    paddingBottom: 16,
  },

  headerSurface: {
    ...StyleSheet.absoluteFill,
  },

  headerFade: {
    position: 'absolute',
    left: 0,
    right: 0,

    // Börjar precis vid headerns nederkant
    bottom: -36,
    height: 36,
  },

  backButtonRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  headerTitle: { flex: 1, marginLeft: 8, marginRight: 10 },

  backButtonInline: {
    position: 'relative',
    top: 0,
    left: 0,
  },

  stepText: {
    fontSize: 14,
    fontWeight: '600',
    marginRight: 10,
  },

  progressTrack: {
    marginTop: 10,
    marginHorizontal: 10,
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
  },

  progressFill: {
    height: '100%',
    borderRadius: 3,
  },
  footerWrapper: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,

    zIndex: 10,

    paddingHorizontal: 18,
    paddingTop: 14,
  },

  footerFade: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: -48,
    height: 48,
  },
  footerDarkOverlay: {
    ...StyleSheet.absoluteFill,
  },
  scrollView: {
    flex: 1,
  },
  centerContent: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default Container;
