import { useTheme } from '@react-navigation/native';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, Ellipse, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

export default function JournalHeaderAurora() {
  const { colors } = useTheme();
  const { backdrop, tealGlow, blueGlow, tealEdge, blueEdge, tealArcStart, blueArcEnd } = colors.journalHeader;

  return (
    <View pointerEvents="none" style={styles.artwork}>
      <Svg width="100%" height="100%" viewBox="0 0 400 124" preserveAspectRatio="none">
        <Defs>
          <LinearGradient id="journalSky" x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0" stopColor={backdrop.top} />
            <Stop offset="0.56" stopColor={backdrop.middle} />
            <Stop offset="1" stopColor={backdrop.bottom} />
          </LinearGradient>
          <RadialGradient id="tealHalo">
            <Stop offset="0" stopColor={tealGlow} stopOpacity={0.38} />
            <Stop offset="0.45" stopColor={tealGlow} stopOpacity={0.13} />
            <Stop offset="1" stopColor={tealGlow} stopOpacity={0} />
          </RadialGradient>
          <RadialGradient id="blueHalo">
            <Stop offset="0" stopColor={blueGlow} stopOpacity={0.44} />
            <Stop offset="0.52" stopColor={blueGlow} stopOpacity={0.14} />
            <Stop offset="1" stopColor={blueGlow} stopOpacity={0} />
          </RadialGradient>
          <LinearGradient id="tealArc">
            <Stop offset="0" stopColor={tealArcStart.color} stopOpacity={tealArcStart.opacity} />
            <Stop offset="0.25" stopColor={tealEdge} stopOpacity={0.75} />
            <Stop offset="1" stopColor={tealEdge} stopOpacity={0} />
          </LinearGradient>
          <LinearGradient id="blueArc">
            <Stop offset="0" stopColor={blueEdge} stopOpacity={0} />
            <Stop offset="0.78" stopColor={blueEdge} stopOpacity={0.62} />
            <Stop offset="1" stopColor={blueArcEnd.color} stopOpacity={blueArcEnd.opacity} />
          </LinearGradient>
          <LinearGradient id="horizonArc">
            <Stop offset="0" stopColor={tealEdge} stopOpacity={0} />
            <Stop offset="0.52" stopColor={tealEdge} stopOpacity={0.32} />
            <Stop offset="1" stopColor={tealEdge} stopOpacity={0} />
          </LinearGradient>
        </Defs>
        <Rect width={400} height={124} fill="url(#journalSky)" />
        <Ellipse cx={47} cy={54} rx={91} ry={23} rotation={-22} originX={47} originY={54} fill="url(#tealHalo)" />
        <Ellipse cx={169} cy={64} rx={160} ry={64} fill="url(#blueHalo)" opacity={0.44} />
        <Ellipse cx={366} cy={65} rx={105} ry={32} rotation={-22} originX={366} originY={65} fill="url(#blueHalo)" />
        <Ellipse cx={205} cy={115} rx={145} ry={14} fill="url(#tealHalo)" />
        <Path d="M-9 89 C33 57 75 40 158 30" fill="none" stroke="url(#tealArc)" strokeWidth={0.85} />
        <Path d="M253 91 C321 89 370 73 408 36" fill="none" stroke="url(#blueArc)" strokeWidth={0.9} />
        <Path d="M48 117 C141 120 252 126 367 111" fill="none" stroke="url(#horizonArc)" strokeWidth={0.7} />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  artwork: { ...StyleSheet.absoluteFillObject, bottom: 12, overflow: 'hidden' },
});
