import { useTheme } from 'expo-router/react-navigation';
import * as Crypto from 'expo-crypto';
import { useRouter } from 'expo-router';
import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, TouchableOpacity, useWindowDimensions, View } from 'react-native';

import { useStorage } from '@/src/context/StorageContext';
import AIInfoPopup from '@/components/AllInfoPopup';
import { Collapsible } from '@/components/Collapsible';
import { LevelUpGoldLine } from '@/components/LevelUpGoldLine';
import ShowAllButton from '@/components/ShowAllButton';
import { ThemedText } from '@/components/ThemedText';
import AppButton from '@/components/ui/AppButton';
import { Card } from '@/components/ui/Card';
import Container from '@/components/ui/Container';
import { GoldenGlowButton } from '@/components/ui/GoldenGlowButton';
import { IconSymbol } from '@/components/ui/IconSymbol';
import { Checkbox } from '@/components/ui/inputs/Checkbox';
import TextInput from '@/components/ui/inputs/TextInput';
import Notice from '@/components/ui/Notice';
import TipDetailsBottomSheet from '@/components/ui/TipDetailsBottomSheet';
import { ONBOARDING_FINISH_STEPS } from '@/constants/onboarding';
import { tips } from '@/locales/tips';
import { createPlan } from '@/services/gptServices';
import { getPlanProfile } from '@/utils/planProfile';
import { resolvePlanTip } from '@/utils/resolvePlanTip';

const goalTiles = [
  { icon: 'moon', color: 'violet' },
  { icon: 'mitochondrialHealth', color: 'gold' },
  { icon: 'lotus', color: 'indigo' },
  { icon: 'weight', color: 'teal' },
  { icon: 'trainingRunning', color: 'indigo' },
  { icon: 'heart', color: 'violet' },
  { icon: 'trainingGym', color: 'teal' },
  { icon: 'meal', color: 'gold' },
] as const;

type PlanGenerationError = 'createPlan.goals.required' | 'onboarding.aiPlanError';

