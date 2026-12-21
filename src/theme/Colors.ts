import type { BlurTint } from 'expo-blur';

const tintColorLight = '#0a7ea4';
const tintColorDark = '#00FFFF'; // anpassad till din accentfärg

export const darkMetricComparison = { color: '#7B9FC2', textColor: '#8BAFD0', pillColor: '#8BAFD0', pillBackground: 'rgba(139, 175, 208, 0.14)' };
export const lightMetricComparison = { color: '#527DA3', textColor: '#527DA3', pillBackground: '#E4EDF5' };

export const goldenGlowButtonFallback = 'rgba(255,180,80,1)';

const macroColors = {
  protein: '#6C9EFF',
  carbohydrates: '#E6AE54',
  fat: '#A58AE6',
} as const;

export const lifeStyleChartColors = {
  marker: '#afa2ff',
  highlight: '#c4b5fd',
  selectedRow: 'rgba(196, 181, 253, 0.28)',
  disabledChipBorder: 'rgba(128, 128, 128, 0.18)',
};

const goldenGlowButtonFilled = {
  gradient: ['#FFE579', '#FFBA55', '#D7823D'],
  border: '#FFE09B',
  text: '#201508',
} as const;

export const levelUpGoldLineColors = {
  highlight: '#fff5bb',
  glint: '#ffc252',
  glintHighlight: '#fffbea',
} as const;

export const levelUpShieldColors = {
  halo: '#ff9500',
  rimHighlight: '#fff1a0',
  rimGold: '#ffbd13',
  rimShadow: '#c05a00',
  rimLight: '#ffdb39',
  faceHighlight: '#784007',
  faceMidtone: '#3a1b04',
  faceShadow: '#1b0e05',
  arrowHighlight: '#fff088',
  arrowShadow: '#ff9200',
  rimOutline: '#ffe45c',
  arrowOutline: '#ffdc46',
  text: '#fff4b0',
  stars: '#ffec81',
} as const;

