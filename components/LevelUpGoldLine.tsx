import { useTheme } from 'expo-router/react-navigation';
import { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { levelUpGoldLineColors } from '@/src/theme/Colors';

const glintWidth = 52;
const glintDuration = 650;

export function LevelUpGoldLine() {
  const growth = useRef(new Animated.Value(0)).current;
  const glint = useRef(new Animated.Value(0)).current;
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const lineWidth = Math.min(width * 0.56, 320);

  useEffect(() => {
    growth.setValue(0);
    glint.setValue(0);
    const animation = Animated.sequence([
      Animated.delay(1000),
      Animated.timing(growth, {
        toValue: 1,
        duration: 800,
        easing: Easing.inOut(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.timing(glint, {
        toValue: 1,
        duration: glintDuration,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
      Animated.timing(glint, {
        toValue: 0,
        duration: glintDuration,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    ]);
    animation.start();
    return () => animation.stop();
  }, [growth, glint]);

  return (
    <View style={[styles.track, { width: lineWidth }]} accessible={false} pointerEvents="none">
      <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ scaleX: growth }] }]}>
        <Svg width="100%" height="100%" viewBox="0 0 320 12" preserveAspectRatio="none">
          <Defs>
            <LinearGradient id="levelUpGold" x2="100%" y2="0%">
              <Stop offset="0" stopColor={colors.levelUpLineGold} stopOpacity={0} />
              <Stop offset="0.18" stopColor={colors.levelUpLineGold} />
              <Stop offset="0.5" stopColor={levelUpGoldLineColors.highlight} />
              <Stop offset="0.82" stopColor={colors.levelUpLineGold} />
              <Stop offset="1" stopColor={colors.levelUpLineGold} stopOpacity={0} />
            </LinearGradient>
          </Defs>
          <Rect y={3} width={320} height={6} rx={3} fill="url(#levelUpGold)" opacity={0.25} />
          <Rect y={5} width={320} height={2} fill="url(#levelUpGold)" />
        </Svg>
      </Animated.View>
      <Animated.View
        style={[
          styles.glint,
          {
            opacity: glint.interpolate({ inputRange: [0, 0.12, 0.88, 1], outputRange: [0, 1, 1, 0] }),
            transform: [
              {
                translateX: glint.interpolate({ inputRange: [0, 1], outputRange: [-glintWidth / 2, lineWidth + glintWidth / 2] }),
              },
            ],
          },
        ]}
      >
        <Svg width={glintWidth} height={12}>
          <Defs>
            <LinearGradient id="levelUpGlint" x2="100%" y2="0%">
              <Stop offset="0" stopColor={levelUpGoldLineColors.glint} stopOpacity={0} />
              <Stop offset="0.5" stopColor={levelUpGoldLineColors.glintHighlight} />
              <Stop offset="1" stopColor={levelUpGoldLineColors.glint} stopOpacity={0} />
            </LinearGradient>
          </Defs>
          <Rect y={3} width={glintWidth} height={6} rx={3} fill="url(#levelUpGlint)" />
        </Svg>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    height: 12,
    maxWidth: '100%',
    marginTop: 14,
    overflow: 'hidden',
  },
  glint: {
    position: 'absolute',
    left: -glintWidth / 2,
  },
});
