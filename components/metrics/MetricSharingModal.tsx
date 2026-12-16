import React from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet } from 'react-native';

import MetricSharingControls from '@/components/MetricSharingControls';
import { ThemedModal } from '@/components/ThemedModal';
import { ThemedText } from '@/components/ThemedText';
import { useStorage } from '@/src/context/StorageContext';
import type { MetricSharing } from '@/types/aiSharing';

export default function MetricSharingModal({ onClose, onConfirm }: Readonly<{
  onClose: () => void;
  onConfirm: (sharing: MetricSharing) => void;
}>) {
  const { t } = useTranslation();
  const { metricSharing, setMetricSharing } = useStorage();
  const [draft, setDraft] = React.useState(metricSharing);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState(false);
  const active = React.useRef(true);
  React.useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
    };
  }, []);

  const confirm = async () => {
    if (!draft.metrics || saving) return;
    setSaving(true);
    try {
      await setMetricSharing(draft);
    } catch {
      setError(true);
      setSaving(false);
      return;
    }
    if (active.current) onConfirm(draft);
  };

  return (
    <ThemedModal
      visible
      title={t('common:aiSharing.title')}
      onClose={() => {
        active.current = false;
        onClose();
      }}
      onSave={confirm}
      onSaveDisabled={saving || !draft.metrics}
      okLabel={t('metrics:aiAnalysis.analyze')}
    >
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        <MetricSharingControls value={draft} onChange={setDraft} disabled={saving} />
        <ThemedText type="caption">{t('common:aiSharing.changeLater')}</ThemedText>
        {error && <ThemedText type="error" accessibilityRole="alert">{t('common:aiSharing.saveError')}</ThemedText>}
      </ScrollView>
    </ThemedModal>
  );
}

const styles = StyleSheet.create({ scroll: { width: '100%', flexGrow: 0 }, content: { gap: 16, paddingBottom: 16 } });