const palettes = {
  light: {
    journalHeader: {
      backdrop: { top: '#FCFAF5', middle: '#F8FBFC', bottom: '#FFF9F0' },
      tealGlow: '#61E5CC',
      blueGlow: '#AAC5FF',
      tealEdge: '#54CDBC',
      blueEdge: '#A8C8FE',
      tealArcStart: { color: '#F8FBFC', opacity: 0.95 },
      blueArcEnd: { color: '#F8FBFC', opacity: 0.95 },
    },
    dashboardSync: {
      accent: 'rgba(0,191,174,0.95)',
      text: '#11181C',
      highlight: '#687900',
      journalGoalCount: '#647700',
      xpBadgeText: '#000000',
      progressBackground: '#EAF4EF',
      progressRowBackground: '#DDEBE3',
      progressBorder: '#73B8AA',
      background: 'rgba(252, 239, 225, 0.6)',
      border: 'rgba(0,191,174,0.95)',
      innerBorder: 'rgba(255,184,80,0.28)',
      linkBackground: 'rgba(0,0,0,0.04)',
      iconBackground: 'rgba(0, 156, 140, 0.05)',
    },
    text: '#11181C',
    background: 'rgba(248,245,240,1)',
    card: '#FFFFFF',
    notification: '#FF3B30',
    modalBackground: 'rgba(255,250,240,1)',
    tint: tintColorLight,
    //tabIconDefault: '#687076',
    //tabIconSelected: tintColorLight,
    primary: '#1FAE9E',
    primaryText: '#08665E',
    primaryVeryWeak: 'rgba(31, 174, 158, 0.08)',
    aiShortcut: {
      fallbackBackground: 'rgba(248,245,240,0.88)',
      icon: '#fff',
      blurTint: 'light' as BlurTint,
    },
    secondary: 'rgba(17,24,28,0.35)',
    secondaryBackground: '#F7FAFC',
    border: 'rgba(17,24,28,0.5)',
    borderLight: 'rgba(233, 7, 14, 0.08)',
    progressBar: '#FFB300',
    icon: '#FFB300',
    intenseActivity: '#FFB300',
    iconBackground: '#FFF3DD',
    iconBorder: 'rgba(233, 7, 14, 0.08)',

    textWhite: '#fff',
    checkmarkMeal: '#2EC4B6', //'#00FFC8',
    checkmarkSupplement: '#8EDB6D', //'#CBEA3C',
    checkmarkTraining: '#5ECF91',
    checkmarkOther: '#FFB300',

    progressPartialIcon: '#8A6200', // djup brons
    progressSuccessIcon: '#0B1B14',
    progressSuccessCell: '#67E8C0',
    xp: '#CBEA3C',
    journalTipCheck: '#233000' as string | null,
    xpText: '#7A6B0F',

    buttonGlowBackground: 'rgba(31, 174, 158, 0.18)',
    buttonGlow: 'rgba(31, 174, 158, 0.85)',
    buttonTextGlow: 'rgba(31, 174, 158, 0.6)',
    assistantBubble: '#73CEC0',
    userBubble: '#EEE6DA',
    delete: '#FF3B30',
    error: '#FF3B30',
    readinessRed: 'rgba(255,120,100,0.95)',

    // Core colors
    accentColor: 'rgba(25,140,128,1)', // Cyan - primary accent
    warmColor: 'rgba(255,100,100,1)', // Red - sympathetic/stress
    successColor: 'rgba(255,215,0,1)', // Gold - relevant/success
    infoColor: 'rgba(0,150,255,1)', // Blue - information

    metricStatus: {
      low: 'rgba(0,150,255,1)',
      moderate: 'rgba(255,200,0,1)',
      good: 'rgba(0,200,100,1)',
      optimal: 'rgba(43,138,62,1)',
      elevated: 'rgba(230,145,45,1)',
      high: 'rgba(255,100,100,1)',
      neutral: 'rgba(17,24,28,0.85)',
    },

    // Text variants
    textPrimary: 'rgba(17,24,28,0.95)', // Strong text
    textSecondary: 'rgba(17,24,28,0.85)', // Secondary text
    textTertiary: 'rgba(17,24,28,0.7)', // Tertiary text
    textLight: 'rgba(17,24,28,0.6)', // Light gray text
    textMuted: 'rgba(17,24,28,0.5)', // Muted/disabled text
    textWeak: 'rgba(17,24,28,0.1)', // Very weak/borders

    // Accent opacity variants
    accentStrong: 'rgba(0,191,174,0.95)',
    accentDefault: 'rgba(0,191,174,0.6)',
    accentMedium: 'rgba(0,191,174,0.4)',
    accentWeak: 'rgba(0,191,174,0.18)',
    accentVeryWeak: 'rgba(0,191,174,0.05)',

    // Neutral overlays
    overlayLight: 'rgba(0,0,0,0.04)',
    overlayDark: 'rgba(0,0,0,0.12)',

    // Warm/Red variants
    warmDefault: 'rgba(255,100,100,0.15)',
    warmWeak: 'rgba(255,100,100,0.05)',

    // Success/Gold variants
    successDefault: 'rgba(255,215,0,0.3)',
    successWeak: 'rgba(255,215,0,0.08)',

    // Info/Blue variants
    infoDefault: 'rgba(0,150,255,0.2)',
    infoWeak: 'rgba(0,150,255,0.06)',

    cardActive: '#E6FFFA',
    planSectionIcon: '#2B8A3E',
    planSectionIconTint: 'rgba(43, 138, 62, 0.14)',
    planSectionNutritionIcon: '#C65D00',
    planSectionNutritionTint: 'rgba(198, 93, 0, 0.14)',
    planSectionSupplementIcon: '#6A40C9',
    planSectionSupplementTint: 'rgba(106, 64, 201, 0.14)',
    planSectionOtherIcon: '#6B7280',
    planSectionOtherTint: 'rgba(107, 114, 128, 0.16)',
    planSectionBadgeBackground: 'rgba(255, 255, 255, 0.12)',
    planSectionBadgeBorder: 'rgba(255, 255, 255, 0.22)',
    planSectionBadgeText: '#FFFFFF',

    // Tab bar background for Android
    tabBarBackground: 'rgba(255,246,229,0.92)',
    backButtonBackground: 'rgba(255,249,240,0.9)',
    // Gradients
    gradients: {
      sunrise: {
        colors: ['#FFF9F0', '#FFE9C7', '#FFD08A'],
        locations1: [0, 0.7, 1],
        locations2: [0, 0.5, 1],
        locations3: [0, 0.3, 1],
        start: { x: 0.5, y: 0 },
        end: { x: 0.5, y: 1 },
      },
      sunriseUp: {
        colors: ['#FF8E53', '#FFD580', '#FFF5E1'],
        locations: [0, 0.6, 1],
        start: { x: 0.3, y: 1 },
        end: { x: 0.5, y: 0.2 },
      },
    },
    cardBackground: 'rgba(252, 239, 225, 0.6)', // Transparent card bakgrund
    chartTooltipBackground: 'rgba(252, 239, 225, 0.95)',
    macros: macroColors,
    lifeStyleIcon: lifeStyleChartColors.marker,
    lifeStyleNotice: {
      backgroundColor: lifeStyleChartColors.selectedRow,
      borderColor: lifeStyleChartColors.marker,
      iconColor: '#7453B2',
    },
    cardBorder: 'rgba(255,190,120,0.45)', // Transparent card border
    cardTitle: 'rgba(17,24,28,0.85)',
    //checkmark: '#C3FF00',

    goldenGlowButtonText: '#2e2a26',
    goldenGlowButtonBackground: 'rgba(255, 246, 231, 0.92)',
    goldenGlowButtonGlow: 'rgba(255, 170, 60, 0.9)',
    goldenGlowButtonFilled,
    spark: '#ffd17a',
    aiPlan: {
      goalSurface: 'rgba(255, 253, 247, 0.65)',
      goalBorder: 'rgba(113, 80, 46, 0.28)',
      selectedGoalBorder: '#856000',
      selectedBadge: { background: '#FFD86B', text: '#201508' },
      goalIcons: { violet: '#7453B2', gold: '#8B5C09', teal: '#007669', indigo: '#5D58A9' },
    },

    gold: 'rgba(255,215,100,0.95)',
    levelUpLineGold: '#ffad27',
    goldSwitchTrack: '#dca536',
    goldSwitchBorder: '#ffd36b',
    goldText: '#856000',
    premium: '#856000',
    goldSoft: 'rgba(255,215,100,0.75)',
    goldSuperSoft: 'rgba(255,215,100,0.55)',
    goldTransparent: 'rgba(255,215,100,0.07)',
    surfaceRed: 'rgba(217, 83, 79, 0.12)',
    surfaceRedBorder: 'rgba(217, 83, 79, 0.9)',
    noticeErrorOnWarm: {
      backgroundColor: '#FFF0E9',
      accentColor: '#9F343E',
      borderColor: '#E9A4A4',
      iconColor: '#FF8585',
    },
    noticeSuccessIcon: '#6DD6A0',
    surfaceGreen: 'rgba(60, 179, 113, 0.12)',
    surfaceGreenBorder: 'rgba(60, 179, 113, 0.95)',
    surfaceGreenIcon: '#248348',
    warning: '#E67700',
    surfaceWarning: 'rgba(230, 119, 0, 0.12)',

    chart: {
      vo2Max: 'rgba(255,191,0, 0.95)',
      restingHr: 'rgba(217, 83, 79, 0.9)',
      hrv: 'rgba(0,191,174,0.95)',
      sleepDuration: '#32D1A6',
      deepSleep: 'rgba(120,170,255,0.95)',
      remSleep: 'rgba(255,215,100,0.95)',
      sleepBedtime: 'rgba(200,160,255,0.95)',
      mindSteps: 'rgba(120,170,255,0.95)',
      mindIntensity: 'rgba(255,120,100,0.95)',
      steps: 'rgba(120,170,255,0.95)',
      intensityMinutes: 'rgba(255,120,100,0.95)',
      activeMinutes: 'rgba(0,191,174,0.95)',
    },

    area: {
      womenHealth: '#B65CC4',
      menHealth: '#657BDC',
      energy: 'rgba(255,191,0, 0.95)', // gold
      mind: 'rgba(0,191,174,0.95)', // accentStrong
      sleep: '#32D1A6', // primary
      longevity: 'rgba(245,190,90,0.95)',
      nervousSystem: 'rgba(120,170,255,0.95)', // lugn blå (tidigare röd)
      strength: 'rgba(255,120,100,0.95)', // tomato
      digestiveHealth: 'rgba(170,220,120,0.95)', // grön (unik)
      cardio: 'rgba(255,140,180,0.95)', // rosa (unik)
      immuneSystem: 'rgba(120,220,220,0.95)', // turkos (unik)
      // Lägg till fler områden vid behov
    },
    goldGradient: [
      '#C99700', // mörk guld
      '#FFD700', // klassisk guld
      '#FFB300', // djupare guld
    ],
    showAllAccent: 'rgba(199, 121, 36, 0.95)',

    checkboxCheckedBg: '#1FAF9A',
    checkboxCheckedBorder: '#1FAF9A',
    checkboxCheck: '#0B1F1C',
    checkboxUncheckedBorder: '#CFC8BD', // light
  },
  dark: {
    journalHeader: {
      backdrop: { top: '#10182F', middle: '#0D1C33', bottom: '#0B1021' },
      tealGlow: '#00BFAE',
      blueGlow: '#5372DD',
      tealEdge: '#54E4D2',
      blueEdge: '#859BFF',
      tealArcStart: { color: '#54E4D2', opacity: 0.18 },
      blueArcEnd: { color: '#859BFF', opacity: 0.28 },
    },
    dashboardSync: {
      accent: '#20DDCA',
      text: '#F5FAFC',
      highlight: '#B6F000',
      journalGoalCount: '#B6F000',
      xpBadgeText: '#000000',
      progressBackground: 'rgba(4, 29, 36, 0.92)',
      progressRowBackground: 'rgba(120,255,220,0.18)',
      progressBorder: '#237F78',
      background: 'rgba(4, 29, 36, 0.92)',
      border: '#237F78',
      innerBorder: '#155453',
      linkBackground: 'rgba(16, 64, 68, 0.30)',
      iconBackground: 'rgba(0, 194, 177, 0.13)',
    },
    text: '#ECEDEE',
    background: '#001326',
    card: '#121212',
    notification: '#FF453A',
    modalBackground: '#122033',
    tint: tintColorDark,
    icon: '#2fe0c5',
    intenseActivity: '#FFD764',
    iconBackground: '#0f2f33',
    iconBorder: 'rgba(47, 224, 197, 0.35)',
    //tabIconDefault: '#9BA1A6',
    //tabIconSelected: tintColorDark,
    primary: '#32D1A6',
    primaryText: '#32D1A6',
    primaryVeryWeak: 'rgba(50, 209, 166, 0.10)',
    aiShortcut: {
      fallbackBackground: 'rgba(0,19,38,0.88)',
      icon: '#001326',
      blurTint: 'dark' as BlurTint,
    },
    secondary: 'rgba(255,255,255,0.5)',
    secondaryBackground: '#122033',
    border: '#013255',
    borderLight: 'rgba(255,255,255,0.10)',
    progressBar: '#0269B0',

    textWhite: '#fff',
    checkmarkMeal: '#00FFC8',
    checkmarkSupplement: '#C3FF00',
    checkmarkTraining: '#62FF64',
    checkmarkOther: '#FFB300',

    progressPartialIcon: 'rgba(255,215,100,0.95)',
    progressSuccessIcon: '#0B1B14',
    progressSuccessCell: '#67E8C0',
    xp: '#B6F000',
    journalTipCheck: null,
    xpText: '#B6F000',
    buttonGlowBackground: 'rgba(4,26,34,0.2)',
    buttonGlow: '#00ffffcc',
    buttonTextGlow: '#00ffff88',
    assistantBubble: '#2C2C2C',
    userBubble: 'transparent',
    delete: '#FF3B30',
    error: '#FF3B30',
    readinessRed: 'rgba(255,120,100,0.95)', // Lägg till denna rad

    // Core colors
    accentColor: 'rgba(75,190,168,1)', // Cyan - primary accent
    warmColor: 'rgba(255,100,100,1)', // Red - sympathetic/stress
    successColor: 'rgba(255,215,0,1)', // Gold - relevant/success
    infoColor: 'rgba(120,200,255,1)', // Blue - information

    metricStatus: {
      low: 'rgba(120,200,255,1)',
      moderate: 'rgba(255,200,0,1)',
      good: 'rgba(0,200,100,1)',
      optimal: 'rgba(94,207,145,1)',
      elevated: 'rgba(255,180,80,1)',
      high: 'rgba(255,120,120,1)',
      neutral: 'rgba(255,255,255,0.85)',
    },

    // Text variants
    textPrimary: 'rgba(255,255,255,0.95)', // Strong text
    textSecondary: 'rgba(255,255,255,0.85)', // Secondary text
    textTertiary: 'rgba(255,255,255,0.7)', // Tertiary text
    textLight: '#ccc',
    textMuted: 'rgba(255,255,255,0.5)', // Muted/disabled text
    textWeak: 'rgba(255,255,255,0.1)', // Very weak/borders

    // Accent opacity variants
    accentStrong: 'rgba(120,255,220,0.95)',
    accentDefault: 'rgba(120,255,220,0.6)',
    accentMedium: 'rgba(120,255,220,0.4)',
    accentWeak: 'rgba(120,255,220,0.18)',
    accentVeryWeak: 'rgba(120,255,220,0.05)',

    // Neutral overlays
    overlayLight: 'rgba(255,255,255,0.1)',
    overlayDark: 'rgba(0,0,0,0.24)',

    // Warm/Red variants
    warmDefault: 'rgba(255,100,100,0.5)',
    warmWeak: 'rgba(255,100,100,0.05)',

    // Success/Gold variants
    successDefault: 'rgba(255,215,0,0.6)',
    successWeak: 'rgba(255,215,0,0.08)',

    // Info/Blue variants
    infoDefault: 'rgba(120,200,255,0.5)',
    infoWeak: 'rgba(120,200,255,0.06)',

    cardActive: '#223B50',
    planSectionIcon: '#5ECF91',
    planSectionIconTint: 'rgba(94, 207, 145, 0.16)',
    planSectionNutritionIcon: '#FFB36B',
    planSectionNutritionTint: 'rgba(255, 179, 107, 0.16)',
    planSectionSupplementIcon: '#A78BFA',
    planSectionSupplementTint: 'rgba(167, 139, 250, 0.16)',
    planSectionOtherIcon: '#9CA3AF',
    planSectionOtherTint: 'rgba(156, 163, 175, 0.16)',
    planSectionBadgeBackground: 'rgba(255, 255, 255, 0.12)',
    planSectionBadgeBorder: 'rgba(255, 255, 255, 0.22)',
    planSectionBadgeText: '#FFFFFF',

    // Gradients
    tabBarBackground: 'rgba(255,142,83,0.92)',
    backButtonBackground: 'rgba(20,28,45,0.9)',
    gradients: {
      sunrise: {
        colors: ['#0B1021', '#1F3150', '#FF8E53'],
        locations1: [0, 0.7, 1],
        locations2: [0, 0.5, 1],
        locations3: [0, 0.3, 1],
        start: { x: 0.5, y: 0.35 },
        end: { x: 0.5, y: 1 },
      },
      sunriseUp: {
        colors: ['#FF8E53', '#FFD580', '#FFF5E1'],
        locations: [0, 0.6, 1],
        start: { x: 0.3, y: 1 },
        end: { x: 0.5, y: 0.2 },
      },
    },
    cardBackground: 'rgba(255,255,255,0.06)', // Transparent card bakgrund
    chartTooltipBackground: 'rgba(255,255,255,0.16)',
    macros: macroColors,
    lifeStyleIcon: lifeStyleChartColors.marker,
    lifeStyleNotice: {
      backgroundColor: 'rgba(196, 181, 253, 0.06)',
      borderColor: 'rgba(198, 154, 244, 0.72)',
      iconColor: '#C69AF4',
    },
    cardBorder: 'rgba(255,215,100,0.18)', // Transparent card border
    cardTitle: 'rgba(255,255,255,0.85)',
    //checkmark: '',
    goldenGlowButtonText: '#fff7e6',
    goldenGlowButtonBackground: 'rgba(11, 16, 33, 0.9)',
    goldenGlowButtonGlow: 'rgba(255, 180, 80, 0.8)',
    goldenGlowButtonFilled,
    spark: '#ffd17a',
    aiPlan: {
      goalSurface: 'rgba(133, 161, 211, 0.13)',
      goalBorder: 'rgba(163, 188, 229, 0.36)',
      selectedGoalBorder: 'rgba(255,215,100,0.95)',
      selectedBadge: { background: '#FFD86B', text: '#201508' },
      goalIcons: { violet: '#BFABFF', gold: '#FFD36D', teal: '#81E9D6', indigo: '#ACB5FF' },
    },

    gold: 'rgba(255,215,100,0.95)',
    levelUpLineGold: '#ffad27',
    goldSwitchTrack: '#dca536',
    goldSwitchBorder: '#ffd36b',
    goldText: 'rgba(255,215,100,0.95)',
    premium: 'rgba(255,215,100,0.95)',
    goldSoft: 'rgba(255,215,100,0.75)',
    goldSuperSoft: 'rgba(255,215,100,0.55)',
    goldTransparent: 'rgba(255,215,100,0.07)',
    surfaceRed: 'rgba(255,100,100,0.12)',
    surfaceRedBorder: 'rgba(255,100,100,0.3)',
    noticeErrorOnWarm: {
      backgroundColor: 'rgba(74, 48, 56, 0.8)',
      accentColor: '#FFF1ED',
      borderColor: '#FFF1ED',
      iconColor: '#FF8585',
    },
    noticeSuccessIcon: '#6DD6A0',
    surfaceGreen: 'rgba(100,255,150,0.12)',
    surfaceGreenBorder: 'rgba(100,255,150,0.3)',
    surfaceGreenIcon: '#64FF96',
    warning: '#FFA94D',
    surfaceWarning: 'rgba(255, 169, 77, 0.14)',

    chart: {
      vo2Max: 'rgba(255,215,100,0.95)',
      restingHr: 'rgba(0,191,174,0.95)',
      hrv: 'rgba(120,170,255,0.95)',
      sleepDuration: '#1FAE9E',
      deepSleep: 'rgba(120,170,255,0.95)',
      remSleep: 'rgba(255,215,100,0.95)',
      sleepBedtime: 'rgba(180,130,255,0.95)',
      mindSteps: 'rgba(120,200,255,0.95)',
      mindIntensity: 'rgba(255,140,120,0.95)',
      steps: 'rgba(120,170,255,0.95)',
      intensityMinutes: 'rgba(255,120,100,0.95)',
      activeMinutes: 'rgba(0,191,174,0.95)',
    },

    area: {
      womenHealth: '#B65CC4',
      menHealth: '#657BDC',
      energy: 'rgba(255,215,100,0.95)', // gold
      mind: 'rgba(0,191,174,0.95)', // accentStrong
      sleep: '#1FAE9E', // primary
      longevity: 'rgba(245,190,90,0.95)',
      nervousSystem: 'rgba(120,170,255,0.95)', // lugn blå
      strength: 'rgba(255,120,100,0.95)', // tomato
      digestiveHealth: 'rgba(170,220,120,0.95)', // grön (unik)
      cardio: 'rgba(255,140,180,0.95)', // rosa (unik)
      immuneSystem: 'rgba(120,220,220,0.95)', // turkos (unik)
    },

    goldGradient: [
      '#8C6A1f', // djup brons
      '#C6A756', // champange guld (nederst)
      '#E7D38A', // mjuk highlight (överst)
    ],
    showAllAccent: 'rgba(199, 121, 36, 0.95)',
    // I Colors.ts, under respektive theme:
    checkboxCheckedBg: '#1FAF9A',
    checkboxCheckedBorder: '#1FAF9A',
    checkboxCheck: '#0B1F1C',
    checkboxUncheckedBorder: 'rgba(255,255,255,0.35)',
  },
};

export const Colors: Record<'light' | 'dark', typeof palettes.light> = palettes;