export default function CreatePlanScreen({ onboarding = false }: { onboarding?: boolean } = {}) {
  const router = useRouter();
  const { colors } = useTheme();
  const { width, fontScale } = useWindowDimensions();
  const { t, i18n } = useTranslation(['common', 'plan']);
  const goalSuggestions = t('common:createPlan.goals.suggestions', { returnObjects: true }) as string[];
  const singleColumn = width < 350 || fontScale >= 1.35;
  const heroTitleStyle = [styles.heroTitle, width < 400 && styles.compactHeroTitle];
  const { goalSurface, goalBorder, goalIcons, selectedBadge } = colors.aiPlan;
  const {
    plans,
    tempPlans,
    setTempPlans,
    setPlans,
    addPlanTip,
    myAreas,
    myLevel,
    shareHealthPlan,
    shareInterests,
    shareArchivedPlans,
    archivedPlans,
    profileSharing,
    userProfile,
    setHasCompletedOnboarding,
    setOnboardingStep,
  } = useStorage();

  const [selectedTipId, setSelectedTipId] = React.useState<string | null>(null);
  const [selectedGoals, setSelectedGoals] = React.useState<string[]>([]);
  const [customGoal, setCustomGoal] = React.useState('');
  const [goalsOpen, setGoalsOpen] = React.useState(!tempPlans);
  const [showAIPopup, setShowAIPopup] = React.useState(false);
  const [AIPopUpOpened, setAIPopUpOpened] = React.useState(false);

  const generationInFlight = React.useRef(false);
  const [loading, setLoading] = React.useState(false);
  const [generationError, setGenerationError] = React.useState<PlanGenerationError>();
  const [selectionAttempted, setSelectionAttempted] = React.useState(false);
  React.useEffect(() => setSelectionAttempted(false), [tempPlans]);
  const completeOnboarding = (acceptedAIPlan: boolean) => {
    setOnboardingStep(acceptedAIPlan ? ONBOARDING_FINISH_STEPS.withAI : ONBOARDING_FINISH_STEPS.withoutAI);
    setHasCompletedOnboarding(true);
    router.replace('/dashboard');
  };
  type ApprovalsState = {
    supplements: Record<string, boolean>;
    training: Record<string, boolean>;
    nutrition: Record<string, boolean>;
    other: Record<string, boolean>;
  };

  const buildSupplementKey = (planName: string, preferredTime: string, supName: string) => `supp:${planName}:${preferredTime}:${supName}`;

  const [approvals, setApprovals] = React.useState<ApprovalsState>({
    supplements: {},
    training: {},
    nutrition: {},
    other: {},
  });

  const tipTitleById = React.useCallback(
    (id?: string) => {
      if (!id) return t('createPlan.untitled');
      const tip = resolvePlanTip(String(id), tips, candidate => t(`tips:${candidate.title}`));
      return tip ? t(`tips:${tip.title}`) : t('createPlan.untitled');
    },
    [t]
  );

  const newSupplementItems = useMemo(
    () =>
      tempPlans
        ? (tempPlans.supplements ?? []).flatMap(plan =>
            (plan.supplements ?? []).map(sup => ({
              key: buildSupplementKey(plan.name, plan.prefferedTime, sup.supplement.name),
              label: `${sup.supplement.name} • ${plan.prefferedTime}`,
            }))
          )
        : [],
    [tempPlans]
  );

  const newTrainingItems = useMemo(
    () =>
      tempPlans
        ? (tempPlans.training ?? []).map(tip => ({
            key: `training:${tip.tipId}`,
            label: tipTitleById(tip.tipId),
            tipId: tip.tipId,
          }))
        : [],
    [tempPlans, tipTitleById]
  );

  const newNutritionItems = useMemo(
    () =>
      tempPlans
        ? (tempPlans.nutrition ?? []).map(tip => ({
            key: `nutrition:${tip.tipId}`,
            label: tipTitleById(tip.tipId),
            tipId: tip.tipId,
          }))
        : [],
    [tempPlans, tipTitleById]
  );

  const newOtherItems = useMemo(
    () =>
      tempPlans
        ? (tempPlans.other ?? []).map(tip => ({
            key: `other:${tip.tipId}`,
            label: tipTitleById(tip.tipId),
            tipId: tip.tipId,
          }))
        : [],
    [tempPlans, tipTitleById]
  );

  const duplicateSummary = useMemo(() => {
    if (!tempPlans) return null;

    const existingSupplementKeys = new Set(
      (plans.supplements ?? []).flatMap(plan => (plan.supplements ?? []).map(sup => buildSupplementKey(plan.name, plan.prefferedTime, sup.supplement.name)))
    );
    const duplicateSupplements = (tempPlans.supplements ?? []).reduce((acc, plan) => {
      const count = (plan.supplements ?? []).reduce((innerAcc, sup) => {
        const key = buildSupplementKey(plan.name, plan.prefferedTime, sup.supplement.name);
        return innerAcc + (existingSupplementKeys.has(key) ? 1 : 0);
      }, 0);
      return acc + count;
    }, 0);

    const existingTraining = new Set((plans.training ?? []).map(tip => tip.tipId));
    const existingNutrition = new Set((plans.nutrition ?? []).map(tip => tip.tipId));
    const existingOther = new Set((plans.other ?? []).map(tip => tip.tipId));

    const duplicateTraining = (tempPlans.training ?? []).filter(tip => existingTraining.has(tip.tipId)).length;
    const duplicateNutrition = (tempPlans.nutrition ?? []).filter(tip => existingNutrition.has(tip.tipId)).length;
    const duplicateOther = (tempPlans.other ?? []).filter(tip => existingOther.has(tip.tipId)).length;

    const total = duplicateSupplements + duplicateTraining + duplicateNutrition + duplicateOther;
    return total > 0 ? { total, duplicateSupplements, duplicateTraining, duplicateNutrition, duplicateOther } : null;
  }, [tempPlans, plans]);

  const existingSupplementItems = useMemo(
    () =>
      (plans?.supplements ?? []).flatMap(plan =>
        (plan.supplements ?? []).map(sup => ({
          key: JSON.stringify([plan.name, plan.prefferedTime, sup.supplement.name, sup.startedAt]),
          label: `${sup.supplement.name} • ${plan.prefferedTime})`,
        }))
      ),
    [plans]
  );

  const existingTrainingItems = useMemo(
    () =>
      (plans?.training ?? []).map(tip => ({
        key: tip.id,
        label: tipTitleById(tip.tipId),
        tipId: tip.tipId,
      })),
    [plans, tipTitleById]
  );

  const existingNutritionItems = useMemo(
    () =>
      (plans?.nutrition ?? []).map(tip => ({
        key: tip.id,
        label: tipTitleById(tip.tipId),
        tipId: tip.tipId,
      })),
    [plans, tipTitleById]
  );

  const existingOtherItems = useMemo(
    () =>
      (plans?.other ?? []).map(tip => ({
        key: tip.id,
        label: tipTitleById(tip.tipId),
        tipId: tip.tipId,
      })),
    [plans, tipTitleById]
  );

  const newSupplementCount = newSupplementItems.length;
  const newTrainingCount = newTrainingItems.length;
  const newNutritionCount = newNutritionItems.length;
  const newOtherCount = newOtherItems.length;

  React.useEffect(() => {
    if (!tempPlans) {
      setApprovals({
        supplements: {},
        training: {},
        nutrition: {},
        other: {},
      });
      return;
    }

    const toMap = (items: { key: string }[]) =>
      items.reduce<Record<string, boolean>>((acc, item) => {
        acc[item.key] = true;
        return acc;
      }, {});

    setApprovals({
      supplements: toMap(newSupplementItems),
      training: toMap(newTrainingItems),
      nutrition: toMap(newNutritionItems),
      other: toMap(newOtherItems),
    });
  }, [tempPlans, newSupplementItems, newTrainingItems, newNutritionItems, newOtherItems]);

  const toggleApproval = (category: keyof ApprovalsState, key: string) => {
    setApprovals(prev => ({
      ...prev,
      [category]: {
        ...prev[category],
        [key]: !prev[category][key],
      },
    }));
  };

  const renderTipLink = (label: string, tipId?: string) => {
    const tip = tipId ? resolvePlanTip(tipId, tips, candidate => t(`tips:${candidate.title}`)) : undefined;
    if (!tip) return <ThemedText style={styles.tipLabel}>{label}</ThemedText>;
    return (
      <TouchableOpacity
        style={styles.tipLink}
        onPress={() => setSelectedTipId(tip.id)}
        accessibilityRole="button"
        accessibilityLabel={t('createPlan.tipDetails', { title: label })}
      >
        <ThemedText style={styles.tipLabel}>{label}</ThemedText>
        <IconSymbol name="chevron.right" size={32} color={colors.primary} />
      </TouchableOpacity>
    );
  };

  const renderNewList = (items: { key: string; label: string; tipId?: string }[], category: keyof ApprovalsState) =>
    items.length ? (
      items.map((item, idx) => {
        const checked = approvals[category]?.[item.key] ?? true;
        return (
          <View key={`${item.key}-${idx}`} style={styles.tipRow}>
            <Checkbox
              checked={checked}
              onPress={() => toggleApproval(category, item.key)}
              accessibilityLabel={t('createPlan.selectTip', { title: item.label })}
            />
            {renderTipLink(item.label, item.tipId)}
          </View>
        );
      })
    ) : (
      <ThemedText type="default" style={styles.listItem}>
        {t('createPlan.none')}
      </ThemedText>
    );

  const renderExistingList = (items: { key: string; label: string; tipId?: string }[]) =>
    items.length ? (
      items.map(item => (
        <View key={item.key} style={styles.tipRow}>
          {item.tipId === undefined ? (
            <ThemedText type="explainer" style={styles.listItem}>
              •{item.label}
            </ThemedText>
          ) : (
            renderTipLink(item.label, item.tipId)
          )}
        </View>
      ))
    ) : (
      <ThemedText type="explainer" style={styles.listItem}>
        {t('createPlan.none')}
      </ThemedText>
    );

  const countSelected = React.useCallback(
    (items: { key: string }[], category: keyof ApprovalsState) =>
      items.reduce((acc, item) => {
        const isChecked = approvals[category]?.[item.key] ?? true;
        return acc + (isChecked ? 1 : 0);
      }, 0),
    [approvals]
  );

  const newSupplementSelectedCount = countSelected(newSupplementItems, 'supplements');
  const newTrainingSelectedCount = countSelected(newTrainingItems, 'training');
  const newNutritionSelectedCount = countSelected(newNutritionItems, 'nutrition');
  const newOtherSelectedCount = countSelected(newOtherItems, 'other');

  const hasSelectedTips = newSupplementSelectedCount + newTrainingSelectedCount + newNutritionSelectedCount + newOtherSelectedCount > 0;
  const selectionError = selectionAttempted && !hasSelectedTips;
  const tipCardStyle = (count: number) => (selectionError && count > 0 ? { borderColor: colors.error, borderWidth: 1 } : undefined);
  const handleAccept = () => {
    if (!tempPlans || loading) return;
    if (!hasSelectedTips) {
      setSelectionAttempted(true);
      return;
    }
    let acceptedAIPlan = false;
    if (tempPlans) {
      const now = new Date().toISOString();
      const filteredPlans = {
        ...tempPlans,
        supplements: (tempPlans.supplements ?? []).map(plan => ({
          ...plan,
          supplements: (plan.supplements ?? [])
            .filter(sup => {
              const key = buildSupplementKey(plan.name, plan.prefferedTime, sup.supplement.name);
              const approved = approvals.supplements[key];
              return approved !== false;
            })
            .map(sup => ({
              ...sup,
              startedAt: sup.startedAt ?? now,
            })),
        })),
        training: (tempPlans.training ?? [])
          .filter(tip => {
            const key = `training:${tip.tipId}`;
            const approved = approvals.training[key];
            return approved !== false;
          })
          .map(tip => ({
            ...tip,
            startedAt: tip.startedAt ?? now,
          })),
        nutrition: (tempPlans.nutrition ?? [])
          .filter(tip => {
            const key = `nutrition:${tip.tipId}`;
            const approved = approvals.nutrition[key];
            return approved !== false;
          })
          .map(tip => ({
            ...tip,
            startedAt: tip.startedAt ?? now,
          })),
        other: (tempPlans.other ?? [])
          .filter(tip => {
            const key = `other:${tip.tipId}`;
            const approved = approvals.other[key];
            return approved !== false;
          })
          .map(tip => ({
            ...tip,
            startedAt: tip.startedAt ?? now,
          })),
      };

      acceptedAIPlan =
        filteredPlans.training.length +
          filteredPlans.nutrition.length +
          filteredPlans.other.length +
          filteredPlans.supplements.reduce((count, plan) => count + plan.supplements.length, 0) >
        0;

      const mergeSupplementPlans = (existing: typeof filteredPlans.supplements, incoming: typeof filteredPlans.supplements) => {
        const planMap = new Map<string, (typeof filteredPlans.supplements)[number]>();

        existing.forEach(plan => {
          const key = `${plan.name}:${plan.prefferedTime}`;
          planMap.set(key, { ...plan, supplements: [...(plan.supplements ?? [])] });
        });

        const seenSupplementIds = new Set(existing.flatMap(plan => (plan.supplements ?? []).map(entry => entry.supplement.id)));

        incoming.forEach(plan => {
          const supplements = plan.supplements.filter(entry => {
            const id = entry.supplement.id;
            if (seenSupplementIds.has(id)) return false;
            seenSupplementIds.add(id);
            return true;
          });
          if (supplements.length === 0) return;

          const key = `${plan.name}:${plan.prefferedTime}`;
          const current = planMap.get(key);
          planMap.set(key, {
            ...current,
            ...plan,
            id: current?.id ?? Crypto.randomUUID(),
            notify: current?.notify ?? plan.notify,
            supplements: [...(current?.supplements ?? []), ...supplements],
          });
        });

        return Array.from(planMap.values());
      };

      setPlans(prev => ({
        ...prev,
        reasonSummary: filteredPlans.reasonSummary?.text ? filteredPlans.reasonSummary : prev.reasonSummary,
        supplements: mergeSupplementPlans(prev.supplements ?? [], filteredPlans.supplements ?? []),
      }));
      for (const category of ['training', 'nutrition', 'other'] as const) {
        filteredPlans[category].forEach(tip => addPlanTip({ ...tip, planCategory: category }));
      }
    }
    setTempPlans(null);
    if (onboarding) completeOnboarding(acceptedAIPlan);
    else router.push('/(tabs)/plan');
  };

  const handleCancel = () => {
    setTempPlans(null);
    if (onboarding) completeOnboarding(false);
    else router.push('/(tabs)/plan');
  };

  const profileMissingAge = getPlanProfile(userProfile).age === undefined;
  const hasTempPlans = Boolean(tempPlans);
  React.useEffect(() => setGoalsOpen(!hasTempPlans), [hasTempPlans]);
  const inputsDisabled = hasTempPlans || loading || profileMissingAge;
  const canSharePlanData = shareHealthPlan && shareInterests && Boolean(profileSharing?.age);
  const customGoalText = customGoal.trim();
  const goals = customGoalText && !selectedGoals.includes(customGoalText) ? [...selectedGoals, customGoalText] : selectedGoals;
  const hasGoals = goals.length > 0;
  const requestedGoals = tempPlans?.requestedGoals;
  const goalSummary = (requestedGoals ?? goals).join(', ');
  const visibleGenerationError = hasGoals && generationError === 'createPlan.goals.required' ? undefined : generationError;
  const handleCreatePlan = () => {
    if (profileMissingAge) return;
    if (generationInFlight.current || tempPlans) return;
    if (!hasGoals) {
      setGenerationError('createPlan.goals.required');
      return;
    }
    setGenerationError(undefined);
    if (canSharePlanData) {
      generationInFlight.current = true;
      setLoading(true);
      const activeLanguage = (i18n.resolvedLanguage ?? i18n.language ?? 'en').toLowerCase();
      const locale: 'sv' | 'en' = activeLanguage.startsWith('sv') ? 'sv' : 'en';
      console.log('[createPlan] goals:', goals);
      // Skicka både goals och myAreas till backend
      createPlan(plans, goals, myLevel, locale, myAreas, {
        userProfile,
        profileSharing,
        archivedPlans: shareArchivedPlans ? archivedPlans : undefined,
      })
        .then(res => setTempPlans({ ...res.plans, requestedGoals: goals }))
        .catch(() => setGenerationError('onboarding.aiPlanError'))
        .finally(() => {
          generationInFlight.current = false;
          setLoading(false);
        });
    } else {
      setShowAIPopup(true);
      setAIPopUpOpened(true);
    }
  };

  const buildSectionTitle = React.useCallback(
    (selected: number, total: number, selectedKey: string, defaultKey: string) =>
      selected < total ? t(selectedKey, { selected, total }) : t(defaultKey, { count: total }),
    [t]
  );

  const supplementsTitle = buildSectionTitle(newSupplementSelectedCount, newSupplementCount, 'createPlan.aiSupplementsSelected', 'createPlan.aiSupplements');
  const trainingTitle = buildSectionTitle(newTrainingSelectedCount, newTrainingCount, 'createPlan.aiTrainingSelected', 'createPlan.aiTraining');
  const nutritionTitle = buildSectionTitle(newNutritionSelectedCount, newNutritionCount, 'createPlan.aiNutritionSelected', 'createPlan.aiNutrition');
  const otherTitle = buildSectionTitle(newOtherSelectedCount, newOtherCount, 'createPlan.aiOtherSelected', 'createPlan.aiOther');

  const supplementsSummary = t('createPlan.aiSupplementsSelected', {
    selected: newSupplementSelectedCount,
    total: newSupplementCount,
  });
  const trainingSummary = t('createPlan.aiTrainingSelected', {
    selected: newTrainingSelectedCount,
    total: newTrainingCount,
  });
  const nutritionSummary = t('createPlan.aiNutritionSelected', {
    selected: newNutritionSelectedCount,
    total: newNutritionCount,
  });
  const otherSummary = t('createPlan.aiOtherSelected', {
    selected: newOtherSelectedCount,
    total: newOtherCount,
  });

  return (
    <Container
      background="gradient"
      showBackButton
      {...getPlanContainerProps({
        onboarding,
        trackMacros: userProfile.trackMacros,
        hasTempPlans,
        loading,
        goBack: route => router.replace(route),
        skipPlan: () => completeOnboarding(false),
        skipLabel: t('onboarding.skipAIPlan'),
      })}
    >
      <View style={styles.hero}>
        <View
          style={styles.heroHeading}
          accessible
          accessibilityRole="header"
          accessibilityLabel={`${t('createPlan.heroTitle')} ${t('createPlan.heroTitleSuffix')} AI`}
        >
          <View style={styles.heroTitleRow}>
            <IconSymbol name="sparkles" size={30} color={colors.goldText} />
            <ThemedText type="title2" selectable={false} style={heroTitleStyle}>
              {t('createPlan.heroTitle')}
            </ThemedText>
          </View>
          <View style={styles.heroTitleRow}>
            <ThemedText type="title2" selectable={false} numberOfLines={1} style={heroTitleStyle}>
              {t('createPlan.heroTitleSuffix')}
            </ThemedText>
            <ThemedText type="title2" selectable={false} numberOfLines={1} style={[heroTitleStyle, styles.heroAccent, { color: colors.goldText }]}>
              AI
            </ThemedText>
          </View>
          <LevelUpGoldLine />
        </View>
        <ThemedText style={[styles.heroSubtitle, { color: colors.textLight }]}>{t('createPlan.heroDescription')}</ThemedText>
      </View>
      <Card style={[styles.card, { backgroundColor: colors.cardBackground, borderColor: goalBorder }]}>
        <Collapsible
          title={t('createPlan.goals.title')}
          titleType="title3"
          subtitle={hasTempPlans ? goalSummary : t('createPlan.goals.description')}
          subtitleStyle={{ color: hasTempPlans ? colors.textMuted : colors.textLight }}
          leftContent={<IconSymbol name="target" size={27} color={colors.goldText} />}
          chevronPosition="right"
          headingStyle={styles.goalHeading}
          contentStyle={styles.goalContent}
          isOpen={goalsOpen}
          onOpenChange={setGoalsOpen}
        >
          <View style={styles.goalGrid}>
            {goalTiles.map(({ icon, color }, index) => {
              const goal = goalSuggestions[index];
              if (!goal) return null;
              const selected = (requestedGoals ?? selectedGoals).includes(goal);
              return (
                <Pressable
                  key={goal}
                  accessibilityRole="checkbox"
                  accessibilityLabel={goal}
                  accessibilityState={{ checked: selected, disabled: inputsDisabled }}
                  disabled={inputsDisabled}
                  onPress={() => setSelectedGoals(prev => (prev.includes(goal) ? prev.filter(item => item !== goal) : [...prev, goal]))}
                  style={({ pressed }) => [
                    styles.goalTile,
                    singleColumn && styles.goalTileFull,
                    {
                      backgroundColor: selected ? colors.surfaceWarning : goalSurface,
                      borderColor: selected ? colors.aiPlan.selectedGoalBorder : goalBorder,
                    },
                    (inputsDisabled || pressed) && styles.dimmedGoal,
                  ]}
                >
                  <IconSymbol name={icon} size={23} color={selected ? colors.goldText : goalIcons[color]} />
                  <ThemedText type="defaultSemiBold" selectable={false} style={styles.goalLabel}>
                    {goal}
                  </ThemedText>
                  {selected && (
                    <View style={[styles.selectedBadge, { backgroundColor: selectedBadge.background }]}>
                      <IconSymbol name="check" size={12} color={selectedBadge.text} />
                    </View>
                  )}
                </Pressable>
              );
            })}
          </View>
          <TextInput
            containerStyle={styles.customGoal}
            inputContainerStyle={{ borderColor: goalBorder, borderWidth: styles.goalTile.borderWidth, backgroundColor: goalSurface }}
            leadingIcon={<IconSymbol name="pencil" size={19} color={colors.textMuted} />}
            placeholder={t('common:createPlan.goals.customPlaceholder')}
            accessibilityLabel={t('common:createPlan.goals.customPlaceholder')}
            value={customGoal}
            onChangeText={setCustomGoal}
            onSubmitEditing={() => {
              if (customGoal.trim().length > 0 && !selectedGoals.includes(customGoal.trim())) {
                setSelectedGoals(prev => [...prev, customGoal.trim()]);
                setCustomGoal('');
              }
            }}
            label=""
            returnKeyType="done"
            disabled={inputsDisabled}
          />

          {profileMissingAge && (
            <View style={styles.sectionSpacer}>
              <ThemedText>{t('onboarding.ageRequiredForAI')}</ThemedText>
              <AppButton title={t('onboarding.completeProfile')} variant="secondary" onPress={() => router.push('/settings/person')} />
            </View>
          )}
          <GoldenGlowButton
            filled
            style={styles.createButton}
            title={t(loading ? 'createPlan.creatingAIPlan' : 'createPlan.createAIPlan').replace(/^✨\s*/u, '')}
            loading={loading}
            onPress={handleCreatePlan}
            accessibilityLabel={t('createPlan.createAIPlanLabel')}
            accessibilityRole="button"
            accessibilityHint={tempPlans ? t('createPlan.createAIPlanHint') : undefined}
            disabled={inputsDisabled}
          />
          {!canSharePlanData && AIPopUpOpened && <Notice variant="errorOnWarm" message={t('aiSharing.requiredForPlan')} />}
          {visibleGenerationError && <Notice variant="errorOnWarm" message={t(visibleGenerationError)} />}
          {hasTempPlans && <ThemedText type="caption" style={styles.captionInfo}>{t('createPlan.createAIPlanHint')}</ThemedText>}
        </Collapsible>
      </Card>
      {tempPlans && (
        <Card style={[styles.card, styles.resultCard, { borderColor: goalBorder }]}>
          <ThemedText type="title2" accessibilityRole="header" style={styles.resultTitle}>{t('createPlan.resultTitle')}</ThemedText>
          <GeneratedPlanSummary reasonSummary={tempPlans.reasonSummary?.text ?? ''} duplicateCount={duplicateSummary?.total ?? 0} />
          <Card style={tipCardStyle(newSupplementItems.length)}>
            <Collapsible
              title={supplementsTitle}
              contentStyle={styles.collapsibleContent}
              accessibilityLabel={t('createPlan.aiSupplementsLabel')}
              initialCollapsed={newSupplementItems.length === 0}
            >
              <SectionHeader variant="primary">{t('createPlan.new')}</SectionHeader>
              {renderNewList(newSupplementItems, 'supplements')}
              <SectionHeader variant="dimmed">{t('createPlan.existing')}</SectionHeader>
              {renderExistingList(existingSupplementItems)}
              <ThemedText type="caption" style={[styles.selectionSummary, styles.srOnly]} accessibilityLiveRegion="polite">
                {supplementsSummary}
              </ThemedText>
            </Collapsible>
          </Card>
          <Card style={tipCardStyle(newTrainingItems.length)}>
            <Collapsible
              title={trainingTitle}
              contentStyle={styles.collapsibleContent}
              accessibilityLabel={t('createPlan.aiTrainingLabel')}
              initialCollapsed={newTrainingItems.length === 0}
            >
              <SectionHeader variant="primary">{t('createPlan.new')}</SectionHeader>
              {renderNewList(newTrainingItems, 'training')}
              <SectionHeader variant="dimmed">{t('createPlan.existing')}</SectionHeader>
              {renderExistingList(existingTrainingItems)}
              <ThemedText type="caption" style={[styles.selectionSummary, styles.srOnly]} accessibilityLiveRegion="polite">
                {trainingSummary}
              </ThemedText>
            </Collapsible>
          </Card>
          <Card style={tipCardStyle(newNutritionItems.length)}>
            <Collapsible
              title={nutritionTitle}
              contentStyle={styles.collapsibleContent}
              accessibilityLabel={t('createPlan.aiNutritionLabel')}
              initialCollapsed={newNutritionItems.length === 0}
            >
              <SectionHeader variant="primary">{t('createPlan.new')}</SectionHeader>
              {renderNewList(newNutritionItems, 'nutrition')}
              <SectionHeader variant="dimmed">{t('createPlan.existing')}</SectionHeader>
              {renderExistingList(existingNutritionItems)}
              <ThemedText type="caption" style={[styles.selectionSummary, styles.srOnly]} accessibilityLiveRegion="polite">
                {nutritionSummary}
              </ThemedText>
            </Collapsible>
          </Card>
          <Card style={tipCardStyle(newOtherItems.length)}>
            <Collapsible
              title={otherTitle}
              contentStyle={styles.collapsibleContent}
              accessibilityLabel={t('createPlan.aiOtherLabel')}
              initialCollapsed={newOtherItems.length === 0}
            >
              <SectionHeader variant="primary">{t('createPlan.new')}</SectionHeader>
              {renderNewList(newOtherItems, 'other')}
              <SectionHeader variant="dimmed">{t('createPlan.existing')}</SectionHeader>
              {renderExistingList(existingOtherItems)}
              <ThemedText type="caption" style={[styles.selectionSummary, styles.srOnly]} accessibilityLiveRegion="polite">
                {otherSummary}
              </ThemedText>
            </Collapsible>
          </Card>
          {selectionError && <Notice variant="error" iconName="error" message={t('createPlan.selectAtLeastOne')} style={styles.selectionError} />}
          <View style={styles.buttonRow}>
            <AppButton title={t('createPlan.acceptAIPlan')} onPress={handleAccept} disabled={loading} glow />
            <AppButton title={t(onboarding ? 'onboarding.skipAIPlan' : 'general.cancel')} onPress={handleCancel} disabled={loading} variant="secondary" />
          </View>
        </Card>
      )}
      <TipDetailsBottomSheet tipId={selectedTipId} onDismiss={() => setSelectedTipId(null)} />
      <AIInfoPopup autoOpen={false} requirePersonalDetails busy={loading} visible={showAIPopup} setVisible={setShowAIPopup} onConfirm={handleCreatePlan} />
    </Container>
  );
}

