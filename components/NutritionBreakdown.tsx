import { useTheme } from 'expo-router/react-navigation';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, View, type ViewStyle } from 'react-native';

import { ESSENTIAL_AMINO_ACID_KEYS, isAminoAcidTargetTag, OTHER_AMINO_ACID_KEYS } from '@/constants/aminoAcids';
import { FIBER_CATEGORY_SUBTYPES, FIBER_TYPE_KEYS, type FiberSubtype, isFiberSubtypeTargetTag, isFiberTargetTag } from '@/constants/fiber';
import { isMineralTargetTag, MINERAL_TYPE_KEYS } from '@/constants/minerals';
import { isPolyphenolTargetTag, POLYPHENOL_TYPE_KEYS } from '@/constants/polyphenols';
import { PREMIUM } from '@/constants/Premium';
import { isVitaminTargetTag, VITAMIN_TYPE_KEYS } from '@/constants/vitamins';
import { useFreePhotoAnalysesRemaining } from '@/hooks/nutrition/useFreePhotoAnalysesRemaining';
import type { NutritionData } from '@/src/context/storage/nutrition/nutritionTypes';
import { hasNamedMicrobiomeSupport, mergeMicrobiomeSupportLists } from '@/types/microbiome';

import { Collapsible } from './Collapsible';
import AlcoholInfoBottomSheet from './journal/AlcoholInfoBottomSheet';
import { ThemedModal } from './ThemedModal';
import { ThemedText } from './ThemedText';
import { IconSymbol } from './ui/IconSymbol';
import MicrobiomeDetailsBottomSheet from './ui/MicrobiomeDetailsBottomSheet';
import PremiumLink from './ui/PremiumLink';
import PremiumOffer from './ui/PremiumOffer';
import TitleLink from './ui/TitleLink';

type ConfidenceLevel = 'high' | 'medium' | 'low' | 'unknown';

type NutritionContentProps = {
  nutrition: NutritionData;
  keyPrefix: string;
};

type NutritionBreakdownProps = NutritionContentProps & {
  existingDataOnly?: boolean;
  focusedNutrient?: string;
};

const focusedRowStyle = (colors: ReturnType<typeof useTheme>['colors']): ViewStyle => ({
  borderWidth: 1,
  borderColor: colors.primary,
  borderBottomColor: colors.primary,
  borderRadius: 6,
  backgroundColor: colors.primaryVeryWeak,
  paddingHorizontal: 8,
  paddingVertical: 4,
});

const FocusedNutrientRow = ({ focused, children }: React.PropsWithChildren<{ focused: boolean }>) => {
  const { colors } = useTheme();
  return focused ? <View style={focusedRowStyle(colors)}>{children}</View> : <>{children}</>;
};

const hasAnyTypedTotals = (values?: Partial<Record<string, number>>): boolean => Object.values(values ?? {}).some(value => (value ?? 0) > 0);

const hasRecordedTotals = (values?: Partial<Record<string, number>>): boolean =>
  Object.values(values ?? {}).some(value => typeof value === 'number' && Number.isFinite(value));

const getEssentialAminoTotalMg = (values: NonNullable<NutritionData['aminoAcidsByType']>): number =>
  ESSENTIAL_AMINO_ACID_KEYS.reduce((sum, key) => sum + (values[key] ?? 0), 0);

const getMineralsTotal = (mineralsByType: NonNullable<NutritionData['mineralsByType']>): number => {
  const explicit = mineralsByType.minerals_total ?? 0;

  if (explicit > 0) return explicit;

  return MINERAL_TYPE_KEYS.filter(key => key !== 'minerals_total').reduce((sum, key) => sum + (mineralsByType[key] ?? 0), 0);
};

const getVitaminsTotal = (vitaminsByType: NonNullable<NutritionData['vitaminsByType']>): number => {
  const explicit = vitaminsByType.vitamins_total ?? 0;

  if (explicit > 0) return explicit;

  return VITAMIN_TYPE_KEYS.filter(key => key !== 'vitamins_total').reduce((sum, key) => sum + (vitaminsByType[key] ?? 0), 0);
};

const getConfidenceLabelKey = (confidence: ConfidenceLevel): string => {
  if (confidence === 'high') return 'journal:nutritionLogger.confidenceHigh';
  if (confidence === 'medium') return 'journal:nutritionLogger.confidenceMedium';
  if (confidence === 'low') return 'journal:nutritionLogger.confidenceLow';

  return 'journal:nutritionLogger.confidenceUnknown';
};

const formatMilligramValue = (value: number): string => {
  if (value < 0.01) return value.toFixed(4);
  if (value < 1) return value.toFixed(3);
  if (value < 10) return value.toFixed(2);

  return value.toFixed(0);
};

const splitLabelValue = (text: string): { label: string; value?: string } => {
  const index = text.indexOf(': ');

  return index < 0 ? { label: text } : { label: text.slice(0, index), value: text.slice(index + 2) };
};

const NutrientValue = ({ children, aiEstimated = false }: React.PropsWithChildren<{ aiEstimated?: boolean }>) => {
  const { colors } = useTheme();
  const { t } = useTranslation();
  return (
    <View style={styles.nutrientValue}>
      {children}
      {aiEstimated && (
        <View accessible accessibilityLabel={t('journal:nutritionLogger.aiEstimatedValue')}>
          <IconSymbol name="sparkles" size={15} color={colors.primary} />
        </View>
      )}
    </View>
  );
};

