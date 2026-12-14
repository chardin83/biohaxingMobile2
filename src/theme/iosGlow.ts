import { processColor, type ViewStyle } from 'react-native';

// A box shadow follows the rounded bounds even when the view is translucent.
export function iosGlow(color: string, opacity: number, radius: number, offsetY = 0): ViewStyle {
  const argb = processColor(color);
  if (typeof argb !== 'number') return {};

  // iOS processColor returns AARRGGBB. React Native accepts #RRGGBBAA.
  const hex = argb.toString(16).padStart(8, '0');
  const alpha = Math.round(Number.parseInt(hex.slice(0, 2), 16) * opacity);
  const tint = `#${hex.slice(2)}${alpha.toString(16).padStart(2, '0')}`;
  return { boxShadow: [{ offsetX: 0, offsetY, blurRadius: radius * 2, color: tint }] };
}
