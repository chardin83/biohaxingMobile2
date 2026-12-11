import { useRouter } from 'expo-router';
import { useTheme } from 'expo-router/react-navigation';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, TouchableOpacity, View } from 'react-native';
import Svg, { Line } from 'react-native-svg';

import { ThemedText } from '@/components/ThemedText';
import AppCard from '@/components/ui/AppCard';
import { InfoButtonWithText } from '@/components/ui/InfoButtonWithText';
import { InformationCardLink } from '@/components/ui/InformationCardLink';
import ProgressBarWithLabel from '@/components/ui/ProgressbarWithLabel';
import { levels } from '@/constants/XP';
import { areas } from '@/locales/areas';
import { tips } from '@/locales/tips';
import { useStorage } from '@/src/context/StorageContext';
import { globalStyles } from '@/src/theme/globalStyles';
import { POSITIVE_VERDICTS, VerdictValue } from '@/types/verdict';

export function DashboardExperience() {
  const { myXP, myLevel, xpBreakdown } = useStorage();
  const nextLevel = levels.find(level => level.level === myLevel + 1);
  const xpMax = nextLevel?.requiredXP ?? levels.find(level => level.level === myLevel)?.requiredXP ?? 0;
  const progressText = `${myXP} / ${xpMax} XP`;

  return (
    <View style={styles.progressRow}>
      <View style={styles.progressBarWrap}>
        <InfoButtonWithText
          infoTextKey="dashboard.xpInfo"
          infoTextValues={{
            education: xpBreakdown?.education ?? 0,
            nutrition: xpBreakdown?.nutrition ?? 0,
            habits: xpBreakdown?.habits ?? 0,
            training: xpBreakdown?.training ?? 0,
          }}
        >
          <ProgressBarWithLabel progress={myXP / xpMax} label={progressText} height={12} />
        </InfoButtonWithText>
      </View>
    </View>
  );
}

// Helper function to add areaIds to the supplementAreasMap
function addAreaIdsToSupplementMap(map: Map<string, Set<string>>, refId: string, areaIds: string[]) {
  if (!map.has(refId)) map.set(refId, new Set<string>());
  const set = map.get(refId);
  if (!set) return;
  areaIds.forEach(id => set.add(id));
}

export default function DashboardContent() {
  const { t } = useTranslation(['common', 'areas']);
  const { myAreas, viewedTips, plans, nutritionXpClaims } = useStorage();
  const router = useRouter();
  const { colors } = useTheme();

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

  const [activeTab, setActiveTab] = React.useState<'coverage' | 'progress'>('progress');
  const progressTabBorder = activeTab === 'progress' ? colors.accentStrong : 'transparent';
  const coverageTabBorder = activeTab === 'coverage' ? colors.accentStrong : 'transparent';

  return (
    <View style={styles.content}>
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
    </View>
  );
}

const styles = StyleSheet.create({
  content: { alignItems: 'center', width: '100%' },
  hiddenAreasDivider: { marginVertical: 12 },
  hiddenAreasCard: {
    width: '90%',
    paddingVertical: 2,
    borderRadius: globalStyles.borders.borderRadius,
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
  progressRow: { flexDirection: 'row', width: '100%', alignItems: 'center', justifyContent: 'center' },
  progressBarWrap: {
    flex: 1,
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
