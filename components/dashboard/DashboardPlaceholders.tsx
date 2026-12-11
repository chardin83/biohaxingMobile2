import { useTheme } from 'expo-router/react-navigation';
import { useTranslation } from 'react-i18next';
import { Image, StyleSheet, Text, View } from 'react-native';

import DarkSmart from '@/assets/images/dark_orange1024.png';
import LightSmart from '@/assets/images/light_teal1024.png';
import { ThemedText } from '@/components/ThemedText';
import { Card } from '@/components/ui/Card';
import { levels } from '@/constants/XP';

export function DashboardHeader({ level }: Readonly<{ level?: number }>) {
  const { t } = useTranslation(['common', 'levels']);
  const { colors, dark } = useTheme();
  const Smart = dark ? DarkSmart : LightSmart;
  const levelTitle = levels.find(item => item.level === level)?.titleKey;

  return (
    <>
      <View style={styles.imageWrapper}>
        <Image source={Smart} style={styles.image} resizeMode="cover" testID="dashboard-image" />
        {level !== undefined ? (
          <Text
            style={[
              styles.levelOverlay,
              {
                color: colors.textWhite,
                textShadowColor: colors.accentStrong,
              },
            ]}
          >
            {t('general.level').toUpperCase()} {level}
          </Text>
        ) : (
          <View style={[styles.levelOverlaySkeleton, { backgroundColor: colors.textWeak }]} />
        )}
      </View>

      {levelTitle ? (
        <ThemedText type="title3" style={[styles.title, { color: colors.accentStrong }]} uppercase>
          {t(`levels:${levelTitle}`)}
        </ThemedText>
      ) : (
        <View style={[styles.levelTitleSkeleton, { backgroundColor: colors.textWeak }]} />
      )}
    </>
  );
}

export function DashboardXPPlaceholder() {
  const { colors } = useTheme();
  return <View style={[styles.xpSkeleton, { backgroundColor: colors.textWeak }]} />;
}

export function DashboardBodyPlaceholder() {
  const { colors } = useTheme();
  const fill = { backgroundColor: colors.textWeak };
  return (
    <View style={styles.bodySkeleton} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <View style={styles.tabsSkeleton}>
        <View style={[styles.line, styles.tabSkeleton, fill]} />
        <View style={[styles.line, styles.tabSkeleton, fill]} />
      </View>
      {[0, 1, 2].map(row => (
        <Card key={row} style={styles.areaSkeleton}>
          <View style={[styles.areaIconSkeleton, fill]} />
          <View style={styles.areaLines}>
            <View style={[styles.line, styles.areaTitleSkeleton, fill]} />
            <View style={[styles.line, fill]} />
          </View>
        </Card>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  imageWrapper: {
    position: 'relative',
    width: '100%',
    height: 300,
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  image: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
  },
  levelOverlay: {
    position: 'absolute',
    bottom: 22,
    fontSize: 25,
    fontWeight: 'bold',
    paddingHorizontal: 12,
    borderRadius: 6,
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 6,
  },
  title: {
    fontWeight: 'bold',
    marginBottom: 10,
  },
  levelOverlaySkeleton: { position: 'absolute', bottom: 22, height: 24, width: 96, borderRadius: 6 },
  levelTitleSkeleton: { width: '32%', height: 18, borderRadius: 9, marginBottom: 10 },
  xpSkeleton: { alignSelf: 'center', width: 200, maxWidth: '100%', height: 12, marginVertical: 8, borderRadius: 5 },
  bodySkeleton: { width: '100%', alignItems: 'center' },
  tabsSkeleton: { flexDirection: 'row', gap: 12, marginVertical: 12 },
  tabSkeleton: { width: 96 },
  line: { height: 14, borderRadius: 7 },
  areaSkeleton: { width: '90%', flexDirection: 'row', alignItems: 'center', gap: 12 },
  areaIconSkeleton: { width: 32, height: 32, borderRadius: 16 },
  areaLines: { flex: 1, gap: 8 },
  areaTitleSkeleton: { width: '62%' },
});
