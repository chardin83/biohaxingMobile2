import { useTheme } from 'expo-router/react-navigation';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';

import { Supplement } from '@/src/domain/Supplement';
import { SupplementTime } from '@/src/domain/SupplementTime';
import { globalStyles } from '@/src/theme/globalStyles';

import { Collapsible } from './Collapsible';
import SupplementItem from './SupplementItem';
import { Card } from './ui/Card';

interface SelectedSupplementsListProps {
  supplements: SupplementTime[];
  deleteSupplement: (supplement: string, time: string) => void;
  editSupplement: (supplement: string, time: string) => void;
}

const SelectedSupplementsList: React.FC<SelectedSupplementsListProps> = ({
  supplements,
  deleteSupplement,
  editSupplement,
}) => {
  const { t } = useTranslation();
  const { colors } = useTheme();

  const supplementCount = supplements.length;
  return (
    <Card style={{ borderRadius: globalStyles.borders.borderRadius }}>
      <Collapsible
        title={t('selectedSupplementList.choosenFor') + ` (${supplementCount})`}
        initialCollapsed
      >
        <View style={styles.selectedItemsContainer}>

          {Object.entries(
            supplements.reduce((grouped: Record<string, Supplement[]>, supplement) => {
              const { time } = supplement;
              if (!grouped[time]) {
                grouped[time] = [];
              }
              grouped[time].push(supplement);
              return grouped;
            }, {})
          )
            // Sort times in ascending order
            .sort(([timeA], [timeB]) => {
              const [hoursA, minutesA] = timeA.split(':').map(Number);
              const [hoursB, minutesB] = timeB.split(':').map(Number);
              return hoursA - hoursB || minutesA - minutesB;
            })
            .map(([time, supplementNames]) => (
              <View key={time} style={globalStyles.marginTop16}>
                <Text style={[styles.timeLabel, { color: colors.primary }]}>{time}:</Text>
                {supplementNames.map(supplement => (
                  <SupplementItem
                    key={`${time}-${supplement.name}`}
                    planName={`${time}`}
                    supplement={supplement}
                    onRemoveSupplement={deleteSupplement}
                    onEditSupplement={editSupplement}
                  />
                ))}
              </View>
            ))}
        </View>
      </Collapsible></Card>
  );
};

const styles = StyleSheet.create({
  selectedItemsContainer: {
    marginHorizontal: 0,
    marginBottom: 10,
  },
  subLabel: {
    fontSize: 14,
    marginTop: 20,
    marginBottom: 10,
    fontWeight: 'bold',
  },
  timeLabel: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 10,
  },
});

export default SelectedSupplementsList;
