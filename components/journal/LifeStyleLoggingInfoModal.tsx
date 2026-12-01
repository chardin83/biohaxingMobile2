import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import {
  getLifeStyleLoggingInfoHidden,
  hideLifeStyleLoggingInfo,
  type LifeStyleLoggingInfoKind,
} from '@/app/context/storage/app/appStorage';
import { useStorage } from '@/app/context/StorageContext';
import { lifeStyleChartColors } from '@/app/theme/Colors';
import { ThemedModal } from '@/components/ThemedModal';
import { ThemedText } from '@/components/ThemedText';
import DiscreetButton from '@/components/ui/DiscreetButton';
import { Checkbox } from '@/components/ui/inputs/Checkbox';
import { DEFAULT_BEDTIME } from '@/utils/sleepTimeUtils';

export default function LifeStyleLoggingInfoModal({ requestKey, kind }: Readonly<{ requestKey: number; kind: LifeStyleLoggingInfoKind }>) {
  const prefix = `${kind}LoggingInfo`;
  const { t } = useTranslation('journal');
  const router = useRouter();
  const { userProfile } = useStorage();
  const [visible, setVisible] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const [dontShowAgain, setDontShowAgain] = useState(false);

  useEffect(() => {
    if (!requestKey) return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    getLifeStyleLoggingInfoHidden(kind)
      .then(hidden => {
        if (hidden || cancelled) return;
        // Let the entry sheet or analysis review finish closing first.
        timer = setTimeout(() => setVisible(true), 350);
      })
      .catch(console.error);
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [requestKey, kind]);

  const close = () => {
    setVisible(false);
    setDontShowAgain(false);
    setSaveError(false);
  };

  const acknowledge = async () => {
    if (saving) return;
    if (!dontShowAgain) {
      close();
      return;
    }
    setSaving(true);
    setSaveError(false);
    try {
      await hideLifeStyleLoggingInfo(kind);
      close();
    } catch {
      setSaveError(true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <ThemedModal
      visible={visible}
      title={t(`${prefix}.title`)}
      iconName="book"
      iconColor={lifeStyleChartColors.marker}
      showCancelButton={false}
      onClose={() => {
        if (!saving) close();
      }}
      onSave={acknowledge}
      onSaveDisabled={saving}
      okLabel={t(`${prefix}.understood`)}
    >
      <View style={styles.content}>
        <ThemedText>{t(`${prefix}.description`)}</ThemedText>
        {(kind === 'alcohol' || kind === 'caffeine') && (
          <View style={styles.section}>
            <ThemedText type="defaultSemiBold">{t(`common:lifeStyle.items.${kind}.name`)}</ThemedText>
            <ThemedText type="caption">{t(`${prefix}.intake`)}</ThemedText>
          </View>
        )}
        <View style={styles.section}>
          <ThemedText type="defaultSemiBold">{t(`common:lifeStyle.items.${kind}BeforeSleep.name`)}</ThemedText>
          <ThemedText type="caption">{t(`${prefix}.beforeSleep`, { bedtime: userProfile.bedtime ?? DEFAULT_BEDTIME })}</ThemedText>
        </View>
        <ThemedText type="caption">{t(`${prefix}.updates`)}</ThemedText>
        <View style={styles.link}>
          <View style={styles.bedtimeDetails}>
            <ThemedText type="caption">{t('common:privacy.person.bedtime')}</ThemedText>
            <ThemedText type="defaultSemiBold">{userProfile.bedtime ?? DEFAULT_BEDTIME}</ThemedText>
          </View>
          <DiscreetButton
            title={t(`${prefix}.changeBedtime`)}
            accessibilityRole="link"
            icon="clock"
            rightIcon="chevron.right"
            disabled={saving}
            onPress={() => {
              close();
              router.push({ pathname: '/(stack)/settings/person', params: { focus: 'bedtime' } });
            }}
          />
        </View>
        {saveError && <ThemedText type="error">{t(`${prefix}.saveError`)}</ThemedText>}
        <Checkbox
          label={t('lifeStyleLoggingInfo.dontShowAgain')}
          checked={dontShowAgain}
          disabled={saving}
          onPress={() => setDontShowAgain(current => !current)}
        />
      </View>
    </ThemedModal>
  );
}

const styles = StyleSheet.create({
  content: { width: '100%', gap: 14 },
  section: { gap: 4, padding: 12, borderRadius: 10, borderWidth: 1, borderColor: 'rgba(175, 162, 255, 0.2)', backgroundColor: 'rgba(175, 162, 255, 0.06)' },
  link: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' },
  bedtimeDetails: { gap: 2 },
});
