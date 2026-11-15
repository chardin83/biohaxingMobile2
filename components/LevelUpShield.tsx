import Svg, {
  Circle,
  Defs,
  G,
  LinearGradient,
  Path,
  RadialGradient,
  Stop,
  Text,
} from 'react-native-svg';

import { levelUpShieldColors } from '@/app/theme/Colors';

const shield = 'M150 33 Q154 31 158 33 Q201 49 234 68 Q242 73 242 83 C246 140 229 192 158 227 Q154 229 150 227 C79 192 62 140 66 83 Q66 73 74 68 Q107 49 150 33 Z';
const laurel = [
  'M35 139 Q20 119 35 99 Q47 120 35 139 Z',
  'M40 160 Q15 152 14 128 Q35 136 40 160 Z',
  'M44 164 Q33 144 51 125 Q58 146 44 164 Z',
  'M57 188 Q28 188 17 165 Q43 166 57 188 Z',
  'M58 190 Q45 169 59 152 Q71 172 58 190 Z',
  'M80 209 Q53 219 37 199 Q60 192 80 209 Z',
  'M85 214 Q67 202 72 177 Q88 192 85 214 Z',
  'M110 224 Q87 240 64 225 Q86 212 110 224 Z',
  'M113 224 Q94 219 93 199 Q110 206 113 224 Z',
];

export function LevelUpShield({ level, label }: Readonly<{ level: number; label: string }>) {
  return (
    <Svg
      width="100%"
      height={196}
      viewBox="0 0 308 254"
      accessible
      accessibilityRole="image"
      accessibilityLabel={`${label} ${level}`}
    >
      <Defs>
        <RadialGradient id="halo">
          <Stop offset="0" stopColor={levelUpShieldColors.halo} stopOpacity={0.72} />
          <Stop offset="0.78" stopColor={levelUpShieldColors.halo} stopOpacity={0.28} />
          <Stop offset="1" stopColor={levelUpShieldColors.halo} stopOpacity={0} />
        </RadialGradient>
        <LinearGradient id="gold" x1="0%" y1="0%" x2="90%" y2="100%">
          <Stop offset="0" stopColor={levelUpShieldColors.rimHighlight} />
          <Stop offset="0.42" stopColor={levelUpShieldColors.rimGold} />
          <Stop offset="0.7" stopColor={levelUpShieldColors.rimShadow} />
          <Stop offset="1" stopColor={levelUpShieldColors.rimLight} />
        </LinearGradient>
        <LinearGradient id="face" x1="0%" y1="0%" x2="85%" y2="90%">
          <Stop offset="0" stopColor={levelUpShieldColors.faceHighlight} />
          <Stop offset="0.55" stopColor={levelUpShieldColors.faceMidtone} />
          <Stop offset="1" stopColor={levelUpShieldColors.faceShadow} />
        </LinearGradient>
        <LinearGradient id="arrow" x1="0%" y1="0%" x2="0%" y2="100%">
          <Stop offset="0" stopColor={levelUpShieldColors.arrowHighlight} />
          <Stop offset="1" stopColor={levelUpShieldColors.arrowShadow} />
        </LinearGradient>
      </Defs>
      <Circle cx={154} cy={126} r={126} fill="url(#halo)" />
      <Circle cx={154} cy={126} r={119} fill="none" stroke={levelUpShieldColors.haloRing} strokeOpacity={0.24} strokeWidth={1.5} />
      {[false, true].map(mirrored => (
        <G key={String(mirrored)} transform={mirrored ? 'translate(308 0) scale(-1 1)' : undefined}>
          <Path d="M35 131 C39 182 72 217 124 226 L108 239" fill="none" stroke="url(#gold)" strokeWidth={2} strokeLinecap="round" />
          {laurel.map(leaf => <Path key={leaf} d={leaf} fill="url(#gold)" />)}
        </G>
      ))}
      <Path d={shield} fill="url(#face)" stroke="url(#gold)" strokeWidth={13} />
      <Path d={shield} fill="none" stroke={levelUpShieldColors.rimOutline} strokeWidth={2.5} />
      <Path
        d="M154 52 L176 75 L170 81 L162 74 V91 H146 V74 L138 81 L132 75 Z"
        fill="url(#arrow)"
        stroke={levelUpShieldColors.arrowOutline}
        strokeWidth={0.7}
      />
      <G fill={levelUpShieldColors.text} fontWeight="bold" textAnchor="middle">
        <Text x={154} y={120} fontSize={26} letterSpacing={1}>{label}</Text>
        <Text x={154} y={185} fontSize={String(level).length > 2 ? 54 : 78}>{level}</Text>
      </G>
      <Path
        d="M32 31 Q34 40 42 41 Q34 43 32 51 Q30 43 22 41 Q30 40 32 31 Z
           M234 2 Q236 12 245 13 Q236 15 234 24 Q232 15 223 13 Q232 12 234 2 Z
           M294 76 Q295 83 302 84 Q295 85 294 92 Q293 85 286 84 Q293 83 294 76 Z
           M22 213 Q23 218 27 219 Q23 220 22 225 Q21 220 17 219 Q21 218 22 213 Z
           M284 211 Q285 218 292 220 Q285 221 284 228 Q283 221 276 220 Q283 218 284 211 Z"
        fill={levelUpShieldColors.stars}
      />
    </Svg>
  );
}
