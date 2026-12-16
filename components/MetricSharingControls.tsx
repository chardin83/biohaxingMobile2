import { useTheme } from 'expo-router/react-navigation';
import { useTranslation } from 'react-i18next';
import { StyleSheet } from 'react-native';

import { Checkbox } from '@/components/ui/inputs/Checkbox';
import type { MetricSharing } from '@/types/aiSharing';

export default function MetricSharingControls({ value, onChange, disabled }: Readonly<{
  value: MetricSharing;
  onChange: (value: MetricSharing) => void;
  disabled: boolean;
}>) {
  const { colors } = useTheme();
  const { t } = useTranslation('common');
  return (
    <>
      {(['metrics', 'lifeStyleLog', 'supplements'] as const).map(field => (
        <Checkbox
          key={field}
          testID={`sharing-${field}`}
          style={[styles.option, { borderColor: colors.border, backgroundColor: colors.secondaryBackground }]}
          checked={value[field]}
          disabled={disabled}
          onPress={() => onChange({ ...value, [field]: !value[field] })}
          label={t(`aiSharing.${field}`)}
          description={t(`aiSharing.${field}Description`)}
        />
      ))}
    </>
  );
}

const styles = StyleSheet.create({
  option: { borderWidth: 1, borderRadius: 16, padding: 16, gap: 8 },
});
