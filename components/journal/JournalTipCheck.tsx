import { useTheme } from 'expo-router/react-navigation';
import { StyleSheet, View } from 'react-native';

import { IconSymbol } from '@/components/ui/IconSymbol';

export default function JournalTipCheck({ size, circleColor }: Readonly<{ size: number; circleColor: string }>) {
  const { colors } = useTheme();
  if (!colors.journalTipCheck) return <IconSymbol name="checkCircle" size={size} color={circleColor} />;

  return (
    <View style={[styles.circle, { width: size, height: size, backgroundColor: circleColor }]}>
      <IconSymbol name="check" size={Math.round(size * 0.65)} color={colors.journalTipCheck} />
    </View>
  );
}

const styles = StyleSheet.create({
  circle: { borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
});
