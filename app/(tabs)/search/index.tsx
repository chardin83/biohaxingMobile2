import { router, useLocalSearchParams } from 'expo-router';
import { useTheme } from 'expo-router/react-navigation';
import React, { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';

import { Collapsible } from '@/components/Collapsible';
import { ThemedText } from '@/components/ThemedText';
import Badge from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import Container from '@/components/ui/Container';
import { IconSymbol } from '@/components/ui/IconSymbol';
import TextInput from '@/components/ui/inputs/TextInput';
import Notice from '@/components/ui/Notice';
import { PressableCard } from '@/components/ui/PressableCard';
import { type BodyPart, bodyParts as allBodyParts } from '@/locales/bodyParts';
import { TargetPeriod, Tip, tips } from '@/locales/tips';
import { useStorage } from '@/src/context/StorageContext';
import { globalStyles } from '@/src/theme/globalStyles';
import { PlanCategory } from '@/types/planCategory';
import { getTipUserAge, matchesTipAge } from '@/utils/tipAge';

type SearchResultRow = { kind: 'level'; level: number; count: number } | { kind: 'tip'; tip: Tip; lastInLevel: boolean };

export default function TipsSearchScreen() {
  const { t } = useTranslation();
  const { myLevel, plans, userProfile } = useStorage();
  const age = getTipUserAge(userProfile?.birthDate);
  const [filterByAge, setFilterByAge] = useState(true);
  const ageFilterActive = filterByAge && age !== undefined;
  const params = useLocalSearchParams<{
    targetPeriods?: string | string[];
    planCategories?: string | string[];
    goalIntro?: string;
    fromPlan?: string;
    inPlan?: string;
    filterRequestId?: string;
  }>();
  const [query, setQuery] = useState('');
  const [selectedAreas, setSelectedAreas] = useState<string[]>([]);
  const [showFilter, setShowFilter] = useState(false);
  const [selectedLevels, setSelectedLevels] = useState<number[]>([]);
  const [selectedPlanCategories, setSelectedPlanCategories] = useState<PlanCategory[]>([]);
  const [selectedBodyParts, setSelectedBodyParts] = useState<BodyPart['id'][]>([]);
  const [selectedTargetPeriods, setSelectedTargetPeriods] = useState<TargetPeriod[]>([]);
  const [hasTargetsFilter, setHasTargetsFilter] = useState<boolean | null>(null);
  const [inPlanFilter, setInPlanFilter] = useState<boolean | null>(null);
  const [collapsedGroups, setCollapsedGroups] = useState<{ userLevel: number; levels: number[] }>();
  const collapsedLevels = collapsedGroups?.userLevel === myLevel ? collapsedGroups.levels : undefined;
  useEffect(() => {
    if (params.inPlan === 'no') setInPlanFilter(false);
    else if (params.inPlan === 'yes') setInPlanFilter(true);
    else setInPlanFilter(null);
  }, [params.inPlan, params.filterRequestId]);
  const plannedTipIds = useMemo(() => {
    const ids = new Set([...(plans?.training ?? []), ...(plans?.nutrition ?? []), ...(plans?.other ?? [])].map(entry => entry.tipId));
    const supplementIds = new Set((plans?.supplements ?? []).flatMap(plan => plan.supplements.map(entry => entry.supplement.id)));
    tips.forEach(tip => {
      if (tip.supplements?.some(supplement => supplementIds.has(supplement.id))) ids.add(tip.id);
    });
    return ids;
  }, [plans]);
  const { colors } = useTheme();
  const introCategory = params.goalIntro;
  const [dismissedIntro, setDismissedIntro] = useState<string>();
  const showGoalIntro =
    introCategory !== dismissedIntro &&
    (introCategory === 'training' || introCategory === 'nutrition' || introCategory === 'other') &&
    selectedPlanCategories.length === 1 &&
    selectedPlanCategories[0] === introCategory;

  // Always collapse filter panel on navigation/param change
  useEffect(() => {
    setShowFilter(false);
  }, [params.targetPeriods, params.planCategories]);

  const toggleSelection = <T,>(currentValues: T[], nextValue: T): T[] =>
    currentValues.includes(nextValue) ? currentValues.filter(value => value !== nextValue) : [...currentValues, nextValue];

  const initialTargetPeriods = useMemo(() => {
    const rawValue = params.targetPeriods;
    const joinedValue = Array.isArray(rawValue) ? rawValue.join(',') : rawValue;

    if (!joinedValue) {
      return [];
    }

    return joinedValue
      .split(',')
      .map(value => value.trim())
      .filter((value): value is TargetPeriod => value === 'daily' || value === 'weekly');
  }, [params.targetPeriods]);

  const initialPlanCategories = useMemo(() => {
    const rawValue = params.planCategories;
    const joinedValue = Array.isArray(rawValue) ? rawValue.join(',') : rawValue;

    if (!joinedValue) {
      return [];
    }

    return joinedValue
      .split(',')
      .map(value => value.trim())
      .filter((value): value is PlanCategory => value === 'nutrition' || value === 'training' || value === 'supplement' || value === 'other');
  }, [params.planCategories]);

  useEffect(() => {
    if (initialTargetPeriods.length > 0) {
      setSelectedTargetPeriods(initialTargetPeriods);
    }
  }, [initialTargetPeriods]);

  useEffect(() => {
    if (initialPlanCategories.length > 0) {
      setSelectedPlanCategories(initialPlanCategories);
    }
  }, [initialPlanCategories]);

  const allPlanCategories = useMemo(
    () =>
      [...new Set(tips.flatMap(tip => tip.planCategory ?? ['other']))].sort((a, b) =>
        t('common:planCategory.' + a).localeCompare(t('common:planCategory.' + b))
      ),
    [t]
  );

  const filteredTips = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tips
      .filter(tip => !filterByAge || matchesTipAge(tip, age))
      .filter(tip => hasTargetsFilter === null || Boolean(tip.targetPeriod) === hasTargetsFilter)
      .filter(
        tip =>
          (selectedAreas.length === 0 || tip.areas.some(a => selectedAreas.includes(a.id))) &&
          (selectedLevels.length === 0 || selectedLevels.includes(tip.level ?? 1)) &&
          (selectedPlanCategories.length === 0 ||
            (tip.planCategory ?? ['other' as PlanCategory]).some(category => selectedPlanCategories.includes(category))) &&
          (selectedBodyParts.length === 0 || (tip.bodyParts ?? []).some(bodyPart => selectedBodyParts.includes(bodyPart))) &&
          (selectedTargetPeriods.length === 0 || (tip.targetPeriod ? selectedTargetPeriods.includes(tip.targetPeriod) : false)) &&
          (inPlanFilter === null || plannedTipIds.has(tip.id) === inPlanFilter)
      )
      .map(tip => ({ tip, title: t('tips:' + tip.title) }))
      .filter(
        ({ tip, title }) =>
          !q ||
          title.toLowerCase().includes(q) ||
          t('tips:' + tip.description.descriptionKey)
            .toLowerCase()
            .includes(q)
      )
      .sort((a, b) => a.title.localeCompare(b.title))
      .map(({ tip }) => tip);
  }, [
    query,
    t,
    selectedAreas,
    selectedLevels,
    selectedPlanCategories,
    selectedBodyParts,
    selectedTargetPeriods,
    inPlanFilter,
    hasTargetsFilter,
    plannedTipIds,
    filterByAge,
    age,
  ]);

  const groupedResults = useMemo(() => {
    const byLevel = new Map<number, Tip[]>();
    filteredTips.forEach(tip => {
      const level = tip.level ?? 1;
      const group = byLevel.get(level) ?? [];
      group.push(tip);
      byLevel.set(level, group);
    });
    return [...byLevel.entries()]
      .sort(([a], [b]) => {
        if (a === myLevel) return -1;
        if (b === myLevel) return 1;
        return a - b;
      })
      .map(([level, levelTips]) => ({ level, levelTips }));
  }, [filteredTips, myLevel]);
  const resultRows = useMemo(() => {
    const rows: SearchResultRow[] = [];
    for (const { level, levelTips } of groupedResults) {
      rows.push({ kind: 'level', level, count: levelTips.length });
      if (level > myLevel + 1 || collapsedLevels?.includes(level)) continue;
      levelTips.forEach((tip, index) => rows.push({ kind: 'tip', tip, lastInLevel: index === levelTips.length - 1 }));
    }
    return rows;
  }, [collapsedLevels, groupedResults, myLevel]);
  const matchCount = filteredTips.filter(tip => (tip.level ?? 1) <= myLevel + 1).length;

  const activeFilterCount =
    selectedAreas.length +
    selectedLevels.length +
    selectedPlanCategories.length +
    selectedBodyParts.length +
    selectedTargetPeriods.length +
    Number(inPlanFilter !== null) +
    Number(hasTargetsFilter !== null) +
    Number(ageFilterActive);

  const allLevels = [...new Set(tips.map(tip => tip.level ?? 1))].sort((a, b) => a - b);

  const selectedFilterLabels = useMemo(() => {
    const labels = [
      ...(hasTargetsFilter === null ? [] : [t(hasTargetsFilter ? 'common:filter.withTargets' : 'common:filter.withoutTargets')]),
      ...(ageFilterActive ? [t('common:filter.ageMatching')] : []),
      ...selectedAreas.map(areaId => t('areas:' + areaId + '.title')),
      ...selectedLevels.map(level => `${t('common:filter.level')} ${level}`),
      ...selectedPlanCategories.map(category => t('common:planCategory.' + category)),
      ...selectedBodyParts.map(bodyPart => t('bodyParts.' + bodyPart)),
      ...selectedTargetPeriods.map(period => t(`common:filter.${period}`)),
      ...(inPlanFilter === null ? [] : [`${t('common:filter.inPlan')}: ${t(inPlanFilter ? 'common:filter.yes' : 'common:filter.no')}`]),
    ];

    return labels;
  }, [selectedAreas, selectedLevels, selectedPlanCategories, selectedBodyParts, selectedTargetPeriods, inPlanFilter, hasTargetsFilter, t, ageFilterActive]);

  const visibleSelectedFilterLabels = selectedFilterLabels.slice(0, 3);
  const hiddenSelectedFilterCount = Math.max(0, selectedFilterLabels.length - visibleSelectedFilterLabels.length);

  const renderTip = (item: Tip) => {
    const firstAreaId = item.areas[0]?.id;

    return (
      <PressableCard
        key={item.id}
        onPress={() => {
          if (!firstAreaId || (item.level ?? 1) > myLevel + 1) {
            return;
          }

          router.push({
            pathname: `/dashboard/area/${firstAreaId}/details` as any,
            params: {
              tipId: item.id,
              expandAreas: '1',
              ...(params.fromPlan === '1' ? { fromPlan: '1' } : {}),
            },
          });
        }}
      >
        <View style={styles.badgeRow}>
          {item.targetPeriod ? (
            <Badge variant="overlay" style={[styles.toggleBadge, styles.badgeTargetOpacity]}>
              <ThemedText type="pill" style={[styles.bold, { color: colors.textWhite }]}>
                {t(`common:filter.${item.targetPeriod}`)}
              </ThemedText>
            </Badge>
          ) : (
            <View style={styles.flex1width1} />
          )}
          <View style={globalStyles.flex1} />
          <Badge variant="overlay" style={[styles.toggleBadge, styles.levelBadge, styles.badgeLevelOpacity, { backgroundColor: colors.accentDefault }]}>
            <ThemedText type="pill" style={[styles.bold]}>
              {`${t('common:filter.level')} ${item.level ?? 1}`}
            </ThemedText>
          </Badge>
        </View>
        <View style={styles.titleRow}>
          <View style={styles.titleRowInner}>
            <ThemedText type="title3" style={styles.title} numberOfLines={1} ellipsizeMode="tail">
              {(item.level ?? 1) > myLevel ? '🔒 ' : ''}
              {t('tips:' + item.title)}
            </ThemedText>
          </View>
        </View>
        <View style={styles.areaBadgeRowNoWrap}>
          {item.areas.slice(0, 2).map(a => (
            <Badge key={a.id} variant="overlay" style={styles.toggleBadge}>
              <ThemedText type="pill" style={styles.badgeLabel}>
                {t('areas:' + a.id + '.title')}
              </ThemedText>
            </Badge>
          ))}
          {item.areas.length > 2 && (
            <Badge variant="overlay" style={[styles.badgeAreaOverflow, { backgroundColor: colors.cardBorder }]}>
              <ThemedText type="pill" style={styles.badgeAreaOverflowLabel}>
                {`+${item.areas.length - 2}`}
              </ThemedText>
            </Badge>
          )}
        </View>
        {item.veganInfo && (
          <Badge style={[styles.veganBadge, { backgroundColor: colors.surfaceGreen, borderColor: colors.surfaceGreenBorder }]}>
            <IconSymbol name="vegan" size={16} color={colors.surfaceGreenBorder} />
            <ThemedText type="pill" style={styles.veganBadgeText}>
              {t(`tips:${item.veganInfo}.title`)}
            </ThemedText>
          </Badge>
        )}
        {item.minAge !== undefined && <ThemedText type="caption">{t('common:tipsList.minimumAge', { age: item.minAge })}</ThemedText>}
        <ThemedText type="default" style={styles.desc} numberOfLines={2} ellipsizeMode="tail">
          {t('tips:' + item.description.descriptionKey)}
        </ThemedText>
      </PressableCard>
    );
  };

  return (
    <Container
      background="gradient"
      gradientKey="sunrise"
      gradientLocations={colors.gradients.sunrise.locations1 as any}
      scrollable={false}
      style={styles.container}
      contentContainerStyle={styles.containerContentOverride}
    >
      <TextInput label={t('search.label')} value={query} onChangeText={setQuery} containerStyle={styles.inputMargin} />
      {showFilter && (
        <ScrollView style={styles.filterScrollView} contentContainerStyle={styles.filterContentContainer} showsVerticalScrollIndicator={false}>
          <TouchableOpacity
            accessibilityRole="checkbox"
            accessibilityState={{ checked: filterByAge }}
            accessibilityLabel={t('common:filter.ageMatching')}
            onPress={() => setFilterByAge(value => !value)}
          >
            <Badge variant="overlay" style={[styles.toggleBadge, filterByAge && { backgroundColor: colors.accentDefault }]}>
              <ThemedText type="caption" style={styles.badgeLabel}>
                {t('common:filter.ageMatching')}
              </ThemedText>
            </Badge>
          </TouchableOpacity>
          {age === undefined && (
            <ThemedText type="caption" style={{ color: colors.textMuted }}>
              {t('common:filter.ageUnknown')}
            </ThemedText>
          )}
          <ThemedText type="label" style={styles.filterLabel}>
            {t('common:filter.inPlan')}
          </ThemedText>
          <View style={styles.filterView}>
            {[true, false].map(value => (
              <Badge
                key={String(value)}
                variant="overlay"
                style={[styles.toggleBadge, inPlanFilter === value && { backgroundColor: colors.accentDefault }]}
                onPress={() => setInPlanFilter(current => (current === value ? null : value))}
              >
                <ThemedText type="caption" style={styles.badgeLabel}>
                  {t(value ? 'common:filter.yes' : 'common:filter.no')}
                </ThemedText>
              </Badge>
            ))}
          </View>
          <ThemedText type="label" style={styles.filterLabel}>
            {t('common:filter.hasTargets')}
          </ThemedText>
          <View style={styles.filterView}>
            {([null, true, false] as const).map(value => {
              let labelKey = 'allTips';
              if (value === true) labelKey = 'withTargets';
              if (value === false) labelKey = 'withoutTargets';
              return (
                <Badge
                  key={String(value)}
                  variant="overlay"
                  style={[styles.toggleBadge, hasTargetsFilter === value && { backgroundColor: colors.accentDefault }]}
                  onPress={() => setHasTargetsFilter(value)}
                >
                  <ThemedText type="caption" style={styles.badgeLabel}>
                    {t(`common:filter.${labelKey}`)}
                  </ThemedText>
                </Badge>
              );
            })}
          </View>
          {/* Area-filter */}
          <ThemedText type="label" style={styles.filterLabel}>
            {t('common:filter.area')}
          </ThemedText>
          <View style={styles.filterView}>
            {[...new Set(tips.flatMap(tip => tip.areas.map(a => a.id)))].map(areaId => (
              <Badge
                key={areaId}
                variant="overlay"
                style={[styles.toggleBadge, selectedAreas.includes(areaId) && { backgroundColor: colors.accentDefault }]}
                onPress={() => setSelectedAreas(currentValues => toggleSelection(currentValues, areaId))}
              >
                <ThemedText type="caption" style={styles.badgeLabel}>
                  {t('areas:' + areaId + '.title')}
                </ThemedText>
              </Badge>
            ))}
          </View>
          {/* Level-filter */}
          <ThemedText type="label" style={styles.filterLabel}>
            {t('common:filter.level')}
          </ThemedText>
          <View style={styles.filterView}>
            {allLevels.map(level => (
              <Badge
                key={level}
                variant="overlay"
                style={[styles.toggleBadge, selectedLevels.includes(level) && { backgroundColor: colors.accentDefault }]}
                onPress={() => setSelectedLevels(currentValues => toggleSelection(currentValues, level))}
              >
                <ThemedText type="caption" style={styles.badgeLabel}>{`${level}`}</ThemedText>
              </Badge>
            ))}
          </View>
          {/* PlanCategory-filter */}
          <ThemedText type="label" style={styles.filterLabel}>
            {t('common:filter.planCategory')}
          </ThemedText>
          <View style={styles.filterView}>
            {allPlanCategories.map(cat => (
              <Badge
                key={cat}
                variant="overlay"
                style={[styles.toggleBadge, selectedPlanCategories.includes(cat as PlanCategory) && { backgroundColor: colors.accentDefault }]}
                onPress={() => setSelectedPlanCategories(currentValues => toggleSelection(currentValues, cat as PlanCategory))}
              >
                <ThemedText type="caption" style={styles.badgeLabel}>
                  {t('common:planCategory.' + cat)}
                </ThemedText>
              </Badge>
            ))}
          </View>
          {/* BodyPart-filter */}
          <ThemedText type="label" style={styles.filterLabel}>
            {t('common:filter.bodyPart')}
          </ThemedText>
          <View style={styles.filterView}>
            {allBodyParts.map(bp => (
              <Badge
                key={bp.id}
                variant="overlay"
                style={[styles.toggleBadge, selectedBodyParts.includes(bp.id) && { backgroundColor: colors.accentDefault }]}
                onPress={() => setSelectedBodyParts(currentValues => toggleSelection(currentValues, bp.id))}
              >
                <ThemedText type="caption" style={styles.badgeLabel}>
                  {t('bodyParts.' + bp.id)}
                </ThemedText>
              </Badge>
            ))}
          </View>
          <ThemedText type="label" style={styles.filterLabel}>
            {t('common:filter.targets')}
          </ThemedText>
          <View style={styles.filterView}>
            {(['daily', 'weekly'] as TargetPeriod[]).map(period => (
              <Badge
                key={period}
                variant="overlay"
                style={[styles.toggleBadge, selectedTargetPeriods.includes(period) && { backgroundColor: colors.accentDefault }]}
                onPress={() => setSelectedTargetPeriods(currentValues => toggleSelection(currentValues, period))}
              >
                <ThemedText type="caption" style={styles.badgeLabel}>
                  {t(`common:filter.${period}`)}
                </ThemedText>
              </Badge>
            ))}
          </View>
        </ScrollView>
      )}
      <View style={styles.filterActionsRow}>
        <TouchableOpacity onPress={() => setShowFilter(v => !v)}>
          <ThemedText type="default" style={[styles.filterButtonLabel, { color: colors.accentDefault }]}>
            {showFilter ? `Filter (${activeFilterCount})` : 'Filter'}
          </ThemedText>
        </TouchableOpacity>
        <TouchableOpacity
          accessibilityRole="button"
          onPress={() => {
            setSelectedAreas([]);
            setSelectedLevels([]);
            setSelectedPlanCategories([]);
            setSelectedBodyParts([]);
            setSelectedTargetPeriods([]);
            setInPlanFilter(null);
            setHasTargetsFilter(null);
            setFilterByAge(false);
          }}
        >
          <ThemedText type="default" style={[styles.filterButtonLabel, { color: colors.accentDefault }]}>
            {t('common:filter.clearAll')}
          </ThemedText>
        </TouchableOpacity>
      </View>
      <TouchableOpacity onPress={() => setShowFilter(v => !v)}>
        {!showFilter && selectedFilterLabels.length > 0 && (
          <View style={styles.collapsedFilterPills}>
            {visibleSelectedFilterLabels.map((label, index) => (
              <Badge
                key={`${label}-${index}`}
                variant="overlay"
                style={[styles.toggleBadge, styles.collapsedFilterPill, { backgroundColor: colors.accentDefault }]}
              >
                <ThemedText type="caption" style={[styles.badgeLabel, styles.collapsedFilterPillLabel, { color: colors.textWhite }]}>
                  {label}
                </ThemedText>
              </Badge>
            ))}
            {hiddenSelectedFilterCount > 0 && (
              <Badge variant="overlay" style={[styles.toggleBadge, styles.collapsedFilterPill, { backgroundColor: colors.cardBorder }]}>
                <ThemedText type="caption" style={[styles.badgeLabel, styles.collapsedFilterOverflowLabel, { color: colors.textMuted }]}>
                  {`+${hiddenSelectedFilterCount}`}
                </ThemedText>
              </Badge>
            )}
          </View>
        )}
      </TouchableOpacity>
      {showGoalIntro && (
        <Notice
          style={styles.goalIntroNotice}
          variant="tutorial"
          iconName="calendarCheck"
          title={t(`common:search.goalIntro.${introCategory}.title`)}
          message={t(`common:search.goalIntro.${introCategory}.message`)}
          onDismiss={() => setDismissedIntro(introCategory)}
        />
      )}
      <ThemedText type="default" style={styles.resultCount}>
        {`${matchCount} tips`}
      </ThemedText>
      <FlatList
        data={resultRows}
        keyExtractor={item => (item.kind === 'level' ? `${myLevel}-level-${item.level}` : `${myLevel}-tip-${item.tip.id}`)}
        contentContainerStyle={styles.resultsListContent}
        renderItem={({ item }) => {
          if (item.kind === 'tip') {
            return <Card style={[styles.levelTipRow, item.lastInLevel && styles.lastLevelTipRow]}>{renderTip(item.tip)}</Card>;
          }
          const { level, count } = item;
          let label = '';
          if (level === myLevel) {
            label = t('common:tipsList.yourLevel');
          } else if (level === myLevel + 1) {
            label = t('common:tipsList.exploreNextLevel');
          }
          const levelTitle = t('common:tipsList.levelTitle', { level });
          const title = label ? levelTitle + ' · ' + label : levelTitle;
          if (level > myLevel + 1) {
            return (
              <Card>
                <View style={styles.hiddenLevelRow}>
                  <ThemedText type="title3" numberOfLines={1} style={styles.hiddenLevelTitle}>
                    {title}
                  </ThemedText>
                  <ThemedText type="caption" numberOfLines={1} style={{ color: colors.textMuted }}>
                    🔒 {t('common:tipsList.lockedTips', { count })}
                  </ThemedText>
                </View>
              </Card>
            );
          }
          const isOpen = !collapsedLevels?.includes(level);
          return (
            <Card style={isOpen && styles.openLevelHeader}>
              <Collapsible
                title={title}
                titleType="title3"
                isOpen={isOpen}
                onOpenChange={open => {
                  const previous = collapsedLevels ?? [];
                  setCollapsedGroups({ userLevel: myLevel, levels: open ? previous.filter(value => value !== level) : [...previous, level] });
                }}
                contentStyle={styles.levelContent}
              />
            </Card>
          );
        }}
        ListEmptyComponent={
          <ThemedText type="default" style={styles.empty}>
            {t('common:search.noTipsFound')}
          </ThemedText>
        }
      />
    </Container>
  );
}

