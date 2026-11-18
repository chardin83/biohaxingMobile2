import Svg, { Circle, ClipPath, Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Stop, Text } from 'react-native-svg';

import { levelUpShieldColors } from '@/app/theme/Colors';

const shield =
  'M150 33 Q154 31 158 33 Q201 49 234 68 Q242 73 242 83 C246 140 229 192 158 227 Q154 229 150 227 C79 192 62 140 66 83 Q66 73 74 68 Q107 49 150 33 Z';
const arrow = 'M154 52 L176 75 L170 81 L162 74 V91 H146 V74 L138 81 L132 75 Z';
const innerRimTransform = 'translate(154 130) scale(0.90) translate(-154 -130)';
const stars = [
  { x: 27, y: 39, size: 17 },
  { x: 11, y: 94, size: 6 },
  { x: 39, y: 224, size: 8 },
  { x: 237, y: 20, size: 7 },
  { x: 275, y: 70, size: 15 },
  { x: 298, y: 101, size: 5 },
  { x: 154, y: 230, size: 18 },
];
const star = 'M0 -16 Q2 -2 16 0 Q2 2 0 16 Q-2 2 -16 0 Q-2 -2 0 -16 Z';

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
    <Svg width="100%" height={220} viewBox="0 0 308 254" accessible accessibilityRole="image" accessibilityLabel={`${label} ${level}`}>
      <Defs>
        <ClipPath id="shield-face-clip">
          <Path d={shield} />
        </ClipPath>
        <RadialGradient id="halo">
          <Stop offset="0.58" stopColor={levelUpShieldColors.halo} stopOpacity={0} />
          <Stop offset="0.86" stopColor={levelUpShieldColors.halo} stopOpacity={0.27} />
          <Stop offset="1" stopColor={levelUpShieldColors.halo} stopOpacity={0} />
        </RadialGradient>
        <RadialGradient id="flare">
          <Stop offset="0" stopColor={levelUpShieldColors.rimHighlight} stopOpacity={0.95} />
          <Stop offset="0.22" stopColor={levelUpShieldColors.halo} stopOpacity={0.65} />
          <Stop offset="1" stopColor={levelUpShieldColors.halo} stopOpacity={0} />
        </RadialGradient>
        <LinearGradient id="gold" x1="12%" y1="0%" x2="86%" y2="100%">
          <Stop offset="0" stopColor={levelUpShieldColors.rimHighlight} />
          <Stop offset="0.16" stopColor={levelUpShieldColors.rimLight} />
          <Stop offset="0.37" stopColor={levelUpShieldColors.rimShadow} />
          <Stop offset="0.54" stopColor={levelUpShieldColors.rimGold} />
          <Stop offset="0.66" stopColor={levelUpShieldColors.rimLight} />
          <Stop offset="0.86" stopColor={levelUpShieldColors.rimShadow} />
          <Stop offset="1" stopColor={levelUpShieldColors.rimHighlight} />
        </LinearGradient>
        <LinearGradient id="leaf" x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0" stopColor={levelUpShieldColors.rimHighlight} />
          <Stop offset="0.38" stopColor={levelUpShieldColors.rimGold} />
          <Stop offset="0.66" stopColor={levelUpShieldColors.rimShadow} />
          <Stop offset="1" stopColor={levelUpShieldColors.rimLight} />
        </LinearGradient>
        <RadialGradient id="face" cx="76%" cy="40%" r="72%">
          <Stop offset="0" stopColor={levelUpShieldColors.faceHighlight} />
          <Stop offset="0.48" stopColor={levelUpShieldColors.faceMidtone} />
          <Stop offset="1" stopColor={levelUpShieldColors.faceShadow} />
        </RadialGradient>
        <LinearGradient id="shine" x1="0%" y1="100%" x2="100%" y2="0%">
          <Stop offset="0" stopColor={levelUpShieldColors.rimGold} stopOpacity={0.42} />
          <Stop offset="0.54" stopColor={levelUpShieldColors.rimShadow} stopOpacity={0.05} />
          <Stop offset="1" stopColor={levelUpShieldColors.rimHighlight} stopOpacity={0.5} />
        </LinearGradient>
        <LinearGradient id="arrow" x1="0%" y1="0%" x2="0%" y2="100%">
          <Stop offset="0" stopColor={levelUpShieldColors.arrowHighlight} />
          <Stop offset="1" stopColor={levelUpShieldColors.arrowShadow} />
        </LinearGradient>
        <LinearGradient id="number" x1="0%" y1="0%" x2="0%" y2="100%">
          <Stop offset="0" stopColor={levelUpShieldColors.text} />
          <Stop offset="1" stopColor={levelUpShieldColors.rimGold} />
        </LinearGradient>
      </Defs>
      <Circle cx={154} cy={125} r={124} fill="url(#halo)" />
      <Circle cx={154} cy={125} r={116} fill="none" stroke="url(#gold)" strokeOpacity={0.72} strokeWidth={0.8} />
      <Path d="M42 98 A115 115 0 0 1 154 12 M226 214 A114 114 0 0 1 101 228" fill="none" stroke="url(#gold)" strokeWidth={1.8} strokeLinecap="round" />
      <Path d={shield} fill="none" stroke={levelUpShieldColors.halo} strokeWidth={29} strokeOpacity={0.12} />
      <Path d={shield} fill="none" stroke={levelUpShieldColors.halo} strokeWidth={20} strokeOpacity={0.26} />
      <Path d={shield} fill="url(#face)" stroke="url(#gold)" strokeWidth={13} />
      <G clipPath="url(#shield-face-clip)">
        <Path d="M57 177 L251 74 L251 103 L68 211 Z" fill="url(#shine)" />
        <Ellipse cx={225} cy={83} rx={27} ry={34} fill="url(#flare)" opacity={0.65} />
        <Ellipse cx={100} cy={186} rx={30} ry={34} fill="url(#flare)" opacity={0.44} />
      </G>
      <Path d={shield} fill="none" stroke={levelUpShieldColors.rimOutline} strokeWidth={2.1} />
      <Path d={shield} transform={innerRimTransform} fill="none" stroke={levelUpShieldColors.rimShadow} strokeWidth={4} />
      <Path d={shield} transform={innerRimTransform} fill="none" stroke={levelUpShieldColors.rimHighlight} strokeWidth={1.35} />
      {[false, true].map(mirrored => (
        <G key={String(mirrored)} transform={mirrored ? 'translate(308 0) scale(-1 1)' : undefined}>
          <Path d="M35 131 C39 182 72 217 124 226 L108 239" fill="none" stroke={levelUpShieldColors.rimLight} strokeWidth={1.7} strokeLinecap="round" />
          {laurel.map(leaf => (
            <Path key={leaf} d={leaf} fill="url(#leaf)" stroke={levelUpShieldColors.rimLight} strokeWidth={0.65} />
          ))}
        </G>
      ))}
      <Path d={arrow} fill="none" stroke={levelUpShieldColors.halo} strokeWidth={5} strokeOpacity={0.28} />
      <Path d={arrow} fill="url(#arrow)" stroke={levelUpShieldColors.arrowOutline} strokeWidth={1} />
      <Path d="M154 54 V89 H147 V72 L138 80 L134 75 Z" fill={levelUpShieldColors.rimHighlight} opacity={0.28} />
      <G fontWeight="bold" textAnchor="middle">
        <Text x={154} y={119} fontSize={23} letterSpacing={1} fill={levelUpShieldColors.rimLight}>
          {label}
        </Text>
        <Text x={154} y={185} fontSize={String(level).length > 2 ? 54 : 78} fill="url(#number)">
          {level}
        </Text>
      </G>
      {stars.map(({ x, y, size }) => (
        <G key={x}>
          <Circle cx={x} cy={y} r={size * 1.45} fill="url(#flare)" />
          <Path d={star} transform={`translate(${x} ${y}) scale(${size / 16})`} fill={levelUpShieldColors.stars} />
        </G>
      ))}
    </Svg>
  );
}
