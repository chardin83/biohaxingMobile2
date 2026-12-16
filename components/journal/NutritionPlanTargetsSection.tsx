import { useRouter } from 'expo-router';
import { useTheme } from 'expo-router/react-navigation';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { Animated, StyleSheet, View } from 'react-native';

import TipTarget from '@/components/TipTarget';
import { IconSymbol } from '@/components/ui/IconSymbol';
import PremiumLink from '@/components/ui/PremiumLink';
import { type Tip, tips } from '@/locales/tips';
import { normalizeNutritionTargets } from '@/services/targetProgress/normalizeNutritionTargets';
import { TipProgressItem, TipTargetPeriod } from '@/src/context/storage/nutrition/nutritionTypes';
import type { UserProfile } from '@/src/context/storage/userProfile/userProfileTypes';
import { globalStyles } from '@/src/theme/globalStyles';
import { formatMonthDay, toDateKey } from '@/utils/dateUtils';
import { getTipProgressKey } from '@/utils/nutritionTipProgress';
import { getMissingNutritionSettings, getTipMacroGoals, getTipProteinGoal } from '@/utils/resolveNutritionTip';

import { ThemedText } from '../ThemedText';
import AppButton from '../ui/AppButton';
import { Card } from '../ui/Card';
import DiscreetButton from '../ui/DiscreetButton';
import JournalGoalAnchor from './JournalGoalAnchor';
import JournalTipCheck from './JournalTipCheck';
import MissedDayGoalInfo from './MissedDayGoalInfo';
import ProgressButton from './ProgressButton';
import TipTitleLink from './TipTitleLink';

// ── Types ──────────────────────────────────────────────────────────────────────

type CurrentRef<T> = { current: T };
type ThemeColors = ReturnType<typeof useTheme>['colors'];

// ── Props ──────────────────────────────────────────────────────────────────────

export type NutritionPlanTargetsSectionProps = {
  upcomingDailyGoals?: { id: string; tipId: string }[];
  onStartToday?: (ids: string[]) => void;
  untrackedTips?: Tip[];
  userProfile?: UserProfile;
  onDiscoverPremium?: () => void;
  fulfilledTipsSectionYRef: CurrentRef<number>;
  periodSectionYRef: CurrentRef<Record<TipTargetPeriod, number>>;
  nutritionPlanTipProgressByPeriod: {
    daily: TipProgressItem[];
    weekly: TipProgressItem[];
  };
  getCompletionAnimValue: (tipKey: string) => Animated.Value;
  tipRowLocalYByKeyRef: CurrentRef<Record<string, number>>;
  tipRowPeriodByKeyRef: CurrentRef<Record<string, TipTargetPeriod>>;
};

type TipProgressRowProps = {
  tip: TipProgressItem;
  getCompletionAnimValue: (tipKey: string) => Animated.Value;
  tipRowLocalYByKeyRef: CurrentRef<Record<string, number>>;
  tipRowPeriodByKeyRef: CurrentRef<Record<string, TipTargetPeriod>>;
  colors: ThemeColors;
  t: ReturnType<typeof useTranslation>['t'];
  language: string;
  router: ReturnType<typeof useRouter>;
};

