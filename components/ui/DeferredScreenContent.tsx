import { useTheme } from 'expo-router/react-navigation';
import { type ReactNode, startTransition, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

export function DeferredScreenContent({
  children,
  placeholder,
  fullScreen = false,
  defer = true,
  waitForPaint = false,
}: Readonly<{ children: ReactNode; placeholder?: ReactNode; fullScreen?: boolean; defer?: boolean; waitForPaint?: boolean }>) {
  const { colors } = useTheme();
  const [hasMountedContent, setHasMountedContent] = useState(!defer);
  const pending = defer && !hasMountedContent;

  useEffect(() => {
    const mountContent = () => startTransition(() => setHasMountedContent(true));
    if (!waitForPaint) {
      mountContent();
      return;
    }

    // Keep an animation frame available for the placeholder before rendering the content.
    let contentFrame: number | undefined;
    const placeholderFrame = requestAnimationFrame(() => {
      contentFrame = requestAnimationFrame(mountContent);
    });
    return () => {
      cancelAnimationFrame(placeholderFrame);
      if (contentFrame !== undefined) cancelAnimationFrame(contentFrame);
    };
  }, [waitForPaint]);

  return (
    <View style={fullScreen ? [styles.fullScreen, { backgroundColor: colors.background }] : pending && !placeholder && styles.pendingBody}>
      {pending ? placeholder : children}
    </View>
  );
}

const styles = StyleSheet.create({
  fullScreen: { flex: 1 },
  pendingBody: { minHeight: 120 },
});
