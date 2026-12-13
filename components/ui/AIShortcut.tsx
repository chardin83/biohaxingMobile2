import { BlurView } from 'expo-blur';
import { useTheme } from 'expo-router/react-navigation';
import React from 'react';
import { Platform, Pressable, StyleSheet, View, type ViewInstance } from 'react-native';

import { IconSymbol } from '@/components/ui/IconSymbol';
import { supportsAndroidBackdropBlur } from '@/components/ui/tabbarUtils';

export const AI_SHORTCUT_HEIGHT = 68;

type AIShortcutProps = Readonly<{
  label: string;
  bottomInset: number;
  onPress: () => void;
  disabled?: boolean;
  androidBlurTarget?: React.RefObject<ViewInstance | null>;
}>;

export default function AIShortcut({ label, bottomInset, onPress, disabled = false, androidBlurTarget }: AIShortcutProps) {
  const { colors } = useTheme();
  const { fallbackBackground, icon, blurTint } = colors.aiShortcut;
  const canBlurAndroid = supportsAndroidBackdropBlur && !!androidBlurTarget;

  return (
    <View pointerEvents="box-none" style={[styles.shortcutRow, { height: AI_SHORTCUT_HEIGHT + bottomInset, paddingBottom: bottomInset }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={onPress}
        style={({ pressed }) => [styles.shortcutHalo, pressed && styles.shortcutPressed]}
      >
        {Platform.OS === 'android' && !canBlurAndroid ? (
          <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: fallbackBackground }]} />
        ) : (
          <BlurView
            pointerEvents="none"
            tint={blurTint}
            intensity={35}
            blurTarget={androidBlurTarget}
            blurMethod={canBlurAndroid ? 'dimezisBlurViewSdk31Plus' : 'none'}
            style={StyleSheet.absoluteFill}
          />
        )}
        <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: colors.primaryVeryWeak }]} />
        <View style={[styles.shortcutIcon, { backgroundColor: colors.primary }]}>
          <IconSymbol name="sparkles" size={32} color={icon} />
        </View>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  shortcutRow: { position: 'absolute', bottom: 0, left: 0, right: 0, alignItems: 'center', justifyContent: 'center' },
  shortcutHalo: { borderRadius: 36, overflow: 'hidden', padding: 8 },
  shortcutPressed: { opacity: 0.75 },
  shortcutIcon: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
});
