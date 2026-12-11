import { useTheme } from 'expo-router/react-navigation';
import { StyleSheet, View } from 'react-native';

import { DashboardBodyPlaceholder, DashboardHeader, DashboardXPPlaceholder } from '@/components/dashboard/DashboardPlaceholders';
import { DashboardSyncSummary } from '@/components/DashboardSyncSummary';
import Container from '@/components/ui/Container';
import { DeferredScreenContent } from '@/components/ui/DeferredScreenContent';
import { useStorage } from '@/src/context/StorageContext';

function DeferredDashboardContent() {
  const { default: DashboardContent } = require('@/components/dashboard/DashboardContent') as typeof import('@/components/dashboard/DashboardContent');
  return <DashboardContent />;
}

function DeferredDashboardExperience() {
  const { DashboardExperience } = require('@/components/dashboard/DashboardContent') as typeof import('@/components/dashboard/DashboardContent');
  return <DashboardExperience />;
}

export default function DashboardScreen() {
  const { myLevel } = useStorage();
  const { colors } = useTheme();

  return (
    <Container
      background="gradient"
      gradientKey="sunrise"
      gradientLocations={colors.gradients?.sunrise?.locations3 as any}
      centerContent
      syncWearableOnRefresh
      showWearableRefreshIndicator={false}
    >
      <DashboardHeader level={myLevel} />
      <View style={styles.fullWidth}>
        <DeferredScreenContent waitForPaint placeholder={<DashboardXPPlaceholder />}>
          <DeferredDashboardExperience />
        </DeferredScreenContent>
      </View>
      <DashboardSyncSummary />
      <View style={styles.fullWidth}>
        <DeferredScreenContent waitForPaint placeholder={<DashboardBodyPlaceholder />}>
          <DeferredDashboardContent />
        </DeferredScreenContent>
      </View>
    </Container>
  );
}

const styles = StyleSheet.create({ fullWidth: { width: '100%' } });
