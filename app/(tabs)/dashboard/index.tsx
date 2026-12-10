import { useTheme } from 'expo-router/react-navigation';
import { useRouter } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { Image, Pressable, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Svg, { Line } from 'react-native-svg';

import { globalStyles } from '@/src/theme/globalStyles';
import DarkSmart from '@/assets/images/dark_orange1024.png';
import LightSmart from '@/assets/images/light_teal1024.png';
import { DashboardSyncSummary } from '@/components/DashboardSyncSummary';
import { ThemedText } from '@/components/ThemedText';
import AppCard from '@/components/ui/AppCard';
import Container from '@/components/ui/Container';
import { InfoButtonWithText } from '@/components/ui/InfoButtonWithText';
import { InformationCardLink } from '@/components/ui/InformationCardLink';
import ProgressBarWithLabel from '@/components/ui/ProgressbarWithLabel';
import { levels } from '@/constants/XP';
import { areas } from '@/locales/areas';
import { tips } from '@/locales/tips';
import { POSITIVE_VERDICTS, VerdictValue } from '@/types/verdict';

import { useStorage } from '../../../src/context/StorageContext';

// Helper function to add areaIds to the supplementAreasMap
function addAreaIdsToSupplementMap(map: Map<string, Set<string>>, refId: string, areaIds: string[]) {
  if (!map.has(refId)) map.set(refId, new Set<string>());
  const set = map.get(refId);
  if (!set) return;
  areaIds.forEach(id => set.add(id));
}

export default function DashboardScreen() {
  const { t } = useTranslation(['common', 'areas', 'levels']);
  const { myAreas, myXP, myLevel, viewedTips, plans, xpBreakdown, nutritionXpClaims } = useStorage();
  const safeXpBreakdown = xpBreakdown ?? { education: 0, nutrition: 0 };
  const router = useRouter();
  const { colors, dark } = useTheme();

  const Smart = dark ? DarkSmart : LightSmart;

  const nextLevel = levels.find(l => l.level === myLevel + 1);
  const xpMax = nextLevel?.requiredXP ?? levels.find(l => l.level === myLevel)?.requiredXP ?? 0;
  const progressText = `${myXP} / ${xpMax} XP`;
  const levelTitle = levels.find(o => o.level === myLevel)?.titleKey;

  const positiveVerdictsSet = React.useMemo(() => new Set(POSITIVE_VERDICTS), []);
  const viewedTipsByTipId = React.useMemo(() => Array.from(new Map((viewedTips ?? []).map(v => [v.tipId, v])).values()), [viewedTips]);

  const tipAreasMap = React.useMemo(() => {
    const map = new Map<string, Set<string>>();
    tips.forEach(tip => {
      map.set(tip.id, new Set((tip.areas || []).map(a => a.id)));
    });
    return map;
  }, []);

  const areaXP = React.useMemo(() => {
    const scores = new Map<string, number>();
    const addTipXP = (tipId: string, xp: number) => {
      if (!Number.isFinite(xp) || xp <= 0) return;
      tipAreasMap.get(tipId)?.forEach(areaId => scores.set(areaId, (scores.get(areaId) ?? 0) + xp));
    };
    viewedTipsByTipId.forEach(view => addTipXP(view.tipId, view.xpEarned));
    Object.values(nutritionXpClaims ?? {}).forEach(claim => addTipXP(claim.tipId, claim.xp));
    return scores;
  }, [viewedTipsByTipId, nutritionXpClaims, tipAreasMap]);
  const hiddenAreasWithXP = areas.filter(area => !myAreas.includes(area.id) && (areaXP.get(area.id) ?? 0) > 0);
  const [showHiddenAreas, setShowHiddenAreas] = React.useState(false);

  const getFavoriteTipsForArea = React.useCallback(
    (areaId: string) => {
      return tips
        .filter(tip => (tip.areas || []).some(a => a.id === areaId))
        .filter(tip => {
          const v = viewedTipsByTipId.find(vt => vt.tipId === tip.id);
          return v?.verdict && positiveVerdictsSet.has(v.verdict as VerdictValue);
        })
        .map(tip => t(`tips:${tip.id}.title`));
    },
    [t, viewedTipsByTipId, positiveVerdictsSet]
  );

  // Ny: karta från supplement-id till områden (härleds från tips)
  const supplementAreasMap = React.useMemo(() => {
    const map = new Map<string, Set<string>>();
    tips.forEach(tip => {
      const areaIds = (tip.areas || []).map(a => a.id);
      (tip.supplements || []).forEach(ref => {
        if (!ref?.id) return;
        addAreaIdsToSupplementMap(map, ref.id, areaIds);
      });
    });
    return map;
  }, []);

  const getTipIdsForSupplementAndArea = React.useCallback(
    (supId: string, areaId: string) => {
      const areaSet = supplementAreasMap.get(supId);

      if (!areaSet?.has(areaId)) {
        return [];
      }

      return tips
        .filter(tip => {
          const hasSupplement = (tip.supplements || []).some(s => s.id === supId);
          const hasArea = (tip.areas || []).some(a => a.id === areaId);

          return hasSupplement && hasArea;
        })
        .map(tip => tip.id);
    },
    [supplementAreasMap]
  );

  const getPlannedTipsForArea = React.useCallback(
    (areaId: string) => {
      const plannedTipIds = [...plans.training, ...plans.nutrition, ...plans.other]
        .map(entry => entry.tipId)
        .filter(Boolean)
        .filter(tipId => {
          const areaIds = tipAreasMap.get(tipId);
          return areaIds?.has(areaId);
        });

      const supplementTipIds = (plans.supplements || []).flatMap(plan =>
        (plan.supplements || [])
          .map(entry => entry?.supplement?.id)
          .filter(Boolean)
          .flatMap(supId => getTipIdsForSupplementAndArea(supId, areaId))
      );

      const allTipIds = Array.from(new Set([...plannedTipIds, ...supplementTipIds]));

      return allTipIds.map(tipId => t(`tips:${tipId}.title`));
    },
    [plans, t, tipAreasMap, getTipIdsForSupplementAndArea]
  );

  /* useEffect(() => {
    setMyXP(600); // Sätt en hög XP för att testa nivå 3
  }, [setMyXP]);*/

  /* const clearAllStorage = async () => {
    try {
      await AsyncStorage.multiRemove([
        "plans",
        "viewedTips"
      ]);
      console.log('✅ All storage cleared!');
    } catch (error) {
      console.error('❌ Error clearing storage:', error);
    }
  };
  
  // Kör denna en gång vid app-start (ta bort sedan!):
  useEffect(() => {
    clearAllStorage();
  }, []);*/

  // Hitta favorit-markerade tips för ett specifikt område

  const [activeTab, setActiveTab] = React.useState<'coverage' | 'progress'>('progress');
  const progressTabBorder = activeTab === 'progress' ? colors.accentStrong : 'transparent';
  const coverageTabBorder = activeTab === 'coverage' ? colors.accentStrong : 'transparent';

  return (
    <Container background="gradient" gradientKey="sunrise" gradientLocations={colors.gradients?.sunrise?.locations3 as any} centerContent syncWearableOnRefresh>
      <View style={styles.imageWrapper}>
        <Image source={Smart} style={styles.image} resizeMode="cover" testID="dashboard-image" />
        <Text
          style={[
            styles.levelOverlay,
            {
              color: colors.textWhite,
              textShadowColor: colors.accentStrong,
            },
          ]}
        >
          {t('general.level').toUpperCase()} {myLevel}
        </Text>
      </View>

      <ThemedText type="title3" style={[styles.title, { color: colors.accentStrong }]} uppercase>
        {t(`levels:${levelTitle}`)}
      </ThemedText>

      <View style={styles.progressRow}>
        <View style={styles.progressBarWrap}>
          <InfoButtonWithText
            infoTextKey="dashboard.xpInfo"
            infoTextValues={{
              education: safeXpBreakdown.education,
              nutrition: safeXpBreakdown.nutrition,
              habits: xpBreakdown?.habits ?? 0,
              training: xpBreakdown?.training ?? 0,
            }}
          >
            <ProgressBarWithLabel progress={myXP / xpMax} label={progressText} height={12} />
          </InfoButtonWithText>
        </View>
      </View>
      <DashboardSyncSummary />
      {/* Tabbar under progressbaren */}
      <View style={styles.tabBarRow}>
        <Pressable style={[styles.tabButton, { borderBottomColor: progressTabBorder }]} onPress={() => setActiveTab('progress')}>
          <ThemedText
            type="defaultSemiBold"
            style={{
              color: activeTab === 'progress' ? colors.accentStrong : colors.textMuted,
            }}
          >
            {t('common:dashboard.myProgress')}
          </ThemedText>
        </Pressable>
        <Pressable style={[styles.tabButton, { borderBottomColor: coverageTabBorder }]} onPress={() => setActiveTab('coverage')}>
          <ThemedText
            type="defaultSemiBold"
            style={{
              color: activeTab === 'coverage' ? colors.accentStrong : colors.textMuted,
            }}
          >
            {t('common:dashboard.checkCoverage')}
          </ThemedText>
        </Pressable>
      </View>

      {areas
        .filter(item => myAreas.includes(item.id) || (showHiddenAreas && (areaXP.get(item.id) ?? 0) > 0))
        .sort((a, b) => Number(myAreas.includes(b.id)) - Number(myAreas.includes(a.id)))
        .map(item => {
          const areaId = item.id;
          const favoriteTipsList = getFavoriteTipsForArea(areaId);
          const plannedTipsList = getPlannedTipsForArea(areaId);

          let description = '';
          if (activeTab === 'coverage') {
            description = plannedTipsList.length > 0 ? plannedTipsList.join('\n') : t('common:dashboard.noPlanned');
          } else {
            description = favoriteTipsList.length > 0 ? favoriteTipsList.join('\n') : t('common:dashboard.noFavorites');
          }
          const totalXPForArea = Math.round(areaXP.get(areaId) ?? 0);

          const hasAnyGoalInArea = [...plans.training, ...plans.nutrition, ...plans.other].some(entry => {
            const areaIds = tipAreasMap.get(entry.tipId);
            return areaIds?.has(areaId);
          });

          const hasAnySupplementInArea = (plans.supplements || []).some(plan =>
            (plan.supplements || []).some(entry => {
              const supId = entry?.supplement?.id;
              if (!supId) return false;
              const areaSet = supplementAreasMap.get(supId);
              return areaSet?.has(areaId) ?? false;
            })
          );

          const hasAnyTipInArea = hasAnyGoalInArea || hasAnySupplementInArea;

          // Visa checkIcon när coverage-tabben är aktiv, annars XP
          const isActiveForCard = activeTab === 'coverage' ? hasAnyTipInArea : false;
          const xpForCard = activeTab === 'coverage' ? undefined : totalXPForArea;

          return (
            <React.Fragment key={areaId}>
              {showHiddenAreas && areaId === hiddenAreasWithXP[0]?.id && (
                <Svg width="90%" height={2} style={styles.hiddenAreasDivider}>
                  <Line x1={0} y1={1} x2="100%" y2={1} stroke={colors.primary} strokeWidth={1} strokeDasharray="6 6" />
                </Svg>
              )}
              <AppCard
                icon={item.icon}
                title={t(`areas:${item.id}.title`)}
                description={description}
                isActive={isActiveForCard}
                xp={xpForCard}
                onPress={() =>
                  router.push({
                    pathname: '/dashboard/area/[areaId]',
                    params: { areaId },
                  })
                }
              />
            </React.Fragment>
          );
        })}

      {hiddenAreasWithXP.length > 0 && !showHiddenAreas && (
        <InformationCardLink
          title={t('common:dashboard.hiddenAreasXP')}
          subtitle={t('common:dashboard.hiddenAreasXPSubtitle')}
          accessory={<ThemedText style={{ color: colors.primary }}>{t('common:dashboard.showHiddenAreas')}</ThemedText>}
          iconName="question"
          iconColor={colors.primary}
          style={[globalStyles.card, styles.hiddenAreasCard, { backgroundColor: colors.primaryVeryWeak, borderColor: colors.primary }]}
          onPress={() => setShowHiddenAreas(true)}
        />
      )}
      <View style={styles.editLinkRow}>
        <TouchableOpacity onPress={() => router.push('/(manage)/areas')} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
          <ThemedText style={[styles.editButtonText, { color: colors.accentStrong }]}>{t('common:dashboard.editAreas')}</ThemedText>
        </TouchableOpacity>
      </View>
    </Container>
  );
}

const styles = StyleSheet.create({
  hiddenAreasDivider: { marginVertical: 12 },
  hiddenAreasCard: {
    width: '90%',
    paddingVertical: 2,
    borderRadius: globalStyles.borders.borderRadius,
  },
  imageWrapper: {
    position: 'relative',
    width: '100%',
    height: 300,
    alignItems: 'center',
    justifyContent: 'flex-end',
    //overflow: 'hidden', // Lägg till denna rad!
  },
  image: {
    position: 'absolute', // Lägg till denna rad!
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
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginTop: 20,
    marginBottom: 10,
    textTransform: 'uppercase',
  },
  editLinkRow: {
    width: '100%',
    alignItems: 'flex-end',
    paddingRight: 20,
    marginTop: 12,
    marginBottom: 24,
  },
  editButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressBarWrap: {
    flex: 1,
  },
  infoButton: {
    position: 'absolute',
    right: 0,
    width: 22,
    height: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoButtonText: {
    fontWeight: '700',
  },
  infoText: {
    marginTop: 6,
  },
  tabBarRow: {
    flexDirection: 'row',
    marginTop: 8,
    marginBottom: 0,
    gap: 10,
    // 'gap' is not supported in all React Native versions, so use marginRight on children if needed
  },
  tabButton: {
    paddingBottom: 10,
    borderBottomWidth: 2,
  },
});