const TipProgressRow: React.FC<TipProgressRowProps> = ({
  tip,
  getCompletionAnimValue,
  tipRowLocalYByKeyRef,
  tipRowPeriodByKeyRef,
  colors,
  t,
  language,
  router,
}) => {
  const definition = tips.find(item => item.id === tip.tipId);
  const goalLinks = definition?.goalLinks;
  const tipKey = getTipProgressKey(tip);
  const completionAnim = getCompletionAnimValue(tipKey);
  const dateKey = tip.dateKey ?? toDateKey(new Date());
  const startDateKey = tip.startedAt ? toDateKey(new Date(tip.startedAt)) : '';
  const isNotActiveYet = Boolean(startDateKey) && dateKey < startDateKey;
  const inactiveText = isNotActiveYet
    ? t('journal:progress.notActiveStarts', {
        date: formatMonthDay(new Date(tip.startedAt!), language),
      })
    : null;

  return (
    <JournalGoalAnchor
      tipId={tip.tipId}
      onLayout={event => {
        tipRowLocalYByKeyRef.current[tipKey] = event.nativeEvent.layout.y;
        tipRowPeriodByKeyRef.current[tipKey] = tip.period;
      }}
    >
      <Animated.View
        style={[
          {
            transform: [
              {
                scale: completionAnim.interpolate({
                  inputRange: [0, 0.4, 1],
                  outputRange: [1, 1.03, 1],
                }),
              },
            ],
          },
        ]}
      >
        <View
          style={[
            styles.planTipProgressRow,
            tip.isFulfilled && styles.planTipProgressRowFulfilled,
            tip.isFulfilled
              ? {
                  backgroundColor: colors.accentVeryWeak,
                  borderColor: colors.accentMedium,
                }
              : {
                  borderBottomColor: colors.textMuted,
                },
          ]}
        >
          <View style={styles.planTipProgressHeader}>
            <TipTitleLink tipId={tip.tipId} title={tip.title} style={styles.tipTitleButton} />
            {tip.isFulfilled && <JournalTipCheck size={34} circleColor={colors.xp} />}
          </View>

          <ThemedText type="caption" style={styles.planTipStatusText}>
            {t('journal:nutritionLogger.fulfilledTargetsCount', {
              met: tip.metCount,
              total: tip.totalCount,
            })}
          </ThemedText>

          <View
            style={[
              styles.progressTrack,
              tip.isFulfilled && styles.progressTrackFulfilled,
              {
                backgroundColor: tip.isFulfilled ? colors.accentWeak : colors.secondaryBackground,
              },
            ]}
          >
            <View
              style={[
                styles.progressFill,
                {
                  width: `${Math.round(tip.progress * 100)}%`,
                  backgroundColor: tip.isFulfilled ? colors.accentMedium : colors.icon,
                },
              ]}
            />
          </View>

          {isNotActiveYet ? (
            <ThemedText type="explainer" style={[styles.notActiveText, { color: colors.textMuted }]}>
              {inactiveText}
            </ThemedText>
          ) : (
            tip.targets.map(target => (
              <React.Fragment key={`${tip.tipId}-${target.tag}-${target.unit}-${target.period}`}>
                <TipTarget tip={tip} target={target} colors={colors} />
                <MissedDayGoalInfo
                  infoKey={definition?.trackingTargets?.find(item => item.trackingKey === target.tag)?.missedDayInfoKey}
                  fulfilled={target.isMet}
                  dateKey={dateKey}
                />
              </React.Fragment>
            ))
          )}
          {!isNotActiveYet &&
            goalLinks?.map(link => (
              <AppButton
                key={link.id}
                title={t(`tips:${link.titleKey}`)}
                icon={link.icon}
                rightIcon="chevron.right"
                onPress={() => router.push(link.href)}
                style={styles.appButtonGoalLink}
              />
            ))}
        </View>
      </Animated.View>
    </JournalGoalAnchor>
  );
};

// ── Component ──────────────────────────────────────────────────────────────────