const NutrientText: React.FC<{ text: string; aiEstimated?: boolean }> = ({ text, aiEstimated }) => {
  const { label, value } = splitLabelValue(text);

  return (
    <>
      <ThemedText type="default" style={styles.nutrientLabel}>
        {label}
      </ThemedText>
      {value ? (
        <NutrientValue aiEstimated={aiEstimated}>
          <ThemedText type="default">{value}</ThemedText>
        </NutrientValue>
      ) : null}
    </>
  );
};

const collapsibleHeader = (text: string, aiEstimated = false) => {
  const { label, value } = splitLabelValue(text);

  return {
    title: label,
    rightContent: value ? (
      <NutrientValue aiEstimated={aiEstimated}>
        <ThemedText type="default">{value}</ThemedText>
      </NutrientValue>
    ) : undefined,
  };
};

// Swedish standard drink: 12 grams of pure alcohol.
const ALCOHOL_GRAMS_PER_STANDARD_DRINK = 12;

const missingInfoKey = (nutrition: NutritionData) => {
  if (!nutrition.analysisTier && !nutrition.analysisCompleted) return 'journal:nutritionLogger.extraNutritionMissing';
  return 'journal:nutritionLogger.analysisValueMissing';
};

type NutrientDetailsProps = NutritionContentProps & {
  hasAnalysisAccess: boolean;
  showAnalysisInfo: boolean;
};

type FocusableNutrientDetailsProps = NutrientDetailsProps & {
  focusedNutrient?: string;
};

type PremiumNutrientDetailsProps = FocusableNutrientDetailsProps & {
  showPremiumLink: boolean;
  analysisPanelColor: ViewStyle;
  onPremium: () => void;
};

type AlcoholSectionProps = {
  nutrition: NutritionData;
  onAlcoholInfo: () => void;
};

const ProteinSection = ({
  nutrition,
  keyPrefix,
  focusedNutrient = '',
  hasAnalysisAccess,
  showAnalysisInfo,
  showPremiumLink,
  analysisPanelColor,
  onPremium,
}: PremiumNutrientDetailsProps) => {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { protein, aminoAcidsByType } = nutrition;
  const hasAminoAcids = hasAnyTypedTotals(aminoAcidsByType) || isAminoAcidTargetTag(focusedNutrient);

  return (
    <View style={[styles.nutrientRow, { borderColor: colors.textMuted }, focusedNutrient === 'protein' && focusedRowStyle(colors)]}>
      <Collapsible
        {...collapsibleHeader(t('journal:nutritionLogger.protein', { value: protein }), nutrition.aiEstimatedNutrients?.includes('protein'))}
        titleType="default"
        initialCollapsed={!(focusedNutrient === 'protein' || isAminoAcidTargetTag(focusedNutrient))}
        leftContent={<IconSymbol name="protein" size={14} color={colors.textMuted} />}
      >
        <View style={[styles.biohaxingPanel, analysisPanelColor]} testID="nutrition-amino-acids">
          {showAnalysisInfo && !PREMIUM && (
            <ThemedText type="caption" style={{ color: colors.textMuted }}>
              {t('journal:nutritionLogger.aminoAcidsBiohaxingInfo')}
            </ThemedText>
          )}
          {hasAminoAcids && (
            <>
              <ThemedText type="caption" style={[styles.aminoGroupHeader, { color: colors.textMuted }]}>
                {t('journal:nutritionLogger.essentialAminoAcidsTitle')}
              </ThemedText>

              <ThemedText type="default" style={{ color: colors.textMuted }}>
                • {t('journal:nutritionLogger.essentialAminoAcidsTotal')}: {(getEssentialAminoTotalMg(aminoAcidsByType ?? {}) / 1000).toFixed(1)} g
              </ThemedText>

              {ESSENTIAL_AMINO_ACID_KEYS.map(key => {
                const value = aminoAcidsByType?.[key] ?? 0;

                if (value <= 0 && focusedNutrient !== key) return null;

                return (
                  <FocusedNutrientRow key={`${keyPrefix}_${key}`} focused={focusedNutrient === key}>
                    <ThemedText type="default">
                      • {t(`journal:nutritionLogger.aminoAcidLabels.${key}`)}: {aminoAcidsByType?.[key] === undefined ? '—' : `${(value / 1000).toFixed(1)} g`}
                    </ThemedText>
                  </FocusedNutrientRow>
                );
              })}

              {OTHER_AMINO_ACID_KEYS.some(key => (aminoAcidsByType?.[key] ?? 0) > 0 || focusedNutrient === key) && (
                <>
                  <ThemedText type="caption" style={[styles.aminoGroupHeader, styles.aminoGroupHeaderSecond, { color: colors.textMuted }]}>
                    {t('journal:nutritionLogger.otherAminoAcidsTitle')}
                  </ThemedText>

                  {OTHER_AMINO_ACID_KEYS.map(key => {
                    const value = aminoAcidsByType?.[key] ?? 0;

                    if (value <= 0 && focusedNutrient !== key) return null;

                    return (
                      <FocusedNutrientRow key={`${keyPrefix}_${key}`} focused={focusedNutrient === key}>
                        <ThemedText type="default">
                          • {t(`journal:nutritionLogger.aminoAcidLabels.${key}`)}:{' '}
                          {aminoAcidsByType?.[key] === undefined ? '—' : `${(value / 1000).toFixed(1)} g`}
                        </ThemedText>
                      </FocusedNutrientRow>
                    );
                  })}
                </>
              )}
            </>
          )}
          {!hasAminoAcids && hasAnalysisAccess && showAnalysisInfo && (
            <ThemedText type="caption" style={{ color: colors.textMuted }}>
              {t(missingInfoKey(nutrition))}
            </ThemedText>
          )}
          {showPremiumLink && <PremiumLink onPress={onPremium} />}
        </View>
      </Collapsible>
    </View>
  );
};

