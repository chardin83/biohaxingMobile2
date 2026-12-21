import { useTheme } from 'expo-router/react-navigation';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { type ImageStyle, Platform, ScrollView, StyleSheet, type ViewStyle } from 'react-native';
import DropDownPicker from 'react-native-dropdown-picker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedModal } from '@/components/ThemedModal';
import { ThemedText } from '@/components/ThemedText';
import DiscreetButton from '@/components/ui/DiscreetButton';
import { DateTimeInput } from '@/components/ui/inputs/DateTimeInput';
import RadioButton from '@/components/ui/inputs/RadioButton';
import PremiumBottomSheet, { type PremiumBottomSheetRef } from '@/components/ui/PremiumBottomSheet';
import { PREMIUM } from '@/constants/Premium';
import { type MetricId, metrics } from '@/locales/metrics';
import { fromDateKey, toDateKey } from '@/utils/dateUtils';
import { type ComparisonChoice, comparisonRange, periodChoices, shiftDay } from '@/utils/metricComparison';

type Props = {
  metricId: MetricId;
  days: number;
  end: string;
  choice: ComparisonChoice;
  onChange: (choice: ComparisonChoice) => void;
};

export default function MetricComparisonLink({ metricId, days, end, choice, onChange }: Readonly<Props>) {
  const { colors } = useTheme();
  const { t } = useTranslation('metrics');
  const { top } = useSafeAreaInsets();
  const premium = React.useRef<PremiumBottomSheetRef>(null);
  const [visible, setVisible] = React.useState(false);
  const [open, setOpen] = React.useState(false);
  const [draft, setDraft] = React.useState<ComparisonChoice>(choice);
  const [start, setStart] = React.useState('');
  const range = comparisonRange(draft, end, days);
  const maxStart = shiftDay(toDateKey(new Date()), 1 - days);
  const selected = draft.mode === 'metric' ? draft.id : null;
  const title = t('comparison.title');
  const close = () => {
    setOpen(false);
    setVisible(false);
  };
  const show = () => {
    if (!PREMIUM) return premium.current?.present();
    setDraft(choice);
    setStart(choice.mode === 'custom' ? choice.start : shiftDay(end, 1 - 2 * days));
    setVisible(true);
  };

  return (
    <>
      <DiscreetButton title={title} accessibilityRole="link" icon="chart" rightIcon="crown"
        rightIconColor={colors.premium} color={choice.mode === 'none' ? colors.textMuted : colors.primary} onPress={show} />
      {!PREMIUM && <PremiumBottomSheet ref={premium} />}
      {visible && (
        <ThemedModal visible title={title} onClose={close} okLabel={t('comparison.apply')}
          onSaveDisabled={draft.mode === 'custom' && draft.start > maxStart}
          onSave={() => { onChange(draft); close(); }}>
          <ScrollView style={styles.options} keyboardShouldPersistTaps="handled">
            <RadioButton selected={draft.mode === 'none'} indicatorPosition="left" onPress={() => setDraft({ mode: 'none' })}>
              <ThemedText>{t('trendChart.noComparison')}</ThemedText>
            </RadioButton>
            <ThemedText type="defaultSemiBold" style={styles.heading}>{t('comparison.periods')}</ThemedText>
            {periodChoices.map(mode => (
              <RadioButton key={mode} selected={draft.mode === mode} indicatorPosition="left"
                onPress={() => setDraft({ mode, start })}>
                <ThemedText>{t(`comparison.${mode}`)}</ThemedText>
              </RadioButton>
            ))}
            {draft.mode === 'custom' && (
              <DateTimeInput value={fromDateKey(start)} showDate showTime={false} buttonIcon="calendar"
                dateLabel={t('comparison.start')} maxDate={fromDateKey(maxStart)} onChange={date => {
                  const value = toDateKey(date);
                  setStart(value);
                  setDraft({ mode: 'custom', start: value });
                }} />
            )}
            {range && <ThemedText type="caption">{range.from} – {range.to} · {t('aiAnalysis.periodDays', { count: days })}</ThemedText>}
            <ThemedText type="defaultSemiBold" style={styles.heading}>{t('trendChart.compareMetrics')}</ThemedText>
            <DropDownPicker<MetricId>
              open={open} setOpen={setOpen} value={selected}
              setValue={update => {
                const id = typeof update === 'function' ? update(selected) : update;
                if (id) setDraft({ mode: 'metric', id });
              }}
              placeholder={t('comparison.other')}
              items={(Object.keys(metrics) as MetricId[]).filter(id => id !== metricId).map(id => ({
                label: t(metrics[id].nameKey, { defaultValue: id }), value: id,
              }))}
              listMode="MODAL" dropDownDirection="BOTTOM" modalProps={{ statusBarTranslucent: Platform.OS === 'android' }}
              searchable searchPlaceholder={t('trendChart.compareMetrics')}
              style={{ backgroundColor: colors.cardBackground, borderColor: colors.borderLight }}
              textStyle={{ color: colors.text }}
              arrowIconStyle={{ tintColor: colors.text } as ImageStyle & ViewStyle}
              closeIconStyle={{ tintColor: colors.text } as ImageStyle & ViewStyle}
              modalContentContainerStyle={{ backgroundColor: colors.background }}
              closeIconContainerStyle={styles.closeButton}
              searchContainerStyle={{ borderBottomColor: colors.borderLight, paddingTop: Platform.OS === 'android' ? top + 8 : 8 }}
              searchTextInputStyle={{ color: colors.text, borderColor: colors.borderLight }}
            />
          </ScrollView>
        </ThemedModal>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  options: { width: '100%', flexGrow: 0 },
  heading: { marginTop: 12, marginBottom: 6 },
  closeButton: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
});
