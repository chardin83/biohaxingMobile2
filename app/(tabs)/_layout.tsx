import { useTheme } from '@react-navigation/native';
import { BlurView } from 'expo-blur';
import { Tabs } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform, StyleSheet } from 'react-native';

import { HapticTab } from '@/components/HapticTab';
import { IconSymbolName } from '@/components/ui/icon-symbol-map';
import { IconSymbol } from '@/components/ui/IconSymbol';
import TabBarBackground from '@/components/ui/TabBarBackground';
import { supportsAndroidBackdropBlur } from '@/components/ui/tabbarUtils';

import i18n from '../../src/i18n';

type TabIconProps = {
  color: string;
};

const DashboardTabIcon = ({ color }: TabIconProps) => <IconSymbol size={28} name={'dashboard' as IconSymbolName} color={color} />;
const JournalTabIcon = ({ color }: TabIconProps) => <IconSymbol size={28} name="calendar" color={color} />;
const PlanTabIcon = ({ color }: TabIconProps) => <IconSymbol size={28} name="checklist" color={color} />;
const ChatTabIcon = ({ color }: TabIconProps) => <IconSymbol size={28} name="chat" color={color} />;
const SearchTabIcon = ({ color }: TabIconProps) => <IconSymbol size={28} name="search" color={color} />;
const SettingsTabIcon = ({ color }: TabIconProps) => <IconSymbol size={28} name="ellipsis" color={color} />;

function AndroidTabBarBackground() {
  const { dark } = useTheme();
  return <BlurView experimentalBlurMethod="dimezisBlurView" tint={dark ? 'dark' : 'light'} intensity={55} style={StyleSheet.absoluteFill} />;
}

export default function TabLayout() {
  const { t } = useTranslation();
  const { colors } = useTheme();

  const [ready, setReady] = useState(i18n.isInitialized);

  useEffect(() => {
    if (!i18n.isInitialized) {
      i18n.on('initialized', () => {
        setReady(true);
      });
    }
  }, []);

  if (!ready) return null;

  return (
    <Tabs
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
      <Tabs.Screen name="dashboard/area/[areaId]" options={{ href: null }} />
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
      <Tabs.Screen name="plan/create" options={{ href: null }} />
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
}
