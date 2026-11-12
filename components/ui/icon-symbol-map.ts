import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import type { SFSymbol } from 'sf-symbols-typescript';

type MaterialIconName = React.ComponentProps<typeof MaterialIcons>['name'];

type IconDefinition = {
  sf: SFSymbol;
  material: MaterialIconName;
  materialCommunity?: React.ComponentProps<typeof MaterialCommunityIcons>['name'];
  useMaterialCommunityOnIOS?: boolean;
};

export const ICON_SYMBOLS = {
  'healthCheck': {
    sf: 'stethoscope',
    material: 'local-hospital',
    materialCommunity: 'stethoscope',
    useMaterialCommunityOnIOS: true,
  },
  'bloodDrop': { sf: 'drop.fill', material: 'water-drop' },
  'bloodPressure': { sf: 'gauge.medium', material: 'speed', materialCommunity: 'gauge' },
  'hormones': { sf: 'atom', material: 'science', materialCommunity: 'molecule' },
  'heartPulse': { sf: 'waveform.path.ecg', material: 'monitor-heart', materialCommunity: 'heart-pulse' },
  'digestion': { sf: 'figure.core.training', material: 'restaurant', materialCommunity: 'stomach', useMaterialCommunityOnIOS: true },
  'brain': { sf: 'brain', material: 'psychology', materialCommunity: 'brain' },

  'crown': {
    sf: 'crown.fill',
    material: 'workspace-premium',
    materialCommunity: 'crown',
  },
  'question': {
    sf: 'questionmark',
    material: 'question-mark',
  },
  'calendarCheck': {
    sf: 'calendar.badge.checkmark',
    material: 'event-available',
    materialCommunity: 'calendar-check-outline',
  },
  'close': {
    sf: 'xmark',
    material: 'close',
  },
  'lotus': {
    sf: 'camera.macro',
    material: 'spa',
    materialCommunity: 'spa',
    useMaterialCommunityOnIOS: true,
  },
  'firework': {
    sf: 'fireworks',
    material: 'celebration',
    materialCommunity: 'firework',
  },
  'dna': {
    sf: 'circle.grid.cross',
    material: 'biotech',
  },
  'mitochondrialHealth': {
    sf: 'bolt.heart',
    material: 'bolt',
  },
  'height': {
    sf: 'ruler',
    material: 'straighten',
  },
  'weight': {
    sf: 'scalemass',
    material: 'monitor-weight',
  },
  'calculator': {
    sf: 'plus.forwardslash.minus',
    material: 'calculate',
  },
  'pencil': {
    sf: 'pencil',
    material: 'edit',
  },
  'dashboard': {
    sf: 'rectangle.grid.2x2.fill',
    material: 'dashboard',
  },
  'house.fill': {
    sf: 'house.fill',
    material: 'home',
  },
  'paperplane.fill': {
    sf: 'paperplane.fill',
    material: 'send',
  },
  'chevron.left.forwardslash.chevron.right': {
    sf: 'chevron.left.forwardslash.chevron.right',
    material: 'code',
  },
  'chevron.right': {
    sf: 'chevron.right',
    material: 'chevron-right',
  },
  'chevron.left': {
    sf: 'chevron.left',
    material: 'chevron-left',
  },
  'calendar': {
    sf: 'calendar',
    material: 'calendar-today',
  },
  'stopwatch': { sf: 'stopwatch', material: 'timer' },
  'locationPin': { sf: 'mappin', material: 'location-on' },
  'clock': {
    sf: 'clock',
    material: 'schedule',
  },
  'alarm': {
    sf: 'alarm',
    material: 'alarm',
  },
  'checklist': {
    sf: 'checklist',
    material: 'checklist',
  },
  'trash': {
    sf: 'trash',
    material: 'delete-sweep',
  },
  'archive': {
    sf: 'archivebox',
    material: 'archive',
  },
  'bell.fill': {
    sf: 'bell.fill',
    material: 'notifications-active',
  },
  'bell.slash': {
    sf: 'bell.slash',
    material: 'notifications-off',
  },
  'target': {
    sf: 'target',
    material: 'my-location',
    materialCommunity: 'bullseye-arrow',
  },
  'bullseyeArrow': {
    sf: 'target',
    material: 'my-location',
    materialCommunity: 'bullseye-arrow',
    useMaterialCommunityOnIOS: true,
  },
  'chat': {
    sf: 'bubble.left.and.bubble.right.fill',
    material: 'chat',
  },
  // IconSymbol composes this icon from Expo's chat-bubble-outline and auto-awesome.
  'aiChat': {
    sf: 'bubble.left',
    material: 'chat-bubble-outline',
  },
  'ellipsis': {
    sf: 'ellipsis',
    material: 'more-horiz',
  },
  'expandMore': {
    sf: 'chevron.down', // valfritt SF-symbolnamn
    material: 'expand-more',
  },
  'search': {
    sf: 'magnifyingglass',
    material: 'search',
  },
  'camera': {
    sf: 'camera',
    material: 'photo-camera',
  },
  'sparkles': {
    sf: 'sparkles',
    material: 'auto-awesome',
  },
  'barcode': {
    sf: 'barcode.viewfinder',
    material: 'qr-code-scanner',
  },
  'history': {
    sf: 'clock.arrow.circlepath',
    material: 'history',
  },
  'flame': {
    sf: 'flame',
    material: 'whatshot',
  },
  'fiber': {
    sf: 'heart.fill',
    material: 'grain',
  },
  'protein': {
    sf: 'dumbbell',
    material: 'fitness-center',
  },
  'carbs': {
    sf: 'leaf',
    material: 'restaurant',
  },
  'vegan': {
    sf: 'leaf',
    material: 'eco',
  },
  'fat': {
    sf: 'drop',
    material: 'opacity',
  },
  'polyphenol': {
    sf: 'flask',
    material: 'science',
  },
  'mineral': {
    sf: 'sparkles',
    material: 'diamond',
  },
  'vitamin': {
    sf: 'sun.max.fill',
    material: 'wb-sunny',
  },
  'pill': {
    sf: 'pills.fill',
    material: 'medication',
  },
  'microbiome': {
    sf: 'circle.grid.cross',
    material: 'bubble-chart',
  },
  'chart': {
    sf: 'chart.xyaxis.line',
    material: 'insights',
  },
  'trainingRunning': {
    sf: 'figure.run',
    material: 'directions-run',
  },
  'trainingGym': {
    sf: 'dumbbell',
    material: 'fitness-center',
  },
  'trainingCycling': {
    sf: 'bicycle',
    material: 'directions-bike',
  },
  'trainingWalking': {
    sf: 'figure.walk',
    material: 'directions-walk',
  },
  'smartphone': {
    sf: 'iphone',
    material: 'smartphone',
  },
  'moon': {
    sf: 'moon.fill',
    material: 'dark-mode',
  },
  'sunny': {
    sf: 'sun.max.fill',
    material: 'wb-sunny',
  },
  'public': {
    sf: 'globe',
    material: 'public',
  },
  'check': {
    sf: 'checkmark',
    material: 'check',
  },
  'checkCircleOutline': {
    sf: 'checkmark.circle',
    materialCommunity: 'check-circle-outline',
  },
  'checkCircle': {
    sf: 'checkmark.circle.fill',
    material: 'check-circle',
  },
  'checkboxBlankOutline': {
    sf: 'square',
    material: 'check-box-outline-blank',
  },
  'sync': {
    sf: 'arrow.triangle.2.circlepath',
    material: 'sync',
  },
  'settings': {
    sf: 'gearshape',
    material: 'settings',
  },
  'person': {
    sf: 'person.fill',
    material: 'person',
  },
  'book': {
    sf: 'book.closed',
    material: 'menu-book',
  },
  'shieldCheck': {
    sf: 'checkmark.shield.fill',
    material: 'verified-user',
    materialCommunity: 'shield-check',
  },
  'shield': {
    sf: 'shield.fill',
    material: 'shield',
  },
  'privacy': {
    sf: 'hand.raised.fill',
    material: 'privacy-tip',
  },
  'applelogo': {
    sf: 'applelogo',
    material: 'favorite',
  },
  'heart': {
    sf: 'heart',
    material: 'health-and-safety',
  },
  'lightbulb': {
    sf: 'lightbulb',
    material: 'lightbulb',
  },
  'link': {
    sf: 'link',
    material: 'link',
  },
  'info': {
    sf: 'info.circle',
    material: 'info-outline',
  },
  'warningOutline': {
    sf: 'exclamationmark.triangle',
    materialCommunity: 'alert-outline',
  },
  'warning': {
    sf: 'exclamationmark.triangle.fill',
    material: 'warning',
  },
  'error': {
    sf: 'exclamationmark.circle',
    material: 'error-outline',
  },
  'plus': {
    sf: 'plus',
    material: 'add',
  },
  'caffeine': {
    sf: 'cup.and.saucer.fill',
    material: 'coffee',
  },
  'alcohol': {
    sf: 'wineglass.fill',
    material: 'wine-bar',
  },
  'meal': {
    sf: 'fork.knife',
    material: 'restaurant',
  },
  'vegetables': {
    sf: 'carrot',
    material: 'eco',
    materialCommunity: 'carrot',
    useMaterialCommunityOnIOS: true,
  },
  'drink': {
    sf: 'cup.and.saucer.fill',
    material: 'local-drink',
  },
} as const satisfies Record<string, IconDefinition>;

export type IconSymbolName = keyof typeof ICON_SYMBOLS;