const FiberSection = ({
  nutrition,
  keyPrefix,
  focusedNutrient = '',
  hasAnalysisAccess,
  showAnalysisInfo,
  showPremiumLink,
  analysisPanelColor,
  onPremium,
}: PremiumNutrientDetailsProps) => {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { fiber, fiberByType, fiberSubtypeTotals } = nutrition;
  const isTrialAnalysis = nutrition.analysisTier === 'trial';
  const hasFiberDetails =
    FIBER_TYPE_KEYS.some(key => key !== 'fiber_total' && fiberByType?.[key] !== undefined) ||
    Object.values(fiberSubtypeTotals ?? {}).some(value => value !== undefined);
  const hasAnalyzedFiberTypes = FIBER_TYPE_KEYS.some(key => key !== 'fiber_total' && (fiberByType?.[key] ?? 0) > 0) || hasAnyTypedTotals(fiberSubtypeTotals);
  const getFiberSubtypeAmountsForCategory = (category: (typeof FIBER_TYPE_KEYS)[number]): Array<{ subtype: FiberSubtype; label: string; amount: number }> => {
    if (category === 'fiber_total') return [];

    const subtypes = FIBER_CATEGORY_SUBTYPES[category] ?? [];

    return subtypes
      .map(subtype => ({
        subtype,
        label: t(`journal:nutritionLogger.fiberSubtypeLabels.${subtype}`),
        amount: fiberSubtypeTotals?.[subtype] ?? 0,
      }))
      .filter(item => item.amount > 0 || item.subtype === focusedNutrient);
  };

  const fiberText = t('journal:nutritionLogger.fiber', { value: fiber });
  const aiEstimated = nutrition.aiEstimatedNutrients?.includes('fiber');
  const hasDetailRows = hasAnalyzedFiberTypes || (focusedNutrient !== 'fiber_total' && (isFiberTargetTag(focusedNutrient) || isFiberSubtypeTargetTag(focusedNutrient)));
  const hasMessage = !hasAnalysisAccess || (showAnalysisInfo && !hasFiberDetails) || showPremiumLink;

  let premiumMessageKey = 'journal:nutritionLogger.fiberTypesPremium';
  if (isTrialAnalysis) {
    premiumMessageKey = 'journal:nutritionLogger.fiberTrialResult';
  } else if (hasAnalyzedFiberTypes) {
    premiumMessageKey = 'journal:nutritionLogger.fiberPremiumExpired';
  }

  return (
    <View style={[styles.nutrientRow, { borderColor: colors.textMuted }, focusedNutrient === 'fiber_total' && focusedRowStyle(colors)]}>
      <Collapsible
        {...collapsibleHeader(fiberText, aiEstimated)}
        titleType="default"
        contentStyle={[styles.premiumDropdown, analysisPanelColor]}
        initialCollapsed={!(isFiberTargetTag(focusedNutrient) || isFiberSubtypeTargetTag(focusedNutrient))}
        leftContent={<IconSymbol name="fiber" size={14} color={colors.textMuted} />}
      >
        {!hasAnalysisAccess ? (
          <View style={styles.fiberPremium}>
            <ThemedText type="caption" style={{ color: colors.textMuted }}>
              {t(premiumMessageKey)}
            </ThemedText>
          </View>
        ) : null}
        {showAnalysisInfo && hasAnalysisAccess && !hasFiberDetails && (
          <ThemedText type="caption" style={{ color: colors.textMuted }}>
            {t(missingInfoKey(nutrition))}
          </ThemedText>
        )}
        {!hasDetailRows && !hasMessage && (
          <ThemedText type="caption" style={{ color: colors.textMuted }}>—</ThemedText>
        )}
        {hasDetailRows &&
          FIBER_TYPE_KEYS.map(key => {
            const value = fiberByType?.[key] ?? 0;

            const subtypeRows = getFiberSubtypeAmountsForCategory(key);
            if (value <= 0 && subtypeRows.length === 0 && (focusedNutrient !== key || key === 'fiber_total')) return null;
            const isFocused = focusedNutrient === key;
            const showAmount = value > 0 || (isFocused && fiberByType?.[key] !== undefined);
            let amountText = isFocused ? ': —' : '';
            if (showAmount) amountText = `: ${value.toFixed(1)} g`;

            return (
              <View key={`${keyPrefix}_${key}`} style={styles.fiberCategoryRow}>
                <FocusedNutrientRow focused={focusedNutrient === key}>
                  <ThemedText type="default">
                    • {t(`journal:nutritionLogger.fiberLabels.${key}`)}
                    {amountText}
                  </ThemedText>
                </FocusedNutrientRow>

                {subtypeRows.map(row => (
                  <FocusedNutrientRow key={`${keyPrefix}_${key}_${row.subtype}`} focused={focusedNutrient === row.subtype}>
                    <ThemedText type="caption" style={styles.fiberSubtypeText}>
                      - {row.label}: {fiberSubtypeTotals?.[row.subtype] === undefined ? '—' : `${row.amount.toFixed(1)} g`}
                    </ThemedText>
                  </FocusedNutrientRow>
                ))}
              </View>
            );
          })}
        {showPremiumLink && <PremiumLink onPress={onPremium} />}
      </Collapsible>
    </View>
  );
};

