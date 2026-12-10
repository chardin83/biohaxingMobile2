import type { AppTheme } from "./src/theme/AppTheme"; // <-- justera sökväg

declare module "expo-router/react-navigation" {
  export function useTheme(): AppTheme;
}