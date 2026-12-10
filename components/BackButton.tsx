import { useTheme } from 'expo-router/react-navigation';
import { BlurView } from 'expo-blur';
import { useRouter } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { Platform, Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/ThemedText';
import { getBlurSettings } from '@/components/ui/tabbarUtils';

interface BackButtonProps {
  readonly onPress?: () => void;
  readonly style?: any;
}

export default function BackButton({ onPress, style }: BackButtonProps) {
  const router = useRouter();
  const { t } = useTranslation();
  const { colors } = useTheme();

  const handlePress = () => {
    if (onPress) {
      onPress();
    } else {
      router.back();
    }
  };

  // On iOS we rely on BlurView for the visual background (avoid solid orange fill);
  // on Android use a dark-blue from the sunrise gradient (fallback to tabBarBackground).
  const androidBg = colors.backButtonBackground;
  const backgroundColor = Platform.OS === 'ios' ? 'transparent' : androidBg;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('back')}
      onPress={handlePress}
      style={[styles.backButton, Platform.OS === 'android' && styles.androidButton, style, { backgroundColor }]}
    >
      {Platform.OS === 'ios' ? (
        (() => {
          const bg = String(colors.tabBarBackground ?? colors.background ?? '');
          const { tint, intensity } = getBlurSettings(bg);
          return <BlurView tint={tint} intensity={intensity} style={StyleSheet.absoluteFill} />;
        })()
      ) : (
        // Android: solid dark-blue background
        <View style={[StyleSheet.absoluteFill, { backgroundColor: androidBg }]} />
      )}
      <View style={styles.buttonContent} pointerEvents="box-none">
        <ThemedText type="defaultSemiBold" style={styles.label}>
          <ThemedText type="title2" style={[{ color: colors.primary }]}>
            {'‹'}
          </ThemedText>{' '}
          {t('back')}
        </ThemedText>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  backButton: {
    position: 'absolute',
    top: 50,
    left: 10,
    zIndex: 100,
    overflow: 'hidden',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 0,
    justifyContent: 'center',
    alignItems: 'center',
    alignSelf: 'flex-start',
    minWidth: 44,
    minHeight: 44,
    maxWidth: '100%',
    flexShrink: 1,
    elevation: 2,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  androidButton: {
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 2,
    elevation: 1,
    minWidth: 44,
    minHeight: 44,
    shadowOffset: undefined,
    shadowOpacity: 0,
    shadowRadius: 0,
  },
  buttonContent: {
    maxWidth: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: { flexShrink: 1 },
});