const MineralsSection = ({ nutrition, keyPrefix, focusedNutrient = '', hasAnalysisAccess, showAnalysisInfo }: FocusableNutrientDetailsProps) => {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { mineralsByType, mineralsConfidenceByType } = nutrition;

  return (
    <View
      style={[styles.nutrientRow, { borderBottomColor: colors.textMuted }, focusedNutrient === 'minerals_total' && focusedRowStyle(colors)]}
      testID="nutrition-minerals"
    >
      <Collapsible
        {...collapsibleHeader(
          t('journal:nutritionLogger.minerals', {
            value: hasRecordedTotals(mineralsByType) ? getMineralsTotal(mineralsByType!).toFixed(1) : '—',
          }),
          Boolean(nutrition.aiEstimatedMinerals?.length)
        )}
        titleType="default"
        initialCollapsed={!isMineralTargetTag(focusedNutrient)}
      >
        {showAnalysisInfo && !PREMIUM && (
          <ThemedText type="caption" style={{ color: colors.textMuted }}>
            {t('journal:nutritionLogger.mineralsBiohaxingInfo')}
          </ThemedText>
        )}
        {showAnalysisInfo && hasAnalysisAccess && !hasRecordedTotals(mineralsByType) ? (
          <ThemedText type="caption" style={{ color: colors.textMuted }}>
            {t(missingInfoKey(nutrition))}
          </ThemedText>
        ) : null}
        {MINERAL_TYPE_KEYS.filter(key => key !== 'minerals_total').map(key => {
          const value = mineralsByType?.[key];

          if (value === undefined && focusedNutrient !== key) return null;

          return (
            <FocusedNutrientRow key={`${keyPrefix}_${key}`} focused={focusedNutrient === key}>
              <NutrientValue aiEstimated={nutrition.aiEstimatedMinerals?.includes(key)}>
                <ThemedText type="default">
                  • {t(`journal:nutritionLogger.mineralLabels.${key}`)}: {value === undefined ? '—' : `${value.toFixed(1)} mg`}
                  {' • '}
                  {t(getConfidenceLabelKey(mineralsConfidenceByType?.[key] ?? 'unknown'))}
                </ThemedText>
              </NutrientValue>
            </FocusedNutrientRow>
          );
        })}
      </Collapsible>
    </View>
  );
};

const VitaminsSection = ({ nutrition, keyPrefix, focusedNutrient = '', hasAnalysisAccess, showAnalysisInfo }: FocusableNutrientDetailsProps) => {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { vitaminsByType } = nutrition;

  return (
    <View
      style={[styles.nutrientRow, { borderBottomColor: colors.textMuted }, focusedNutrient === 'vitamins_total' && focusedRowStyle(colors)]}
      testID="nutrition-vitamins"
    >
      <Collapsible
        {...collapsibleHeader(
          t('journal:nutritionLogger.vitamins', {
            value: hasRecordedTotals(vitaminsByType) ? getVitaminsTotal(vitaminsByType!).toFixed(1) : '—',
          }),
          Boolean(nutrition.aiEstimatedVitamins?.length)
        )}
        titleType="default"
        initialCollapsed={!isVitaminTargetTag(focusedNutrient)}
      >
        {showAnalysisInfo && !PREMIUM && (
          <ThemedText type="caption" style={{ color: colors.textMuted }}>
            {t('journal:nutritionLogger.vitaminsBiohaxingInfo')}
          </ThemedText>
        )}
        {showAnalysisInfo && hasAnalysisAccess && !hasRecordedTotals(vitaminsByType) ? (
          <ThemedText type="caption" style={{ color: colors.textMuted }}>
            {t(missingInfoKey(nutrition))}
          </ThemedText>
        ) : null}
        {VITAMIN_TYPE_KEYS.filter(key => key !== 'vitamins_total').map(key => {
          const value = vitaminsByType?.[key];

          if (value === undefined && focusedNutrient !== key) return null;

          return (
            <FocusedNutrientRow key={`${keyPrefix}_${key}`} focused={focusedNutrient === key}>
              <NutrientValue aiEstimated={nutrition.aiEstimatedVitamins?.includes(key)}>
                <ThemedText type="default">
                  • {t(`journal:nutritionLogger.vitaminLabels.${key}`)}: {value === undefined ? '—' : `${formatMilligramValue(value)} mg`}
                </ThemedText>
              </NutrientValue>
            </FocusedNutrientRow>
          );
        })}
      </Collapsible>
    </View>
  );
};