const styles = StyleSheet.create({
  goalIntroNotice: { marginBottom: 10 },
  hiddenLevelRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  hiddenLevelTitle: { flex: 1 },
  levelContent: { marginLeft: 0, marginTop: 12 },
  openLevelHeader: { borderBottomLeftRadius: 0, borderBottomRightRadius: 0, borderBottomWidth: 0, marginBottom: 0, paddingBottom: 0 },
  levelTipRow: { borderRadius: 0, borderTopWidth: 0, borderBottomWidth: 0, marginVertical: 0, paddingVertical: 0 },
  lastLevelTipRow: {
    borderBottomLeftRadius: globalStyles.card.borderRadius,
    borderBottomRightRadius: globalStyles.card.borderRadius,
    borderBottomWidth: globalStyles.card.borderWidth,
    marginBottom: globalStyles.card.marginVertical,
    paddingBottom: globalStyles.card.padding,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 2,
  },
  badgeTargetOpacity: {
    opacity: 0.7,
  },
  badgeLevelOpacity: {
    opacity: 0.8,
  },
  flex1width1: {
    flex: 1,
    width: 1,
  },
  titleRowInner: {
    flex: 1,
    minWidth: 0,
  },
  container: {
    flex: 1,
    padding: 16,
    paddingTop: 80,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  title: {
    fontWeight: 'bold',
    fontSize: 16,
    marginBottom: 4,
    flexShrink: 1,
  },
  desc: { marginBottom: 4 },
  veganBadge: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4, marginBottom: 6 },
  veganBadgeText: { flexShrink: 1 },
  areaBadgeRowNoWrap: {
    flexDirection: 'row',
    flexWrap: 'nowrap',
    marginTop: 2,
    marginBottom: 2,
  },
  badgeAreaOverflow: {
    opacity: 0.5,
    paddingHorizontal: 9,
  },
  badgeAreaOverflowLabel: {
    opacity: 0.8,
  },
  badge: {
    marginRight: 6,
    marginBottom: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  badgeLabel: {
    fontSize: 12,
  },
  badgeLabelSmall: {
    fontSize: 11,
  },
  bold: {
    fontWeight: 'bold',
  },
  toggleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
    marginBottom: 8,
  },
  targetBadge: {
    marginLeft: 8,
  },
  levelBadge: {
    marginLeft: 8,
  },
  areas: { fontSize: 12 },
  empty: { textAlign: 'center', marginTop: 40 },
  inputMargin: { marginBottom: 20 },
  resultCount: { fontSize: 16, marginBottom: 12 },
  resultsListContent: {
    paddingBottom: 220,
  },
  containerContentOverride: {
    paddingTop: 50,
    paddingBottom: 0,
  },
  filterButton: {
    position: 'absolute',
    top: 10,
    right: 10,
    borderRadius: 12,
    padding: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterScrollView: {
    maxHeight: 420,
    marginBottom: 8,
  },
  filterContentContainer: {
    paddingBottom: 8,
  },
  filterLabel: {
    marginBottom: 2,
    fontSize: 13,
    fontWeight: 'bold',
  },
  filterView: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 8,
  },
  filterButtonLabel: {
    fontWeight: 'bold',
    fontSize: 16,
    paddingVertical: 8,
  },
  filterActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  collapsedFilterPills: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 8,
  },
  collapsedFilterPill: {
    marginBottom: 6,
  },
  collapsedFilterPillLabel: {},
  collapsedFilterOverflowLabel: {
    fontWeight: '600',
  },
});