function getPlanContainerProps({
  onboarding,
  trackMacros,
  hasTempPlans,
  loading,
  goBack,
  skipPlan,
  skipLabel,
}: {
  onboarding: boolean;
  trackMacros?: boolean;
  hasTempPlans: boolean;
  loading: boolean;
  goBack: (route: '/(onboarding)/onboardingsupplements' | '/(tabs)/plan') => void;
  skipPlan: () => void;
  skipLabel: string;
}) {
  if (!onboarding) {
    return { onBackPress: () => goBack('/(tabs)/plan') };
  }

  const steps = trackMacros ? 9 : 7;
  return {
    contentContainerStyle: styles.onboardingContent,
    currentStep: steps,
    totalSteps: steps,
    onBackPress: () => goBack('/(onboarding)/onboardingsupplements'),
    footer: hasTempPlans ? undefined : <AppButton title={skipLabel} variant="secondary" disabled={loading} onPress={skipPlan} />,
  };
}

function GeneratedPlanSummary({
  reasonSummary,
  duplicateCount,
}: Readonly<{
  reasonSummary: string;
  duplicateCount: number;
}>) {
  const { colors } = useTheme();
  const { t } = useTranslation(['common', 'plan']);
  const [showAllReason, setShowAllReason] = React.useState(false);
  const reasonTooLong = reasonSummary.length > 300;

  return (
    <>
      {reasonSummary.length > 0 && (
        <>
          <ThemedText type="label">{t('createPlan.aiCommentTitle')}</ThemedText>
          <ThemedText type="default" style={styles.reasonText} numberOfLines={showAllReason ? undefined : 5}>
            {reasonSummary}
          </ThemedText>
          {reasonTooLong && (
            <ShowAllButton
              showAll={showAllReason}
              onPress={() => setShowAllReason(v => !v)}
              accentColor={colors.showAllAccent}
              style={styles.showAllButton}
              showAllText={t('createPlan.showAll')}
            />
          )}
        </>
      )}
      {duplicateCount > 0 && (
        <ThemedText type="caption" style={styles.duplicateWarning}>
          {t('createPlan.duplicateWarning', { count: duplicateCount })}
        </ThemedText>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  selectionError: { marginTop: 12, marginBottom: 8 },
  tipRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginVertical: 6 },
  tipLink: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8 },
  tipLabel: { flex: 1 },
  onboardingContent: { paddingTop: 130, paddingBottom: 180 },
  hero: { alignItems: 'center', gap: 10, marginTop: 4, marginBottom: 22, paddingHorizontal: 4 },
  heroHeading: { width: '100%', alignItems: 'center' },
  heroTitleRow: { width: '100%', flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 9 },
  heroTitle: { maxWidth: '100%', flexShrink: 1, minWidth: 0, textAlign: 'center', fontSize: 27, lineHeight: 34, marginBottom: 0 },
  compactHeroTitle: { fontSize: 24, lineHeight: 31 },
  heroAccent: { fontStyle: 'italic', fontWeight: '800' },
  heroSubtitle: { textAlign: 'center', fontSize: 15, lineHeight: 22, maxWidth: 360 },
  card: {
    borderWidth: 1,
    borderRadius: 22,
    padding: 14,
  },
  goalHeading: { gap: 10 },
  goalContent: { marginLeft: 0, marginTop: 14 },
  resultCard: { marginTop: 12 },
  resultTitle: { marginBottom: 12 },
  goalGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 8 },
  goalTile: {
    flexBasis: '48.75%',
    minHeight: 60,
    borderWidth: 1,
    borderRadius: 13,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 10,
    paddingLeft: 10,
    paddingRight: 13,
  },
  goalTileFull: { flexBasis: '100%' },
  goalLabel: { flex: 1, lineHeight: 19 },
  dimmedGoal: { opacity: 0.55 },
  selectedBadge: {
    position: 'absolute',
    top: 3,
    right: 3,
    width: 16,
    height: 16,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  customGoal: { marginTop: 4 },
  createButton: { marginTop: 20, marginBottom: 0 },
  collapsibleContent: {
    marginLeft: 0,
  },
  listItem: {
    marginTop: 4,
  },
  muted: {
    opacity: 0.7,
    marginTop: 4,
  },
  sectionSpacer: {
    marginTop: 12,
  },
  buttonRow: {
    marginTop: 16,
    gap: 10,
  },
  reasonText: {
    opacity: 0.95,
  },
  captionInfo: {
    marginTop: 12,
    textAlign: 'center',
    opacity: 0.7,
    marginBottom: 12,
  },
  duplicateWarning: {
    textAlign: 'center',
    opacity: 0.75,
    marginBottom: 12,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 12,
  },
  sectionHeaderLine: {
    flex: 1,
    height: 1,
    marginHorizontal: 8,
  },
  sectionHeaderText: {
    fontWeight: 'bold',
    letterSpacing: 1,
  },
  showAllButton: {
    alignSelf: 'flex-end',
    marginBottom: 8,
  },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
    gap: 8,
  },
  selectionSummary: {
    marginTop: 4,
    marginBottom: 6,
    opacity: 0.7,
  },
  srOnly: {
    position: 'absolute',
    width: 1,
    height: 1,
    margin: -1,
    padding: 0,
    overflow: 'hidden',
    opacity: 0,
  },
});

// Funktion för rubrik:
const SectionHeader = ({
  children,
  variant = 'default', // 'default' | 'primary' | 'dimmed'
}: {
  children: React.ReactNode;
  variant?: 'default' | 'primary' | 'dimmed';
}) => {
  const { colors } = useTheme();
  const isPrimary = variant === 'primary';
  const isDimmed = variant === 'dimmed';
  return (
    <View style={styles.sectionHeaderRow}>
      <View style={[styles.sectionHeaderLine, { backgroundColor: isDimmed ? colors.borderLight : colors.primary }]} />
      <ThemedText type="defaultSemiBold" style={[styles.sectionHeaderText, isPrimary && { color: colors.primary }, isDimmed && { color: colors.textMuted }]}>
        {children}
      </ThemedText>
      <View style={[styles.sectionHeaderLine, { backgroundColor: colors.borderLight }]} />
    </View>
  );
};