const MicrobiomeSection = ({ nutrition, keyPrefix, hasAnalysisAccess, showAnalysisInfo }: NutrientDetailsProps) => {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const showPrompt = showAnalysisInfo && !nutrition.analysisTier && !nutrition.analysisCompleted;
  const [selectedBacteriaId, setSelectedBacteriaId] = useState<string | null>(null);
  const microbiomeSupport = mergeMicrobiomeSupportLists(nutrition.microbiomeSupport ?? []).filter(hasNamedMicrobiomeSupport);

  return (
    <View style={[styles.nutrientRow, { borderBottomColor: hasAnalysisAccess ? colors.infoDefault : colors.goldSoft }]} testID="nutrition-microbiome">
      <Collapsible
        title={t('journal:nutritionLogger.microbiomeTitle')}
        rightContent={<ThemedText>{microbiomeSupport?.length ? String(microbiomeSupport.length) : '—'}</ThemedText>}
        titleType="default"
        initialCollapsed
        leftContent={<IconSymbol name="microbiome" size={14} color={colors.textMuted} />}
      >
        {showPrompt && !PREMIUM && (
          <ThemedText type="caption" style={{ color: colors.textMuted }}>
            {t('journal:nutritionLogger.microbiomeBiohaxingInfo')}
          </ThemedText>
        )}
        {showPrompt && hasAnalysisAccess && !microbiomeSupport?.length ? (
          <ThemedText type="caption" style={{ color: colors.textMuted }}>
            {t('journal:nutritionLogger.extraNutritionMissing')}
          </ThemedText>
        ) : null}
        {microbiomeSupport?.map(item => (
          <TitleLink
            key={`${keyPrefix}_${item.microbe}`}
            title={item.microbe}
            muted
            compact
            caption={item.supportLevel === 'low' ? t('journal:nutritionLogger.microbiomeLowEvidence') : undefined}
            accessibilityLabel={t('journal:nutritionLogger.microbiomeInfo', { name: item.microbe })}
            onPress={() => setSelectedBacteriaId(item.microbe)}
          />
        ))}
      </Collapsible>
      {selectedBacteriaId && (
        <MicrobiomeDetailsBottomSheet bacteriaId={selectedBacteriaId} onDismiss={() => setSelectedBacteriaId(null)} />
      )}
    </View>
  );
};

const PolyphenolsSection = ({ nutrition, keyPrefix, focusedNutrient = '', hasAnalysisAccess, showAnalysisInfo }: FocusableNutrientDetailsProps) => {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { polyphenolByType } = nutrition;
  const isTrialAnalysis = nutrition.analysisTier === 'trial';
  const hasPolyphenolDetails = POLYPHENOL_TYPE_KEYS.some(key => key !== 'polyphenols_total' && polyphenolByType?.[key] !== undefined);
  const hasAnalyzedPolyphenolTypes = POLYPHENOL_TYPE_KEYS.some(key => key !== 'polyphenols_total' && (polyphenolByType?.[key] ?? 0) > 0);

  let premiumMessageKey = 'journal:nutritionLogger.polyphenolTypesPremium';
  if (isTrialAnalysis) {
    premiumMessageKey = 'journal:nutritionLogger.polyphenolTrialResult';
  } else if (hasAnalyzedPolyphenolTypes) {
    premiumMessageKey = 'journal:nutritionLogger.polyphenolPremiumExpired';
  }

  return (
    <View
      style={[
        styles.nutrientRow,
        { borderBottomColor: hasAnalysisAccess ? colors.infoDefault : colors.goldSoft },
        focusedNutrient === 'polyphenols_total' && focusedRowStyle(colors),
      ]}
      testID="nutrition-polyphenols"
    >
      <Collapsible
        {...collapsibleHeader(
          t('journal:nutritionLogger.polyphenols', {
            value: polyphenolByType?.polyphenols_total !== undefined ? polyphenolByType.polyphenols_total.toFixed(1) : '—',
          })
        )}
        titleType="default"
        initialCollapsed={!isPolyphenolTargetTag(focusedNutrient)}
        leftContent={<IconSymbol name="polyphenol" size={14} color={colors.textMuted} />}
      >
        {showAnalysisInfo && !hasAnalysisAccess && (
          <View style={styles.fiberPremium}>
            <ThemedText type="caption" style={{ color: colors.textMuted }}>
              {t(premiumMessageKey)}
            </ThemedText>
          </View>
        )}
        {showAnalysisInfo && !PREMIUM && hasAnalysisAccess && (
          <ThemedText type="caption" style={{ color: colors.textMuted }}>
            {t('journal:nutritionLogger.polyphenolBiohaxingInfo')}
          </ThemedText>
        )}
        {showAnalysisInfo && hasAnalysisAccess && !hasPolyphenolDetails && (
          <ThemedText type="caption" style={{ color: colors.textMuted }}>
            {t(missingInfoKey(nutrition))}
          </ThemedText>
        )}
        {POLYPHENOL_TYPE_KEYS.filter(key => key !== 'polyphenols_total').map(key => {
          const value = polyphenolByType?.[key];

          if ((value ?? 0) <= 0 && focusedNutrient !== key) return null;

          return (
            <FocusedNutrientRow key={`${keyPrefix}_${key}`} focused={focusedNutrient === key}>
              <ThemedText type="default">
                • {t(`journal:nutritionLogger.polyphenolLabels.${key}`)}: {value === undefined ? '—' : `${value.toFixed(1)} mg`}
              </ThemedText>
            </FocusedNutrientRow>
          );
        })}
      </Collapsible>
    </View>
  );
};