const NutritionPlanTargetsSection: React.FC<NutritionPlanTargetsSectionProps> = ({
  upcomingDailyGoals = [],
  onStartToday,
  untrackedTips = [],
  userProfile,
  onDiscoverPremium,
  fulfilledTipsSectionYRef,
  periodSectionYRef,
  nutritionPlanTipProgressByPeriod,
  getCompletionAnimValue,
  tipRowLocalYByKeyRef,
  tipRowPeriodByKeyRef,
}) => {
  const { t, i18n } = useTranslation();
  const { colors } = useTheme();
  const router = useRouter();

  const multipleUpcoming = upcomingDailyGoals.length > 1;
  const untrackedIds = new Set(untrackedTips.map(tip => tip.id));
  const dailyTips = nutritionPlanTipProgressByPeriod.daily.filter(tip => !untrackedIds.has(tip.tipId));
  const weeklyTips = nutritionPlanTipProgressByPeriod.weekly.filter(tip => !untrackedIds.has(tip.tipId));
  const hasPremiumBlockedTips = untrackedTips.some(tip => {
    const missing = getMissingNutritionSettings(tip, userProfile?.weightKg, getTipProteinGoal(tip, userProfile));
    return !missing.weight && !missing.proteinGoal && tip.trackingTargets?.some(target => target.aiInstruction?.trim());
  });

  const renderTipProgressItems = (tipsForPeriod: TipProgressItem[]) =>
    tipsForPeriod.map(tip => {
      return (
        <TipProgressRow
          key={getTipProgressKey(tip)}
          tip={tip}
          getCompletionAnimValue={getCompletionAnimValue}
          tipRowLocalYByKeyRef={tipRowLocalYByKeyRef}
          tipRowPeriodByKeyRef={tipRowPeriodByKeyRef}
          colors={colors}
          t={t}
          language={i18n.language}
          router={router}
        />
      );
    });

  const renderTipProgressList = (tipsForPeriod: TipProgressItem[]) => {
    const fulfilledTips = tipsForPeriod.filter(tip => tip.isFulfilled);
    const inProgressTips = tipsForPeriod.filter(tip => !tip.isFulfilled);
    return (
      <>
        {renderTipProgressItems(fulfilledTips)}
        {renderTipProgressItems(inProgressTips)}
      </>
    );
  };

  return (
    <View
      onLayout={event => {
        fulfilledTipsSectionYRef.current = event.nativeEvent.layout.y;
      }}
    >
      <Card style={{ borderRadius: globalStyles.borders.borderRadius }}>
        {dailyTips.length === 0 && weeklyTips.length === 0 && untrackedTips.length === 0 && upcomingDailyGoals.length === 0 ? (
          <View style={styles.emptyTargetsContainer}>
            <ThemedText type="title3" style={styles.emptyTargetsHeading}>
              {t('journal:nutritionLogger.targetsTitle')}
            </ThemedText>
            <ThemedText type="caption" style={[styles.emptyTargetsText, { color: colors.textLight }]}>
              {t('journal:nutritionLogger.targetsEmptyDescription')}
            </ThemedText>
            <AppButton
              title={t('journal:nutritionLogger.addFirstTarget')}
              onPress={() => {
                router.push({
                  pathname: '/(tabs)/search',
                  params: {
                    targetPeriods: 'daily,weekly',
                    planCategories: 'nutrition',
                    goalIntro: 'nutrition',
                    inPlan: 'no',
                    filterRequestId: String(Date.now()),
                  },
                });
              }}
              glow
              style={styles.addFirstTargetButton}
            />
          </View>
        ) : (
          <>
            <View
              style={styles.periodSection}
              onLayout={event => {
                periodSectionYRef.current.daily = event.nativeEvent.layout.y;
              }}
            >
              <ThemedText type="title3" style={styles.periodSectionHeading}>
                {t('journal:nutritionLogger.periodDaily')}
              </ThemedText>
              {dailyTips.length > 0 ? (
                renderTipProgressList(dailyTips)
              ) : upcomingDailyGoals.length === 0 && (
                <ThemedText type="explainer" style={styles.noFulfilledTipsText}>
                  {t('journal:nutritionLogger.noPlanTipsWithTargets')}
                </ThemedText>
              )}
              {upcomingDailyGoals.length > 0 && (
                <View testID="upcoming-daily-goals" style={[styles.upcomingGoals, { borderColor: colors.textMuted }]}>
                  <View style={styles.upcomingHeader}>
                    <IconSymbol name="clock" size={15} color={colors.textMuted} />
                    <ThemedText type="caption" style={[styles.upcomingLabel, { color: colors.textMuted }]}>
                      {t('journal:nutritionLogger.startsTomorrow', { count: upcomingDailyGoals.length })}
                    </ThemedText>
                  </View>
                  {upcomingDailyGoals.map((goal, index) => {
                    const tip = tips.find(item => item.id === goal.tipId);
                    if (!tip) return null;
                    const targets = normalizeNutritionTargets(tip, userProfile?.weightKg, getTipProteinGoal(tip, userProfile), getTipMacroGoals(tip, userProfile));
                    return (
                      <View key={goal.id} style={[styles.upcomingGoal, index > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.textMuted }]}>
                        <View style={styles.planTipProgressHeader}>
                          <TipTitleLink tipId={goal.tipId} title={t(`tips:${goal.tipId}.title`)} style={styles.tipTitleButton} />
                          {multipleUpcoming && onStartToday && (
                            <DiscreetButton title={t('common:plan.startToday')} onPress={() => onStartToday([goal.id])} />
                          )}
                        </View>
                        {targets.map(target => {
                          const tag = target.tag ?? target.trackingKey;
                          return (
                            <TipTarget
                              key={tag}
                              amountOnly
                              tip={goal}
                              colors={colors}
                              target={{
                                tag,
                                unit: target.unit,
                                period: target.period,
                                amount: target.amount,
                                actual: 0,
                                isMet: false,
                                label: t(`journal:nutritionLogger.${target.labelGroup}.${target.labelKey ?? tag}`, { defaultValue: tag }),
                              }}
                            />
                          );
                        })}
                        {!targets.length && tip.targets?.summaryKey && <ThemedText type="explainer">{t(`tips:${tip.targets.summaryKey}`)}</ThemedText>}
                      </View>
                    );
                  })}
                  {onStartToday && (
                    <AppButton
                      title={multipleUpcoming ? t('journal:nutritionLogger.startAllToday') : t('common:plan.startToday')}
                      onPress={() => onStartToday(upcomingDailyGoals.map(goal => goal.id))}
                      style={styles.upcomingStartButton}
                    />
                  )}
                </View>
              )}
              <View style={styles.addTargetButton}>
                <DiscreetButton
                  onPress={() => {
                    router.push({
                      pathname: '/(tabs)/search',
                      params: {
                        targetPeriods: 'daily',
                        planCategories: 'nutrition',
                        goalIntro: 'nutrition',
                        inPlan: 'no',
                        filterRequestId: String(Date.now()),
                      },
                    });
                  }}
                  title={t('journal:nutritionLogger.addDailyTarget')}
                />
              </View>
            </View>
            <View
              style={styles.periodSection}
              onLayout={event => {
                periodSectionYRef.current.weekly = event.nativeEvent.layout.y;
              }}
            >
              <ThemedText type="title3" style={styles.periodSectionHeading}>
                {t('journal:nutritionLogger.periodWeekly')}
              </ThemedText>
              {weeklyTips.length > 0 ? (
                renderTipProgressList(weeklyTips)
              ) : (
                <ThemedText type="explainer" style={styles.noFulfilledTipsText}>
                  {t('journal:nutritionLogger.noPlanTipsWithTargets')}
                </ThemedText>
              )}
              <View style={styles.addTargetButton}>
                <DiscreetButton
                  onPress={() => {
                    router.push({
                      pathname: '/(tabs)/search',
                      params: {
                        targetPeriods: 'weekly',
                        planCategories: 'nutrition',
                        goalIntro: 'nutrition',
                        inPlan: 'no',
                        filterRequestId: String(Date.now()),
                      },
                    });
                  }}
                  title={t('journal:nutritionLogger.addWeeklyTarget')}
                />
              </View>
            </View>
            {untrackedTips.length > 0 && (
              <View style={[styles.untrackedSection, { borderTopColor: colors.borderLight }]}>
                <ThemedText type="title3">{t('journal:nutritionLogger.untrackedTargets', { count: untrackedTips.length })}</ThemedText>
                <View style={[styles.untrackedGroup, { borderColor: colors.warning }]}>
                  {untrackedTips.map((tip, index) => {
                    const missing = getMissingNutritionSettings(tip, userProfile?.weightKg, getTipProteinGoal(tip, userProfile));
                    const macrosDisabled = Boolean(tip.macroTargets?.length) && userProfile?.trackMacros === false;
                    const needsProfile = missing.weight || missing.proteinGoal;
                    const progress = [...nutritionPlanTipProgressByPeriod.daily, ...nutritionPlanTipProgressByPeriod.weekly].find(
                      item => item.tipId === tip.id
                    );
                    const targets = progress?.targets ?? [];
                    return (
                      <JournalGoalAnchor
                        key={tip.id}
                        tipId={tip.id}
                        style={[
                          styles.untrackedTip,
                          index < untrackedTips.length - 1 && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.textMuted },
                        ]}
                      >
                        <View style={styles.untrackedTipTitle}>
                          <TipTitleLink tipId={tip.id} title={t(`tips:${tip.title}`)} />
                          <IconSymbol name={needsProfile ? 'person' : 'crown'} size={20} color={needsProfile ? colors.primary : colors.premium} />
                        </View>
                        {!needsProfile && targets.map(target => <TipTarget key={target.tag} tip={progress!} target={target} colors={colors} />)}
                        {needsProfile && (
                          <View style={styles.profileLinks}>
                            {missing.weight && (
                              <View style={styles.profileRow}>
                                <ThemedText type="explainer" style={globalStyles.flex1}>
                                  {t('common:nutritionTargetSection.weightRequired')}
                                </ThemedText>
                                <DiscreetButton
                                  title={t('common:nutritionTargetSection.enterWeight')}
                                  onPress={() => router.push('/(stack)/settings/person')}
                                  icon="person"
                                  rightIcon="chevron.right"
                                  accessibilityRole="link"
                                />
                              </View>
                            )}
                            {macrosDisabled && (
                              <DiscreetButton
                                title={t('common:nutritionGoals.logger.track')}
                                onPress={() =>
                                  router.push({
                                    pathname: '/(tabs)/journal',
                                    params: { openTab: 'meal', focusTipId: 'macro-goals-settings', focusRequestId: String(Date.now()) },
                                  })
                                }
                                rightIcon="chevron.right"
                              />
                            )}
                            {missing.proteinGoal && !macrosDisabled && (
                              <View style={styles.profileRow}>
                                <ThemedText type="explainer" style={globalStyles.flex1}>
                                  {t(
                                    tip.requiresMacroSetup
                                      ? 'common:nutritionTargetSection.macroSetupRequired'
                                      : 'common:nutritionTargetSection.proteinGoalRequired'
                                  )}
                                </ThemedText>
                                <DiscreetButton
                                  title={t(
                                    tip.requiresMacroSetup ? 'common:nutritionTargetSection.setMacroGoals' : 'common:nutritionTargetSection.setProteinGoal'
                                  )}
                                  onPress={() => router.push('/settings/nutrition')}
                                  icon="person"
                                  rightIcon="chevron.right"
                                  accessibilityRole="link"
                                />
                              </View>
                            )}
                          </View>
                        )}
                      </JournalGoalAnchor>
                    );
                  })}
                  {hasPremiumBlockedTips && (
                    <View style={[styles.premiumRow, { borderTopColor: colors.borderLight }]}>
                      <ThemedText type="explainer" style={styles.premiumText}>
                        {t('journal:nutritionLogger.untrackedTargetsExplainer')}
                      </ThemedText>
                      {onDiscoverPremium && <PremiumLink onPress={onDiscoverPremium} />}
                    </View>
                  )}
                </View>
              </View>
            )}
            <ProgressButton href="/(stack)/journal/nutrition/progress" label={t('journal:nutritionLogger.seeProgress')} />
          </>
        )}
      </Card>
    </View>
  );
};

