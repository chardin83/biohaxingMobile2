import { BlurTargetView, BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { Tabs } from 'expo-router/js-tabs';
import { useIsFocused, useTheme } from 'expo-router/react-navigation';
import React, { createContext, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ColorValue, Platform, StyleSheet, View, type ViewInstance } from 'react-native';

import { HapticTab } from '@/components/HapticTab';
import JournalHeaderAurora from '@/components/journal/JournalHeaderAurora';
import { NutritionLoggerPlaceholder } from '@/components/journal/NutritionLoggerPlaceholder';
import { PlanOpeningPlaceholder } from '@/components/plan/PlanOpeningPlaceholder';
import { SearchOpeningPlaceholder } from '@/components/search/SearchOpeningPlaceholder';
import { DeferredScreenContent } from '@/components/ui/DeferredScreenContent';
import { IconSymbolName } from '@/components/ui/icon-symbol-map';
import { IconSymbol } from '@/components/ui/IconSymbol';
import TabBarBackground from '@/components/ui/TabBarBackground';
import { supportsAndroidBackdropBlur } from '@/components/ui/tabbarUtils';

import i18n from '../../src/i18n';

type TabIconProps = {
  color: ColorValue;
};

const DashboardTabIcon = ({ color }: TabIconProps) => <IconSymbol size={28} name={'dashboard' as IconSymbolName} color={color} />;
const JournalTabIcon = ({ color }: TabIconProps) => <IconSymbol size={28} name="calendar" color={color} />;
const PlanTabIcon = ({ color }: TabIconProps) => <IconSymbol size={28} name="checklist" color={color} />;
const ChatTabIcon = ({ color }: TabIconProps) => <IconSymbol size={28} name="chat" color={color} />;
const SearchTabIcon = ({ color }: TabIconProps) => <IconSymbol size={28} name="search" color={color} />;
const SettingsTabIcon = ({ color }: TabIconProps) => <IconSymbol size={28} name="ellipsis" color={color} />;

type TabBlurTargetRef = React.RefObject<ViewInstance | null>;
const TabBlurContext = createContext<{
  target: TabBlurTargetRef | undefined;
  setTarget: (target: TabBlurTargetRef) => void;
} | null>(null);

function AndroidTabBlurTarget({ children }: Readonly<{ children: React.ReactNode }>) {
  const isFocused = useIsFocused();
  const target = useRef<ViewInstance>(null);
  const setTarget = useContext(TabBlurContext)?.setTarget;

  useLayoutEffect(() => {
    if (isFocused) setTarget?.(target);
  }, [isFocused, setTarget]);

  return (
    <BlurTargetView ref={target} style={styles.screen}>
      {children}
    </BlurTargetView>
  );
}

function JournalOpeningPlaceholder({ showMealContent }: Readonly<{ showMealContent: boolean }>) {
  const { colors } = useTheme();
  const { colors: gradientColors, locations1, start, end } = colors.gradients.sunrise;
  const [top, middle, bottom] = gradientColors;
  return (
    <LinearGradient colors={[top, middle, bottom]} locations={[locations1[0], locations1[1], locations1[2]]} start={start} end={end} style={styles.screen}>
      <View style={[styles.journalHeaderPlaceholder, { backgroundColor: top }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <JournalHeaderAurora />
        <View style={[styles.journalDatePlaceholder, { backgroundColor: colors.textWeak }]} />
        <View style={styles.journalTabsPlaceholder}>
          {[0, 1, 2, 3].map(tab => (
            <View key={tab} style={[styles.journalTabPlaceholder, { backgroundColor: colors.textWeak }]} />
          ))}
        </View>
      </View>
      {showMealContent && (
        <View style={styles.journalPlaceholder}>
          <NutritionLoggerPlaceholder />
        </View>
      )}
    </LinearGradient>
  );
}

function renderTabScreen({ children, route }: Readonly<{ children: React.ReactNode; route: { name: string; params?: object } }>) {
  const isJournal = route.name === 'journal/index';
  const isSearch = route.name === 'search/index';
  const openTab = route.params && 'openTab' in route.params ? route.params.openTab : undefined;
  let placeholder: React.ReactNode;
  if (isJournal) {
    placeholder = <JournalOpeningPlaceholder showMealContent={!openTab || openTab === 'meal'} />;
  } else if (isSearch) {
    placeholder = <SearchOpeningPlaceholder />;
  } else if (route.name === 'plan/index') {
    placeholder = <PlanOpeningPlaceholder />;
  }
  const content =
    route.name === 'index' || route.name === 'dashboard/index' ? (
      children
    ) : (
      <DeferredScreenContent fullScreen waitForPaint={placeholder !== undefined} placeholder={placeholder}>
        {children}
      </DeferredScreenContent>
    );
  return supportsAndroidBackdropBlur ? <AndroidTabBlurTarget>{content}</AndroidTabBlurTarget> : <>{content}</>;
}

function AndroidTabBarBackground() {
  const { dark } = useTheme();
  const target = useContext(TabBlurContext)?.target;
  return (
    <BlurView
      blurTarget={target}
      blurMethod={target ? 'dimezisBlurViewSdk31Plus' : 'none'}
      tint={dark ? 'dark' : 'light'}
      intensity={55}
      style={StyleSheet.absoluteFill}
    />
  );
}

export default function TabLayout() {
  const { t } = useTranslation();
  const { colors } = useTheme();

  const [ready, setReady] = useState(i18n.isInitialized);
  const [androidBlurTarget, setAndroidBlurTarget] = useState<TabBlurTargetRef>();
  const blurContext = useMemo(() => ({ target: androidBlurTarget, setTarget: setAndroidBlurTarget }), [androidBlurTarget]);

  useEffect(() => {
    if (!i18n.isInitialized) {
      i18n.on('initialized', () => {
        setReady(true);
      });
    }
  }, []);

  if (!ready) return null;

  const tabs = (
    <Tabs
      screenLayout={renderTabScreen}
      // initialRouteName="dashboard" // kan lämnas bort om du vill att dashboard ska vara först
      screenOptions={{
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        headerShown: false,
        tabBarButton: HapticTab,
        tabBarBackground: supportsAndroidBackdropBlur ? AndroidTabBarBackground : TabBarBackground,
        tabBarStyle: Platform.select({
          ios: { position: 'absolute', backgroundColor: 'transparent' },
          android: supportsAndroidBackdropBlur ? { position: 'absolute', backgroundColor: 'transparent' } : { backgroundColor: colors.background },
          default: { backgroundColor: colors.tabBarBackground },
        }),
      }}
    >
      <Tabs.Screen name="index" options={{ href: null }} />
      <Tabs.Screen
        name="dashboard/index"
        options={{
          title: t('layout.dashboard'),
          tabBarIcon: DashboardTabIcon,
        }}
      />
      <Tabs.Screen
        name="journal/index"
        options={{
          title: t('layout.journal'),
          tabBarIcon: JournalTabIcon,
        }}
      />
      <Tabs.Screen
        name="plan/index"
        options={{
          title: t('layout.plan'),
          tabBarIcon: PlanTabIcon,
        }}
      />
      <Tabs.Screen
        name="chat/index"
        options={{
          title: t('layout.coach'),
          tabBarIcon: ChatTabIcon,
        }}
      />
      <Tabs.Screen
        name="search/index"
        options={{
          title: t('layout.search'),
          tabBarIcon: SearchTabIcon,
        }}
      />
      <Tabs.Screen
        name="more/index"
        options={{
          title: t('layout.more'),
          tabBarIcon: SettingsTabIcon,
        }}
      />
    </Tabs>
  );
  return <TabBlurContext.Provider value={blurContext}>{tabs}</TabBlurContext.Provider>;
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  journalPlaceholder: { paddingHorizontal: 20 },
  journalHeaderPlaceholder: { paddingHorizontal: 20, paddingTop: 64, paddingBottom: 16, gap: 20 },
  journalDatePlaceholder: { alignSelf: 'center', width: '45%', height: 18, borderRadius: 9 },
  journalTabsPlaceholder: { flexDirection: 'row', gap: 12 },
  journalTabPlaceholder: { flex: 1, height: 14, borderRadius: 7 },
});