const BioactiveCompoundsSection = ({
  spermidineMg,
  ergothioneineMg,
  coq10Mg,
  focusedNutrient,
}: Pick<NutritionData, 'spermidineMg' | 'ergothioneineMg'> & { coq10Mg?: number; focusedNutrient?: string }) => {
  const { t, i18n } = useTranslation();
  const { colors } = useTheme();
  const hasFocusedCompound = ['spermidine', 'ergothioneine', 'coq10'].includes(focusedNutrient ?? '');

  return (
    <View style={[styles.nutrientRow, { borderBottomColor: colors.textMuted }]} testID="nutrition-bioactive-compounds">
      <Collapsible {...collapsibleHeader(t('journal:nutritionLogger.bioactiveCompounds'))} titleType="default" initialCollapsed={!hasFocusedCompound}>
        <View style={[styles.nutrientValue, focusedNutrient === 'spermidine' && focusedRowStyle(colors)]}>
          <NutrientText
            text={t('journal:nutritionLogger.spermidineAmount', {
              value: spermidineMg === undefined ? '—' : `${formatMilligramValue(spermidineMg)} mg`,
            })}
          />
        </View>
        <View style={[styles.nutrientValue, focusedNutrient === 'ergothioneine' && focusedRowStyle(colors)]}>
          <NutrientText
            text={t('journal:nutritionLogger.ergothioneineAmount', {
              value: ergothioneineMg === undefined ? '—' : `${formatMilligramValue(ergothioneineMg)} mg`,
            })}
          />
        </View>
        <View style={[styles.nutrientValue, focusedNutrient === 'coq10' && focusedRowStyle(colors)]}>
          <NutrientText
            text={t('journal:nutritionLogger.coq10Amount', {
              value: coq10Mg === undefined ? '—' : `≈ ${coq10Mg.toLocaleString(i18n.language, { maximumFractionDigits: 3 })} mg`,
            })}
          />
        </View>
      </Collapsible>
    </View>
  );
};

const AlcoholSection = ({ nutrition, onAlcoholInfo }: AlcoholSectionProps) => {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { alcoholGrams } = nutrition;

  return (
    <View style={[styles.nutrientRow, { borderBottomColor: colors.textMuted }]} testID="nutrition-alcohol">
      <View style={styles.alcoholRow}>
        <IconSymbol name="alcohol" size={16} color={colors.textMuted} />
        <View style={styles.alcoholLabel}>
          <ThemedText>{t('journal:nutritionLogger.alcoholLabel')}</ThemedText>
          <Pressable accessibilityRole="button" accessibilityLabel={t('journal:nutritionLogger.alcoholInfo.title')} hitSlop={10} onPress={onAlcoholInfo}>
            <IconSymbol name="info" size={16} color={colors.textMuted} />
          </Pressable>
        </View>
        <NutrientValue aiEstimated={nutrition.aiEstimatedNutrients?.includes('alcoholGrams')}>
          <ThemedText>{t('journal:nutritionLogger.alcoholGrams', { value: alcoholGrams === undefined ? '—' : Math.round(alcoholGrams * 10) / 10 })}</ThemedText>
        </NutrientValue>
      </View>
      <View style={styles.standardDrinksRow}>
        <ThemedText style={[styles.standardDrinks, { color: colors.textMuted }]}>
          {t('journal:nutritionLogger.alcoholStandardDrinks', {
            value: alcoholGrams === undefined ? '—' : Math.round((alcoholGrams / ALCOHOL_GRAMS_PER_STANDARD_DRINK) * 10) / 10,
          })}
        </ThemedText>
        <IconSymbol name="alcohol" size={12} color={colors.textMuted} />
      </View>
    </View>
  );
};

const formatCarotenoids = (mg: number) => {
  const micrograms = Math.round(mg * 1000);
  return `${mg > 0 && !micrograms ? '<1' : micrograms} µg`;
};

const CarotenoidsSection = ({ nutrition, focusedNutrient }: Pick<NutritionBreakdownProps, 'nutrition' | 'focusedNutrient'>) => {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const amounts = Object.entries(nutrition.carotenoidsByType ?? {}).filter(([, amount]) => Number.isFinite(amount));
  const total = amounts.reduce((sum, [, amount]) => sum + amount, 0);
  const value = amounts.length ? formatCarotenoids(total) : '—';
  const message = t(PREMIUM ? 'journal:nutritionLogger.carotenoidsMissing' : 'journal:nutritionLogger.carotenoidsPremium');

  return (
    <View style={[styles.nutrientRow, { borderBottomColor: PREMIUM ? colors.infoDefault : colors.goldSoft }]} testID="nutrition-carotenoids">
      <Collapsible
        title={t('journal:nutritionLogger.carotenoids')}
        titleType="default"
        rightContent={<ThemedText type="default">{PREMIUM ? value : t('common:premium.premium')}</ThemedText>}
        initialCollapsed={focusedNutrient !== 'lutein_zeaxanthin' && focusedNutrient !== 'lycopene'}
      >
        {!PREMIUM || !amounts.length ? (
          <ThemedText type="caption" style={{ color: colors.textMuted }}>
            {message}
          </ThemedText>
        ) : (
          amounts.map(([key, amount]) => (
            <FocusedNutrientRow key={key} focused={focusedNutrient === key}>
              <ThemedText type="default">
                • {t(`journal:nutritionLogger.carotenoidLabels.${key}`)}: {formatCarotenoids(amount)}
              </ThemedText>
            </FocusedNutrientRow>
          ))
        )}
      </Collapsible>
    </View>
  );
};

