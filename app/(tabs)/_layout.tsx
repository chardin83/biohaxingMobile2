import { useIsFocused, useTheme } from 'expo-router/react-navigation';
import { BlurTargetView, BlurView } from 'expo-blur';
import { Tabs } from 'expo-router/js-tabs';
import React, { createContext, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ColorValue, Platform, StyleSheet, View } from 'react-native';

import { HapticTab } from '@/components/HapticTab';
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

type TabBlurTargetRef = React.RefObject<View | null>;
const TabBlurContext = createContext<{
  target: TabBlurTargetRef | undefined;
  setTarget: (target: TabBlurTargetRef) => void;
} | null>(null);

function AndroidTabBlurTarget({ children }: Readonly<{ children: React.ReactNode }>) {
  const isFocused = useIsFocused();
  const target = useRef<View>(null);
  const setTarget = useContext(TabBlurContext)?.setTarget;

  useLayoutEffect(() => {
    if (isFocused) setTarget?.(target);
  }, [isFocused, setTarget]);

  return <BlurTargetView ref={target} style={styles.screen}>{children}</BlurTargetView>;
}

function renderAndroidTabScreen({ children }: Readonly<{ children: React.ReactNode }>) {
  return <AndroidTabBlurTarget>{children}</AndroidTabBlurTarget>;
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
      screenLayout={supportsAndroidBackdropBlur ? renderAndroidTabScreen : undefined}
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
});
