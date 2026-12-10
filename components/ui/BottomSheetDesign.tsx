import { BottomSheetHandle } from '@gorhom/bottom-sheet';
import { useTheme } from 'expo-router/react-navigation';
import React, { useCallback, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

export function useBottomSheetDesign() {
  const { colors: { background, borderLight, textMuted } } = useTheme();
  const backgroundStyle = useMemo(
    () => ({
      backgroundColor: background,
      borderTopLeftRadius: 16,
      borderTopRightRadius: 16,
    }),
    [background]
  );

  const handleComponent = useCallback((props: React.ComponentProps<typeof BottomSheetHandle>) => {
    return (
      <BottomSheetHandle
        {...props}
        style={[
          props.style,
          styles.handle,
          {
            backgroundColor: background,
            borderTopColor: borderLight,
          },
        ]}
        indicatorStyle={[props.indicatorStyle, styles.handleIndicator, { backgroundColor: textMuted }]}
      >
        <View pointerEvents="none" style={[styles.handleNotch, { backgroundColor: background, borderColor: borderLight }]} />
      </BottomSheetHandle>
    );
  }, [background, borderLight, textMuted]);

  return {
    backgroundStyle,
    handleComponent,
  };
}

const styles = StyleSheet.create({
  handle: {
    backgroundColor: 'transparent',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    borderTopWidth: 1,
    height: 22,
  },
  handleNotch: {
    position: 'absolute',
    top: -10,
    alignSelf: 'center',
    width: 72,
    height: 10,
    borderWidth: 1,
    borderBottomWidth: 0,
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
  },
  handleIndicator: {
    width: 34,
    height: 4,
    borderRadius: 2,
    marginTop: 6,
  },
});
