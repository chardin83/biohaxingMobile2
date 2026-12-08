import type { AppTheme } from "./src/theme/AppTheme"; // <-- justera sökväg

declare module "@react-navigation/native" {
  export function useTheme(): AppTheme;
}