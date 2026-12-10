import { MaterialCommunityIcons } from '@expo/vector-icons';
import { SymbolView } from 'expo-symbols';
import { ColorValue, StyleProp, TextStyle, ViewStyle } from 'react-native';

import AIChatIcon from './AIChatIcon';
import { ICON_SYMBOLS, IconSymbolName } from './icon-symbol-map';

export function IconSymbol({
  name,
  size = 24,
  color,
  style,
  weight = 'regular',
}:  Readonly<{
  name: IconSymbolName;
  size?: number;
  color: ColorValue;
  style?: StyleProp<ViewStyle & TextStyle>;
  weight?: 'regular' | 'bold';
}>) {
  if (name === 'aiChat') return <AIChatIcon size={size} color={color} style={style} />;

  const definition = ICON_SYMBOLS[name];
  if (definition && !('sf' in definition) && 'materialCommunity' in definition) {
    return <MaterialCommunityIcons name={definition.materialCommunity} size={size} color={color} style={style} />;
  }
  const sfName = definition && 'sf' in definition ? definition.sf : 'questionmark.circle';

  return (
    <SymbolView
      name={sfName}
      weight={weight}
      tintColor={color}
      resizeMode="scaleAspectFit"
      style={[{ width: size, height: size }, style]}
    />
  );
}