const NutritionBreakdown: React.FC<NutritionBreakdownProps> = ({ nutrition, keyPrefix, existingDataOnly = false, focusedNutrient }) => {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const trialsRemaining = useFreePhotoAnalysesRemaining();
  // While the counter loads, avoid briefly showing an expired-Premium message.
  const hasAnalysisAccess = existingDataOnly || PREMIUM || trialsRemaining === null || trialsRemaining > 0;
  const showAnalysisInfo = !existingDataOnly;
  const showPremiumLink = !PREMIUM && !existingDataOnly;
  const analysisPanelColor = hasAnalysisAccess
    ? { borderColor: colors.infoDefault, backgroundColor: colors.infoWeak }
    : { borderColor: colors.goldSoft, backgroundColor: colors.goldTransparent };
  const [premiumVisible, setPremiumVisible] = useState(false);
  const [alcoholInfoVisible, setAlcoholInfoVisible] = useState(false);

  const { calories, carbohydrates, fat, caffeineMg, glycemicIndex, glycemicIndexIsEstimate, sugarsGrams, addedSugarGrams, saltGrams, saltIngredients } = nutrition;
  const glycemicIndexPrefix = glycemicIndexIsEstimate ? '≈' : '';
  const glycemicIndexValue = glycemicIndex === undefined ? '—' : `${glycemicIndexPrefix}${Math.round(glycemicIndex)}`;

  return (
    <>
      <View style={[styles.nutrientRowWithIcon, { borderBottomColor: colors.textMuted }, focusedNutrient === 'calories' && focusedRowStyle(colors)]}>
        <IconSymbol name="flame" size={16} color={colors.textMuted} />
        <NutrientText aiEstimated={nutrition.aiEstimatedNutrients?.includes('calories')} text={t('journal:nutritionLogger.calories', { value: calories })} />
      </View>

      <ProteinSection
        nutrition={nutrition}
        keyPrefix={keyPrefix}
        focusedNutrient={focusedNutrient}
        hasAnalysisAccess={hasAnalysisAccess}
        showAnalysisInfo={showAnalysisInfo}
        showPremiumLink={showPremiumLink}
        analysisPanelColor={analysisPanelColor}
        onPremium={() => setPremiumVisible(true)}
      />

      <View style={[styles.nutrientRowWithIcon, { borderBottomColor: colors.textMuted }, focusedNutrient === 'carbohydrates' && focusedRowStyle(colors)]}>
        <IconSymbol name="carbs" size={16} color={colors.textMuted} />
        <NutrientText
          aiEstimated={nutrition.aiEstimatedNutrients?.includes('carbohydrates')}
          text={t('journal:nutritionLogger.carbohydrates', { value: carbohydrates })}
        />
      </View>

      <View style={styles.sugarDetails}>
        <ThemedText type="caption" style={{ color: colors.textMuted }}>
          {t('journal:nutritionLogger.sugarsAmount', { value: sugarsGrams === undefined ? '—' : `${Math.round(sugarsGrams * 100) / 100} g` })}
        </ThemedText>
        {addedSugarGrams !== undefined && (
          <ThemedText type="caption" style={{ color: colors.textMuted }}>
            {t('journal:nutritionLogger.addedSugarAmount', { value: Math.round(addedSugarGrams * 100) / 100 })}
          </ThemedText>
        )}
      </View>

      <View style={[styles.nutrientRowWithIcon, { borderBottomColor: colors.textMuted }, focusedNutrient === 'fat' && focusedRowStyle(colors)]}>
        <IconSymbol name="fat" size={16} color={colors.textMuted} />
        <NutrientText aiEstimated={nutrition.aiEstimatedNutrients?.includes('fat')} text={t('journal:nutritionLogger.fat', { value: fat })} />
      </View>

      <FiberSection
        nutrition={nutrition}
        keyPrefix={keyPrefix}
        focusedNutrient={focusedNutrient}
        hasAnalysisAccess={hasAnalysisAccess}
        showAnalysisInfo={showAnalysisInfo}
        showPremiumLink={showPremiumLink}
        analysisPanelColor={analysisPanelColor}
        onPremium={() => setPremiumVisible(true)}
      />

      <View style={[styles.nutrientRow, { borderBottomColor: colors.textMuted }]}>
        <Collapsible
          {...collapsibleHeader(t('journal:nutritionLogger.saltAmount', {
            value: saltGrams === undefined ? '—' : `${Math.round(saltGrams * 100) / 100} g`,
          }))}
          titleType="default"
          initialCollapsed
        >
          {saltIngredients?.length ? saltIngredients.map(ingredient => (
            <ThemedText key={ingredient} type="caption" style={{ color: colors.textMuted }}>
              {t(`journal:nutritionLogger.saltIngredients.${ingredient}`)}
            </ThemedText>
          )) : (
            <ThemedText type="caption" style={{ color: colors.textMuted }}>—</ThemedText>
          )}
        </Collapsible>
      </View>

      <MineralsSection
        focusedNutrient={focusedNutrient}
        nutrition={nutrition}
        keyPrefix={keyPrefix}
        hasAnalysisAccess={hasAnalysisAccess}
        showAnalysisInfo={showAnalysisInfo}
      />

      <VitaminsSection
        focusedNutrient={focusedNutrient}
        nutrition={nutrition}
        keyPrefix={keyPrefix}
        hasAnalysisAccess={hasAnalysisAccess}
        showAnalysisInfo={showAnalysisInfo}
      />

      <View
        style={[styles.nutrientRowWithIcon, { borderBottomColor: colors.textMuted }, focusedNutrient === 'caffeine' && focusedRowStyle(colors)]}
        testID="nutrition-caffeine"
      >
        <IconSymbol name="caffeine" size={16} color={colors.textMuted} />
        <NutrientText
          aiEstimated={nutrition.aiEstimatedNutrients?.includes('caffeineMg')}
          text={t('journal:nutritionLogger.caffeineAmount', { value: caffeineMg === undefined ? '—' : Math.round(caffeineMg) })}
        />
      </View>
      <View style={[styles.nutrientRowWithIcon, { borderBottomColor: colors.textMuted }]} testID="nutrition-gi">
        <NutrientText
          aiEstimated={nutrition.aiEstimatedNutrients?.includes('glycemicIndex')}
          text={t('journal:nutritionLogger.glycemicIndexAmount', {
            value: glycemicIndexValue,
          })}
        />
      </View>
      {nutrition.glycemicIndexCoverage !== undefined && (
        <ThemedText type="caption" style={{ color: colors.textMuted }}>
          {t('metrics:glycemic_index.coverage', { value: Math.round(nutrition.glycemicIndexCoverage) })}
        </ThemedText>
      )}
      <AlcoholSection nutrition={nutrition} onAlcoholInfo={() => setAlcoholInfoVisible(true)} />

      <View style={[styles.biohaxingPanel, analysisPanelColor]} testID="nutrition-biohaxing-extras">
        <MicrobiomeSection nutrition={nutrition} keyPrefix={keyPrefix} hasAnalysisAccess={hasAnalysisAccess} showAnalysisInfo={showAnalysisInfo} />

        <PolyphenolsSection
          focusedNutrient={focusedNutrient}
          nutrition={nutrition}
          keyPrefix={keyPrefix}
          hasAnalysisAccess={hasAnalysisAccess}
          showAnalysisInfo={showAnalysisInfo}
        />

        <CarotenoidsSection nutrition={nutrition} focusedNutrient={focusedNutrient} />

        <BioactiveCompoundsSection
          focusedNutrient={focusedNutrient}
          spermidineMg={nutrition.spermidineMg}
          ergothioneineMg={nutrition.ergothioneineMg}
          coq10Mg={nutrition.vitaminLikeByType?.coq10}
        />

        {showPremiumLink && (
          <View style={styles.premiumFooter} testID="nutrition-extras-premium-footer">
            {!hasAnalysisAccess && (
              <ThemedText type="caption" style={{ color: colors.textMuted }}>
                {t('journal:nutritionLogger.biohaxingPremiumRequired')}
              </ThemedText>
            )}
            <View style={styles.premiumFooterRow}>
              {!hasAnalysisAccess && (
                <ThemedText type="caption" style={[styles.premiumFooterText, { color: colors.textMuted }]}>
                  {t('journal:nutritionLogger.premiumTrialsExhausted')}
                </ThemedText>
              )}
              <PremiumLink onPress={() => setPremiumVisible(true)} />
            </View>
          </View>
        )}
      </View>
      {premiumVisible && (
        <ThemedModal visible title={t('common:premium.premium')} onClose={() => setPremiumVisible(false)} showCancelButton={false}>
          <ScrollView style={styles.premiumOfferScroll}>
            <PremiumOffer onDismiss={() => setPremiumVisible(false)} />
          </ScrollView>
        </ThemedModal>
      )}
      {alcoholInfoVisible && <AlcoholInfoBottomSheet onClose={() => setAlcoholInfoVisible(false)} />}
    </>
  );
};

