import { useTheme } from 'expo-router/react-navigation';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import CheckIcon from '@/assets/icons/check.svg';
import PlayIcon from '@/assets/icons/play.svg';
import ProhibitionIcon from '@/assets/icons/prohibition.svg';
import SearchIcon from '@/assets/icons/search.svg';
import StarIcon from '@/assets/icons/star.svg';
import { ThemedText } from '@/components/ThemedText';
import Badge from '@/components/ui/Badge';
import { PressableCard } from '@/components/ui/PressableCard';
import ProgressBarWithLabel from '@/components/ui/ProgressbarWithLabel';
import { MAX_TIP_EDUCATION_XP } from '@/constants/tipXP';
import { Tip } from '@/locales/tips';
import { isNegativeVerdict, isPositiveVerdict, VerdictValue } from '@/types/verdict';

type TipVerdict = VerdictValue;

const ICON_SIZE = 22;

interface TipProgress {
  xp: number;
  educationXp: number;
  nutritionXp: number;
  progress: number;
  askedQuestions: number;
  verdict?: TipVerdict;
}

interface TipCardProps {
  tip: Tip;
  tipProgress: TipProgress;
  onPress: () => void;
  areaId: string;
  locked: boolean;
}

export default function TipCard({ tip, tipProgress, onPress, areaId, locked=false }: Readonly<TipCardProps>) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const area = tip.areas.find(a => a.id === areaId) ?? tip.areas[0];
  const maxEducationXp = MAX_TIP_EDUCATION_XP;

  const isStarted = tipProgress.xp > 0;
  const isCompleted = tipProgress.progress >= 1;

  const verdict = tipProgress.verdict;
  const isPositive = isPositiveVerdict(verdict);
  const isNegative = isNegativeVerdict(verdict);

  const iconColor = colors.accentStrong;
  const verdictIconMap: Partial<Record<VerdictValue, React.ReactNode>> = {
    [VerdictValue.Interested]: <StarIcon width={ICON_SIZE} height={ICON_SIZE} color={iconColor} />,
    [VerdictValue.StartNow]: <PlayIcon width={ICON_SIZE} height={ICON_SIZE} color={iconColor} />,
    [VerdictValue.WantMore]: <SearchIcon width={ICON_SIZE} height={ICON_SIZE} color={iconColor} />,
    [VerdictValue.AlreadyWorks]: <CheckIcon width={ICON_SIZE} height={ICON_SIZE} color={iconColor} />,
    [VerdictValue.NotInterested]: <ProhibitionIcon width={ICON_SIZE} height={ICON_SIZE} color={iconColor} />,
    [VerdictValue.NoResearch]: <ProhibitionIcon width={ICON_SIZE} height={ICON_SIZE} color={iconColor} />,
    [VerdictValue.TestedFailed]: <ProhibitionIcon width={ICON_SIZE} height={ICON_SIZE} color={iconColor} />,
  };
  const verdictIcon = verdict ? verdictIconMap[verdict] : undefined;

  // Dynamisk border/background beroende på status
  let cardStyle = {};
  if (isCompleted) {
    cardStyle = {
      borderColor: colors.accentMedium,
      backgroundColor: colors.accentVeryWeak,
    };
  }
  if (isPositive) {
    cardStyle = {
      borderColor: colors.successDefault,
      backgroundColor: colors.successWeak,
      borderWidth: 2,
    };
  }
  if (isNegative) {
    cardStyle = {
      borderColor: colors.warmDefault,
      backgroundColor: colors.warmWeak,
      borderWidth: 2,
    };
  }

  return (
    <PressableCard
      onPress={onPress}
      style={[
        styles.tipSection,
        {
          backgroundColor: colors.cardBackground,
          borderColor: colors.cardBorder,
        },
        cardStyle,
      ]}
    >
      <View style={styles.tipHeader}>
        <View style={styles.tipHeaderLeft}>
          <View style={styles.tipTitleRow}>
            {verdictIcon && <View style={styles.inlineIcon}>{verdictIcon}</View>}
            {!verdictIcon && isCompleted && (
              <ThemedText style={styles.fallbackIcon}>✅</ThemedText>
            )}
            <ThemedText type="title3" uppercase numberOfLines={1}>
              {locked ? '🔒 ' : ''}
              {t(`tips:${tip.title}`)}
            </ThemedText>
          </View>
          <ThemedText type="default">
            {t(`tips:${area.descriptionKey}`)}
          </ThemedText>
          {tip.minAge !== undefined && (
            <ThemedText type="caption" style={{ color: colors.textMuted }}>
              {t('tipsList.minimumAge', { age: tip.minAge })}
            </ThemedText>
          )}
        </View>

        {isStarted && (
          <Badge
            style={{ backgroundColor: colors.accentWeak, borderColor: colors.accentMedium }}
          >
            <ThemedText type="caption">
              {tipProgress.xp} XP
            </ThemedText>
          </Badge>
        )}
      </View>

      {/* Progress bar */}
      {isStarted && (
        <ProgressBarWithLabel
          progress={tipProgress.progress}
          label={`${tipProgress.educationXp}/${maxEducationXp} XP`}
          height={6}
          style={styles.progressContainer}
          color={colors.accentDefault}
          unfilledColor={colors.textWeak}
        />
      )}

      {isStarted && (
        <ThemedText type="explainer" style={[styles.xpBreakdownText, { color: colors.textMuted }]}>
          {t('common:dashboard.xpBreakdown', {
            education: tipProgress.educationXp,
            nutrition: tipProgress.nutritionXp,
          })}
        </ThemedText>
      )}

      <ThemedText type="caption" style={[styles.tapHint, { color: colors.accentStrong }]}>
        {isStarted ? t('common:tipCard.continueExploring') : t('common:tipCard.startExploring')}
      </ThemedText>
    </PressableCard>
  );
}

const styles = StyleSheet.create({
  tipSection: {
    marginBottom: 12,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  tipHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  tipHeaderLeft: {
    flex: 1,
    marginRight: 12,
  },
  tipTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  inlineIcon: {
    marginRight: 6,
  },
  fallbackIcon: {
    fontSize: 14,
    marginRight: 6,
  },
  progressContainer: {
    marginTop: 8,
    marginBottom: 4,
  },
  xpBreakdownText: {
    marginBottom: 4,
  },
  tapHint: {
    fontStyle: 'italic',
    fontWeight: '600',
  },
});
