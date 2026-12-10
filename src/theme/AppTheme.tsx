import { DefaultTheme, type Theme } from 'expo-router/react-navigation';

import { Colors } from './Colors';

export const MyLightTheme = {
  dark: false,
  colors: Colors.light,
  fonts: DefaultTheme.fonts,
} satisfies Theme;

export const MyDarkTheme = {
  dark: true,
  colors: Colors.dark,
  fonts: DefaultTheme.fonts,
} satisfies Theme;

export type AppTheme = typeof MyLightTheme | typeof MyDarkTheme;