const styles = StyleSheet.create({
  untrackedGroup: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 12 },
  untrackedTip: { paddingVertical: 8 },
  profileLinks: { marginTop: 8, gap: 12 },
  profileRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  premiumRow: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 12,
    paddingBottom: 12,
    marginTop: 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  premiumText: { flex: 1 },
  untrackedTipTitle: { paddingVertical: 8, flexDirection: 'row', alignItems: 'center', gap: 12 },
  untrackedSection: { borderTopWidth: StyleSheet.hairlineWidth, marginTop: 16, paddingTop: 16, marginBottom: 16, gap: 10 },
  upcomingGoals: {
    borderStyle: 'dashed',
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 10,
    marginBottom: 8,
  },
  upcomingStartButton: { marginBottom: 10 },
  upcomingLabel: { flexShrink: 1 },
  upcomingHeader: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingTop: 10 },
  upcomingGoal: { paddingVertical: 10, gap: 4 },
  planTipProgressRow: {
    width: '100%',
    alignSelf: 'stretch',
    paddingTop: 8,
    paddingHorizontal: 10,
    paddingBottom: 8,
    marginBottom: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  planTipProgressRowFulfilled: {
    borderWidth: 1,
    borderRadius: 12,
  },
  planTipProgressHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  tipTitleButton: {
    flex: 1,
  },
  periodSection: {
    marginTop: 6,
  },
  periodSectionHeading: {
    marginBottom: 4,
    opacity: 0.9,
    textTransform: 'capitalize',
  },
  tipGroupHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 4,
    marginBottom: 8,
  },
  tipGroupHeadingText: {
    opacity: 0.9,
  },
  planTipStatusText: {
    marginTop: 4,
    marginBottom: 6,
  },
  progressTrack: {
    height: 6,
    borderRadius: 999,
    overflow: 'hidden',
    width: '100%',
    marginBottom: 10,
  },
  progressTrackFulfilled: {
    elevation: 1,
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
  },
  noFulfilledTipsText: {
    marginTop: 8,
  },
  notActiveText: {
    marginTop: 2,
    marginBottom: 2,
  },
  appButtonGoalLink: {
    marginTop: 8,
  },
  emptyTargetsContainer: {
    paddingVertical: 32,
    paddingHorizontal: 16,
    alignItems: 'center',
    gap: 12,
  },
  emptyTargetsHeading: {
    marginBottom: 8,
  },
  emptyTargetsText: {
    textAlign: 'center',
    marginBottom: 8,
  },
  addFirstTargetButton: {
    marginTop: 12,
  },
  addTargetButton: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default NutritionPlanTargetsSection;
