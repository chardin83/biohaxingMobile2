import 'react-native-reanimated';

import { BottomSheetModalProvider } from '@gorhom/bottom-sheet';
import { BlurTargetView } from 'expo-blur';
import { useFonts } from 'expo-font';
import { Stack, usePathname } from 'expo-router';
import { ThemeProvider } from 'expo-router/react-navigation';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { setBackgroundColorAsync } from 'expo-system-ui';
import { t } from 'i18next';
import React, { useEffect, useRef } from 'react';
import { Platform, useColorScheme,View, type ViewInstance } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { PaperProvider } from 'react-native-paper';
import { MenuProvider } from 'react-native-popup-menu';

import GlobalLevelUpModal from '@/components/GlobalLevelUpModal';
import { MusicProvider } from '@/components/MusicContext';
import Sparks from '@/components/Sparks';
import { SparksProvider, useSparks } from '@/components/SparksContext';
import { supportsAndroidBackdropBlur } from '@/components/ui/tabbarUtils';
import { logAsyncStorage } from '@/debugging/logAsyncStorage';
import { resetDevelopmentData } from '@/debugging/resetDevelopmentData';
import { WearableProvider } from '@/wearables/wearableProvider';
import { WearableStorageSync } from '@/wearables/WearableStorageSync';

// ThemeProvider value computed below (reads stored preferred theme)
import { SessionProvider } from '../src/context/SessionStorage';
import { StorageProvider, useStorage } from '../src/context/StorageContext';
import { getStoredPreferredTheme, subscribe, type ThemeChoice } from '../src/context/themeEvents';
import { MyDarkTheme, MyLightTheme } from '../src/theme/AppTheme';
// Themes are provided by AppThemeProvider
import { globalStyles } from '../src/theme/globalStyles';

SplashScreen.preventAutoHideAsync().catch(() => undefined);

function SparksOverlay() {
  const { showSparks } = useSparks();
  return showSparks ? <Sparks /> : null;
}

function NativeSplashHandoff({ ready, backgroundColor }: Readonly<{ ready: boolean; backgroundColor: string }>) {
  const { isInitialized } = useStorage();
  const pathname = usePathname();
  const hasHiddenSplash = useRef(false);

  useEffect(() => {
    if (hasHiddenSplash.current || !ready || !isInitialized || pathname === '/') return;
    let active = true;
    let hideFrame: number | undefined;
    let backgroundFrame: number | undefined;

    const applyBackground = () => {
      setBackgroundColorAsync(backgroundColor).catch(() => undefined);
    };

    const hideSplash = async () => {
      hasHiddenSplash.current = true;
      await SplashScreen.hideAsync().catch(() => undefined);
      if (active && Platform.OS === 'android') {
        backgroundFrame = requestAnimationFrame(applyBackground);
      }
    };

    const layoutFrame = requestAnimationFrame(() => {
      hideFrame = requestAnimationFrame(() => {
        hideSplash().catch(() => undefined);
      });
    });
    return () => {
      active = false;
      cancelAnimationFrame(layoutFrame);
      if (hideFrame !== undefined) cancelAnimationFrame(hideFrame);
      if (backgroundFrame !== undefined) cancelAnimationFrame(backgroundFrame);
    };
  }, [backgroundColor, isInitialized, pathname, ready]);

  return null;
}

export default function RootLayout() {
  const androidBlurTarget = useRef<ViewInstance>(null);
  const ScreenBackdrop = supportsAndroidBackdropBlur ? BlurTargetView : View;
  const [loaded, fontError] = useFonts({
    SpaceMono: require('../assets/fonts/SpaceMono-Regular.ttf'),
  });

  const colorScheme = useColorScheme();
  const [preferredTheme, setPreferredTheme] = React.useState<ThemeChoice | null>();
  const [rootLaidOut, setRootLaidOut] = React.useState(false);

  useEffect(() => {
    let mounted = true;
    (async () => {
      const stored = await getStoredPreferredTheme();
      if (mounted) setPreferredTheme(stored);
    })().catch(() => undefined);

    const unsub = subscribe(s => setPreferredTheme(s));
    return () => {
      mounted = false;
      unsub();
    };
  }, []);

  let theme = colorScheme === 'dark' ? MyDarkTheme : MyLightTheme;
  if (preferredTheme === 'light') {
    theme = MyLightTheme;
  } else if (preferredTheme === 'dark') {
    theme = MyDarkTheme;
  }

  useEffect(() => {
    if (loaded && __DEV__) {
      resetDevelopmentData()
        .then(() => logAsyncStorage())
        .catch(error => console.error('Utvecklingsrensning eller lagringsloggning misslyckades', error));
    }
  }, [loaded]);

  if (!loaded && !fontError) return null;

  const startupBackground = theme.colors.gradients.sunrise.colors[0];
  return (
    <GestureHandlerRootView style={[globalStyles.flex1, { backgroundColor: startupBackground }]} onLayout={() => setRootLaidOut(true)}>
      <ThemeProvider value={theme}>
        <SparksProvider>
          <MusicProvider>
            <WearableProvider>
              <SessionProvider>
                <StorageProvider>
                  <NativeSplashHandoff ready={rootLaidOut && preferredTheme !== undefined} backgroundColor={startupBackground} />
                  <WearableStorageSync />
                  <PaperProvider>
                    <MenuProvider>
                      <BottomSheetModalProvider>
                        <GlobalLevelUpModal androidBlurTarget={supportsAndroidBackdropBlur ? androidBlurTarget : undefined} />
                        <ScreenBackdrop ref={androidBlurTarget} style={globalStyles.flex1}>
                          <Stack
                            screenOptions={{
                              orientation: 'portrait_up',
                              headerShown: false,
                              contentStyle: { backgroundColor: startupBackground },
                              headerTransparent: true,
                              headerStyle: {
                                backgroundColor: 'transparent',
                              },
                              headerTintColor: theme.colors.textWhite,
                              headerTitleStyle: {
                                fontWeight: 'bold',
                              },
                            }}
                          >
                            <Stack.Screen
                              name="(tabs)"
                              options={{
                                headerShown: false,
                                title: '',
                                headerBackTitle: t('back'),
                              }}
                            />

                            <Stack.Screen
                              name="(manage)"
                              options={{
                                headerShown: false,
                                title: '',
                                headerBackTitle: t('back'),
                              }}
                            />

                            <Stack.Screen
                              name="(onboarding)/onboardingwelcome"
                              options={{
                                headerShown: false,
                                title: '',
                                headerBackTitle: t('back'),
                              }}
                            />
                            <Stack.Screen
                              name="(onboarding)/onboardingsupplements"
                              options={{
                                headerShown: false,
                                title: '',
                              }}
                            />
                            <Stack.Screen name="(onboarding)/onboardingplan" options={{ headerShown: false, title: '' }} />
                            <Stack.Screen
                              name="(onboarding)/onboardingareas"
                              options={{
                                headerShown: false,
                                title: '',
                              }}
                            />
                            <Stack.Screen name="(stack)/metrics/[metricId]" options={{ orientation: 'default' }} />
                            <Stack.Screen name="(stack)/plan/[tipId]/metric/[metricId]" options={{ orientation: 'default' }} />
                          </Stack>
                        </ScreenBackdrop>
                        <StatusBar style="auto" />
                      </BottomSheetModalProvider>
                    </MenuProvider>
                  </PaperProvider>
                </StorageProvider>
              </SessionProvider>
            </WearableProvider>
          </MusicProvider>
          <SparksOverlay />
        </SparksProvider>
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}
