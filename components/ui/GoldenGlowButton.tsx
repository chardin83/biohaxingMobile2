import { useTheme } from '@react-navigation/native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { ActivityIndicator, Platform, Pressable, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';

import { goldenGlowButtonFallback } from '@/app/theme/Colors';
import { globalStyles } from '@/app/theme/globalStyles';
import { ThemedText } from '@/components/ThemedText';
import { IconSymbol } from '@/components/ui/IconSymbol';

interface GoldenGlowButtonProps {
  title?: string;
  onPress?: () => void;
  disabled?: boolean;
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
  transparent?: boolean;
  filled?: boolean;
  accessibilityLabel?: string;
  accessibilityRole?: 'button' | 'link';
  accessibilityHint?: string; // Lägg till denna rad
}

export const GoldenGlowButton: React.FC<GoldenGlowButtonProps> = ({
  title,
  onPress,
  disabled = false,
  loading = false,
  style,
  transparent = true,
  filled = false,
  accessibilityLabel,
  accessibilityRole = 'button',
  accessibilityHint, // Lägg till denna rad
}) => {
  const { colors, dark } = useTheme();
  const borderRadius = globalStyles.borders?.borderRadius ?? 12;
  const thickness = 2;

  const border = colors.cardBorder;
  const gold = colors.goldenGlowButtonGlow;
  const bg = colors.goldenGlowButtonBackground;
  const filledColors = colors.goldenGlowButtonFilled;

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={[styles.wrap, style, (disabled || loading) && styles.disabled]}
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityRole={accessibilityRole}
      accessibilityState={{ disabled: disabled || loading, busy: loading }}
      accessibilityHint={accessibilityHint}
      accessible={true}
    >
      {filled ? (
        <LinearGradient
          colors={filledColors.gradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.filled, { borderColor: filledColors.border }]}
        >
          {loading ? <ActivityIndicator color={filledColors.text} /> : <IconSymbol name="sparkles" size={22} color={filledColors.text} />}
          <ThemedText type="defaultSemiBold" selectable={false} style={[styles.filledTitle, { color: filledColors.text }]}>
            {title}
          </ThemedText>
          {!loading && <IconSymbol name="chevron.right" size={22} color={filledColors.text} />}
        </LinearGradient>
      ) : (
        <View
          style={[
            styles.glowWrap,
            Platform.OS === 'ios'
              ? [
                  styles.iosShadow,
                  {
                    shadowColor: gold,
                    shadowOpacity: dark ? 0.2 : 0.6,
                    shadowRadius: dark ? 24 : 18,
                  },
                ]
              : styles.androidElevation,
          ]}
        >
          <View style={[styles.frame, { borderRadius }]}>
            {/* Gradient border */}
            <LinearGradient
              colors={[rgbaFromAny(border, 0.22), rgbaFromAny(border, 0.18), rgbaFromAny(gold, 0.4), rgbaFromAny(gold, 0.65)]}
              locations={[0, 0.45, 0.78, 1]}
              start={{ x: 0.5, y: 0 }}
              end={{ x: 0.5, y: 1 }}
              style={[StyleSheet.absoluteFill, { borderRadius }]}
            />
            {/* Inre yta */}
            <View style={{ padding: thickness }}>
              <View style={[styles.inner, { borderRadius: borderRadius - thickness }]}>
                <BlurView intensity={Platform.OS === 'ios' ? 18 : 12} tint="dark" style={[StyleSheet.absoluteFill, { borderRadius: borderRadius - thickness }]} />
                <View
                  pointerEvents="none"
                  style={[
                    StyleSheet.absoluteFill,
                    {
                      borderRadius: borderRadius - thickness,
                      backgroundColor: rgbaFromAny(bg, 0.72),
                    },
                  ]}
                />
                <View style={[styles.content, { borderRadius: borderRadius - thickness }]}>
                  {loading && <ActivityIndicator color={colors.goldenGlowButtonText} style={styles.spinner} />}
                  {title && (
                    <ThemedText type={transparent ? 'title3' : 'defaultSemiBold'} style={[styles.title, { color: colors.goldenGlowButtonText }]}>
                      {title}
                    </ThemedText>
                  )}
              </View>
            </View>
          </View>
        </View>
      </View>
      )}
    </Pressable>
  );
};

// ---- helpers ----
function rgbaFromAny(color: string = goldenGlowButtonFallback, alpha: number) {
  if (color.startsWith('rgba')) {
    return color.replace(/,\s*[\d.]+\s*\)$/, `, ${alpha})`);
  }
  if (color.startsWith('rgb(')) {
    return color.replace('rgb(', 'rgba(').replace(')', `, ${alpha})`);
  }
  if (color.startsWith('#') && color.length === 7) {
    const r = Number.parseInt(color.slice(1, 3), 16);
    const g = Number.parseInt(color.slice(3, 5), 16);
    const b = Number.parseInt(color.slice(5, 7), 16);
    return `rgba(${r},${g},${b},${alpha})`;
  }
  return goldenGlowButtonFallback.replace(/,\s*[\d.]+\s*\)$/, `, ${alpha})`);
}

const styles = StyleSheet.create({
  spinner: { marginBottom: 8 },
  filled: {
    minHeight: 58,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderWidth: 1.5,
    borderRadius: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  filledTitle: { fontSize: 17, fontWeight: '700', textAlign: 'center', flexShrink: 1 },
  wrap: { width: '100%', marginBottom: 20 },
  glowWrap: { overflow: 'visible' },
  frame: { overflow: 'hidden' },
  inner: { overflow: 'hidden' },
  content: { padding: 16 },
  title: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 14,
    textAlign: 'center',
  },
  box: {
    borderWidth: 1,
    borderRadius: globalStyles.borders.borderRadius,
    padding: 16,
    width: '100%',
  },
  androidElevation: { elevation: 12 },
  iosShadow: {
    shadowOffset: { width: 0, height: 15 },
    shadowOpacity: 0.2,
    shadowRadius: 24,
  },
  disabled: { opacity: 0.5 },
});
