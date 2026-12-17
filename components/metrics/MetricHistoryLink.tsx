import { useRouter } from 'expo-router';
import { useTheme } from 'expo-router/react-navigation';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, View } from 'react-native';

import { ThemedModal } from '@/components/ThemedModal';
import { ThemedText } from '@/components/ThemedText';
import DiscreetButton from '@/components/ui/DiscreetButton';
import { Checkbox } from '@/components/ui/inputs/Checkbox';
import RadioButton from '@/components/ui/inputs/RadioButton';
import Notice from '@/components/ui/Notice';
import PremiumBottomSheet, { type PremiumBottomSheetRef } from '@/components/ui/PremiumBottomSheet';
import { PREMIUM } from '@/constants/Premium';
import { type MetricId, metrics } from '@/locales/metrics';
import { oldestMetricDay } from '@/src/context/storage/metrics/olderMetricEntries';
import { useStorage } from '@/src/context/StorageContext';
import { fetchMetricHistory, fetchSleepUpdates, type HistoryPeriod, historyPeriods, supportsMetricHistory } from '@/wearables/metricHistory';
import { useWearable } from '@/wearables/wearableProvider';

type Props = { metricId: MetricId; metricName: string };
type Result = 'done' | 'empty' | 'updated' | 'noUpdates' | 'error' | 'connect';

export default function MetricHistoryLink({ metricId, metricName }: Readonly<Props>) {
  const { colors } = useTheme();
  const { t } = useTranslation('metrics');
  const router = useRouter();
  const premium = React.useRef<PremiumBottomSheetRef>(null);
  const { adapter, isSyncing, beginSync, finishSync } = useWearable();
  const { metricEntries, addOlderMetricEntries, updateExistingSleep, isReadyForHealthSync, healthSyncEnabled } = useStorage();
  const [visible, setVisible] = React.useState(false);
  const [period, setPeriod] = React.useState<HistoryPeriod>('days90');
  const [recalculate, setRecalculate] = React.useState(false);
  const isSleep = metrics[metricId].group === 'sleep';
  const updating = isSleep && recalculate;
  const [busy, setBusy] = React.useState(false);
  const [result, setResult] = React.useState<Result>();
  if (!supportsMetricHistory(metricId, adapter.source)) return null;

  const oldest = oldestMetricDay(metricEntries, metricId);
  const fetchHistory = async () => {
    if (!PREMIUM || busy || !isReadyForHealthSync) return;
    if (adapter.source === 'none' || (adapter.source === 'healthconnect' && !healthSyncEnabled)) {
      setResult('connect');
      return;
    }
    if (!beginSync()) return;
    setBusy(true);
    setResult(undefined);
    try {
      await adapter.requestHistoryAccess?.();
      if (updating) {
        const entries = await fetchSleepUpdates(adapter, period, metricEntries);
        if (entries.length) updateExistingSleep(entries);
        setResult(entries.length ? 'updated' : 'noUpdates');
      } else {
        const entries = await fetchMetricHistory(adapter, metricId, period, metricEntries);
        if (entries.length) addOlderMetricEntries(entries, metricId);
        setResult(entries.length ? 'done' : 'empty');
      }
      setVisible(false);
    } catch {
      setResult('error');
    } finally {
      finishSync();
      setBusy(false);
    }
  };

  const action = updating ? t('history.recalculate') : t('history.fetch');
  const title = t('history.title');
  return (
    <View style={styles.link}>
      <DiscreetButton
        title={title}
        accessibilityRole="link"
        icon="history"
        rightIcon="crown"
        rightIconColor={colors.premium}
        color={colors.textMuted}
        onPress={() => {
          if (!PREMIUM) return premium.current?.present();
          setResult(undefined);
          setRecalculate(false);
          setVisible(true);
        }}
      />
      {!PREMIUM && <PremiumBottomSheet ref={premium} />}
      {!visible && result && <ThemedText accessibilityLiveRegion="polite" type="caption">{t(`history.${result}`)}</ThemedText>}
      {visible && (
        <ThemedModal
          visible
          title={title}
          onClose={() => {
            if (busy) return;
            setVisible(false);
            setResult(undefined);
          }}
          showCancelButton={!busy}
          onSave={fetchHistory}
          okLabel={busy ? t('history.loading') : action}
          onSaveDisabled={busy || isSyncing || !isReadyForHealthSync}
        >
          <ScrollView style={styles.options}>
            {historyPeriods.map(value => (
              <RadioButton
                key={value}
                selected={period === value}
                disabled={busy}
                onPress={() => setPeriod(value)}
                accessibilityLabel={t(`history.${value}`)}
                indicatorPosition="left"
              >
                <ThemedText>{t(`history.${value}`)}</ThemedText>
              </RadioButton>
            ))}
            {isSleep && (
              <Checkbox checked={updating} disabled={busy} label={t('history.recalculateSleep')}
                onPress={() => setRecalculate(value => !value)} />
            )}
            {updating ? (
              <Notice variant="info" message={t('history.recalculateInfo')} />
            ) : (
              <Notice variant="info" message={isSleep ? t('history.allSleep') : t('history.onlyMetric', { metric: metricName })} />
            )}
            {!updating && oldest && <ThemedText type="caption">{t('history.before', { date: oldest })}</ThemedText>}
            {result === 'error' && <ThemedText accessibilityRole="alert" type="error">{t('history.error')}</ThemedText>}
            {result === 'connect' && (
              <DiscreetButton title={t('history.connect')} onPress={() => {
                setVisible(false);
                setResult(undefined);
                router.push('/(stack)/settings/health-sync');
              }} />
            )}
          </ScrollView>
        </ThemedModal>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  link: { alignItems: 'flex-end' },
  options: { width: '100%', flexGrow: 0 },
});