export default NutritionBreakdown;

const styles = StyleSheet.create({
  nutrientValue: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  premiumOfferScroll: { maxHeight: 500, width: '100%' },
  premiumFooter: { marginTop: 6 },
  premiumFooterRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 12 },
  premiumFooterText: { flex: 1, flexShrink: 1 },
  biohaxingPanel: { borderWidth: StyleSheet.hairlineWidth, borderRadius: 12, padding: 12, marginVertical: 4 },
  premiumDropdown: { borderWidth: StyleSheet.hairlineWidth, borderRadius: 12, padding: 12, overflow: 'hidden' },
  fiberPremium: { gap: 10, paddingVertical: 8 },
  nutrientRow: {
    paddingBottom: 6,
    marginBottom: 6,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  nutrientRowWithIcon: {
    paddingBottom: 6,
    marginBottom: 6,
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingLeft: 22,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  alcoholLabel: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 },
  alcoholRow: {
    paddingLeft: 22,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  standardDrinksRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: 4,
  },
  standardDrinks: {
    fontSize: 12,
    lineHeight: 18,
  },
  sugarDetails: { paddingLeft: 46, marginBottom: 8, gap: 4 },
  nutrientLabel: {
    flex: 1,
  },
  fiberCategoryRow: {
    marginBottom: 4,
  },
  fiberSubtypeText: {
    marginLeft: 14,
    opacity: 0.85,
  },
  aminoGroupHeader: {
    marginTop: 4,
    marginBottom: 2,
    fontWeight: '600',
  },
  aminoGroupHeaderSecond: {
    marginTop: 10,
  },
});
