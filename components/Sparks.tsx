import { useTheme } from '@react-navigation/native';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, View, useWindowDimensions } from 'react-native';

// Only varies decorative sparks; never used for security-sensitive values.
const randomForAnimation = () => Math.random(); // NOSONAR: Non-security animation randomness is safe here.

type SparkProps = {
  id: number;
  color: string;
  onComplete: (id: number) => void;
};

const Spark: React.FC<SparkProps> = ({ id, color, onComplete }) => {
  const opacity = useRef(new Animated.Value(1)).current;
  const positionY = useRef(new Animated.Value(0)).current;

  const { width, height } = useWindowDimensions();
  const [{ horizontalFraction, amplitude, duration, scale }] = useState(() => ({
    horizontalFraction: 0.05 + randomForAnimation() * 0.9,
    amplitude: 8 + randomForAnimation() * 16,
    duration: 6200 + randomForAnimation() * 2000,
    scale: 0.55 + randomForAnimation() * 0.65,
  }));

  useEffect(() => {
    const animation = Animated.parallel([
      Animated.timing(positionY, {
        toValue: -height,
        duration,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: 0,
        duration,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }),
    ]);
    animation.start(({ finished }) => {
      if (finished) onComplete(id);
    });
    return () => animation.stop();
  }, [duration, height, id, onComplete, opacity, positionY]);

  // Sample the sine wave so native interpolation can follow the curved drift.
  const driftSamples = Array.from({ length: 25 }, (_, index) => index / 24);
  const offsetX = positionY.interpolate({
    inputRange: driftSamples.map(fraction => (fraction - 1) * height),
    outputRange: driftSamples.map(fraction => Math.sin(fraction * 2 * Math.PI) * amplitude),
  });

  return (
    <Animated.View
      style={[
        styles.spark,
        {
          backgroundColor: color,
          opacity,
          left: horizontalFraction * width,
          transform: [{ translateY: positionY }, { translateX: offsetX }, { scale }],
        },
      ]}
    />
  );
};

const Sparks: React.FC<{ behindContent?: boolean }> = ({ behindContent = false }) => {
  const { colors } = useTheme();
  const [sparkList, setSparkList] = useState<number[]>([0, 1, 2, 3, 4, 5]);
  const nextSparkId = useRef(6);

  useEffect(() => {
    const emitSparks = (count: number) => {
      const ids = Array.from({ length: count }, () => nextSparkId.current++);
      setSparkList(prev => [...prev, ...ids]);
    };
    const interval = setInterval(() => emitSparks(1), 250);

    return () => clearInterval(interval);
  }, []);

  const removeSpark = useCallback((idToRemove: number) => {
    setSparkList(prev => prev.filter(id => id !== idToRemove));
  }, []);

  return (
    <View style={[styles.overlay, !behindContent && styles.foreground]} pointerEvents="none">
      {sparkList.map(id => (
        <Spark key={id} id={id} color={colors.spark} onComplete={removeSpark} />
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
  },
  foreground: {
    zIndex: 9999,
  },
  spark: {
    position: 'absolute',
    bottom: 0,
    width: 6,
    height: 6,
    borderRadius: 3,
  },
});

export default Sparks;
