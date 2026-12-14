import { useTheme } from 'expo-router/react-navigation';
import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Platform, StyleSheet, View } from 'react-native';

import { iosGlow } from '@/src/theme/iosGlow';

interface AnalysisScannerProps {
  children: React.ReactNode;
  active?: boolean;
  height?: number;
}

export const AnalysisScanner: React.FC<AnalysisScannerProps> = ({ children, height = 300, active = true }) => {
  const { colors } = useTheme();
  const scanProgress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!active) return;
    scanProgress.setValue(0);
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(scanProgress, {
          toValue: 1,
          duration: 1600,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(scanProgress, {
          toValue: 0,
          duration: 1600,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );

    animation.start();

    return () => {
      animation.stop();
      scanProgress.stopAnimation();
    };
  }, [scanProgress, active]);

  const translateY = scanProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, height - 2],
  });

  return (
    <View style={[styles.container, { height }]}>
      {children}

      <Animated.View
        pointerEvents="none"
        style={[
          styles.scanGlow,
          {
            backgroundColor: colors.accentWeak,
            transform: [{ translateY }],
          },
        ]}
      />

      <Animated.View
        pointerEvents="none"
        style={[
          styles.scanner,
          {
            backgroundColor: colors.accentStrong,
            ...(Platform.OS === 'ios' ? iosGlow(colors.accentStrong, 0.9, 8) : { shadowColor: colors.accentStrong }),
            transform: [{ translateY }],
          },
        ]}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    overflow: 'hidden',
    borderRadius: 16,
    position: 'relative',
  },

  scanner: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    height: 2,

    elevation: 8,
  },

  scanGlow: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: -8,
    height: 18,
  },
});
