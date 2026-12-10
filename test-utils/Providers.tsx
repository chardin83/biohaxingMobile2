import { DefaultTheme,ThemeProvider } from 'expo-router/react-navigation';
import React from 'react';
import { MenuProvider } from 'react-native-popup-menu';

import { StorageProvider } from '@/src/context/StorageContext';
import { MockAdapter } from '@/wearables/mockAdapter';
import { WearableProvider } from '@/wearables/wearableProvider';

export const AllProviders = ({ children }: Readonly<{ children: React.ReactNode }>) => (
  <ThemeProvider value={DefaultTheme}>
    <MenuProvider>
      <WearableProvider initialAdapter={new MockAdapter()}>
        <StorageProvider>
          {children}
        </StorageProvider>
      </WearableProvider>
    </MenuProvider>
  </ThemeProvider>
);