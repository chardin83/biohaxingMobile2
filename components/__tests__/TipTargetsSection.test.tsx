import { act, fireEvent, render } from '@testing-library/react-native';
import { createInstance } from 'i18next';
import { initReactI18next } from 'react-i18next';
import { AccessibilityInfo, Linking } from 'react-native';

import TargetsSection from '@/app/(stack)/dashboard/area/[areaId]/details/sections/TargetsSection';
import englishTips from '@/locales/en/tips.json';
import swedishTips from '@/locales/sv/tips.json';
import { tips } from '@/locales/tips';
import { Colors } from '@/src/theme/Colors';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({ router: { push: (...args: unknown[]) => mockPush(...args) } }));

let mockWeight: number | undefined = 70;
let mockProteinGoal: number | undefined = 140;
let mockPlanned = false;
let mockMacroSetup = true;
let mockCalculatedMacros = false;
let mockTrackMacros = true;
jest.mock('@/src/context/StorageContext', () => ({
  useStorage: () => ({
    userProfile: {
      trackMacros: mockTrackMacros,
      nutritionGuideCompleted: mockMacroSetup,
      nutritionEnergySource: mockCalculatedMacros ? 'henry' : 'custom',
      nutritionDistribution: mockCalculatedMacros ? 'balanced' : 'custom',
      birthDate: '1980-01-01',
      heightCm: 170,
      biologicalSex: 'female',
      activityPal: 1.6,
      weightKg: mockWeight,
      nutritionGoals: { protein: mockProteinGoal, carbohydrates: 220, fat: 65 },
    },
    plans: { nutrition: mockPlanned ? [{ tipId: 'protein_rotation' }] : [] },
  }),
}));
beforeEach(() => {
  mockWeight = 70;
  mockProteinGoal = 140;
  mockPlanned = false;
  mockMacroSetup = true;
  mockCalculatedMacros = false;
  mockTrackMacros = true;
  mockPush.mockClear();
});

it.each(['weight', 'proteinGoal'])('warns about a planned goal with missing %s only until it can be tracked', async missing => {
  const tip = tips.find(item => item.id === 'protein_rotation')!;
  if (missing === 'weight') mockWeight = undefined;
  else mockProteinGoal = undefined;
  const screen = await render(<TargetsSection tip={tip} colors={Colors.light} t={t} />);
  expect(screen.queryByText('common:nutritionTargetSection.trackingUnavailable')).toBeNull();
  mockPlanned = true;
  await screen.rerender(<TargetsSection tip={tip} colors={Colors.light} t={t} />);
  expect(screen.getByText('common:nutritionTargetSection.trackingUnavailable')).toBeTruthy();
  mockWeight = 70;
  mockProteinGoal = 140;
  await screen.rerender(<TargetsSection tip={tip} colors={Colors.light} t={t} />);
  expect(screen.queryByText('common:nutritionTargetSection.trackingUnavailable')).toBeNull();
});

jest.mock('expo-router/react-navigation', () => ({ useTheme: () => ({ colors: jest.requireActual('@/src/theme/Colors').Colors.light }) }));
jest.mock('../ui/IconSymbol', () => ({ IconSymbol: () => null }));

const testI18n = createInstance();
beforeAll(async () => {
  await testI18n
    .use(initReactI18next)
    .init({ appendNamespaceToMissingKey: true, lng: 'en', fallbackLng: 'en', resources: { en: { tips: englishTips }, sv: { tips: swedishTips } } });
});

const t = (key: string | string[], options?: { defaultValue?: string; returnObjects?: boolean; lng?: string }) => {
  if (Array.isArray(key)) return options?.defaultValue ?? key[0];
  if (key.startsWith('tips:')) return testI18n.t(key, options ?? {});
  if (key === 'journal:nutritionLogger.macroLabels.protein') return 'Totalprotein';
  if (key.endsWith('.methionineCysteine')) return 'Metionin + cystein';
  if (key.endsWith('.phenylalanineTyrosine')) return 'Fenylalanin + tyrosin';
  return options?.defaultValue ?? key;
};

it.each(['habitTargets', 'activityTargets', 'hydrationTargets', 'fiberTargets'] as const)('shows %s with the target amount', async field => {
  const tip = tips.find(item => item[field]?.length);
  expect(tip).toBeDefined();
  const screen = await render(<TargetsSection tip={tip} colors={Colors.light} t={t} />);
  expect(screen.getByText('common:nutritionTargetSection.title')).toBeTruthy();
  const target = tip![field]![0];
  expect(
    screen.getAllByText(new RegExp(`${target.amount}.*${target.unit} / common:nutritionTargetSection.periods.${tip!.targetPeriod}`)).length
  ).toBeGreaterThan(0);
});

it('does not show an empty goal card', async () => {
  const tip = tips.find(item => !item.targetPeriod && !item.noNutritionTarget);
  expect(tip).toBeDefined();
  const screen = await render(<TargetsSection tip={tip} colors={Colors.light} t={t} />);
  expect(screen.queryByText('common:nutritionTargetSection.title')).toBeNull();
});

it('shows the CoQ10 explanation and scrolls to the first row in each citation', async () => {
  const tip = tips.find(item => item.id === 'coq10')!;
  const onFocusReference = jest.fn();
  jest.useFakeTimers();
  const accessibilityFocus = jest.spyOn(AccessibilityInfo, 'sendAccessibilityEvent').mockImplementation(() => {});
  const screen = await render(
    <TargetsSection
      tip={tip}
      colors={Colors.light}
      t={(key: string, options: object) => t(key, { ...options, lng: 'sv-SE' })}
      onFocusReference={onFocusReference}
    />
  );
  expect(screen.getByText(swedishTips.coq10.targets.summary)).toBeTruthy();
  expect(screen.queryByText(swedishTips.coq10.targets.description)).toBeNull();
  const label = 'common:nutritionTargetSection.goalInfo';
  const details = screen.getByRole('button', { name: label, expanded: false });
  await fireEvent.press(details);
  expect(screen.getByText(swedishTips.coq10.targets.description)).toBeTruthy();
  for (const citation of ['(1–4)', '(1)', '(5)']) {
    expect(screen.getByText(citation)).toHaveStyle({ color: Colors.light.primary });
  }
  const referencesLabel = 'common:nutritionTargetSection.references';
  expect(screen.queryAllByRole('link')).toHaveLength(0);
  await fireEvent.press(screen.getByText('(1–4)'));
  expect(screen.getByRole('button', { name: referencesLabel, expanded: true })).toBeTruthy();
  expect(screen.getAllByRole('link', { selected: true })).toHaveLength(4);
  await act(() => {
    jest.advanceTimersByTime(20);
  });
  expect(onFocusReference).toHaveBeenCalledTimes(1);
  await fireEvent.press(screen.getByText('(5)'));
  expect(screen.getByRole('link', { name: /Effects of coenzyme Q10 administration/, selected: true })).toBeTruthy();
  expect(screen.getAllByRole('link', { selected: true })).toHaveLength(1);
  await act(() => {
    jest.advanceTimersByTime(20);
  });
  expect(onFocusReference).toHaveBeenCalledTimes(2);
  expect(onFocusReference.mock.calls[0][0]).not.toBe(onFocusReference.mock.calls[1][0]);
  accessibilityFocus.mockRestore();
  jest.useRealTimers();
  const openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
  try {
    expect(screen.getAllByRole('link')).toHaveLength(5);
    for (const number of [1, 2, 3, 4, 5]) {
      expect(screen.getByText(`${number}.`)).toBeTruthy();
    }
    for (const { label: referenceLabel, url, authors, year } of tip.targets!.references!) {
      const attribution = `${authors} (${year})`;
      expect(screen.getByText(attribution)).toBeTruthy();
      await fireEvent.press(screen.getByRole('link', { name: `${attribution}. ${referenceLabel}` }));
      expect(openURL).toHaveBeenLastCalledWith(url);
    }
  } finally {
    openURL.mockRestore();
  }
  await fireEvent.press(screen.getByRole('button', { name: referencesLabel, expanded: true }));
  expect(screen.queryAllByRole('link')).toHaveLength(0);
  await fireEvent.press(screen.getByRole('button', { name: label, expanded: true }));
  expect(screen.queryByText(swedishTips.coq10.targets.description)).toBeNull();
  expect(screen.queryAllByRole('link')).toHaveLength(0);
});

it('uses newly registered languages and i18next fallback for target text', async () => {
  const tip = tips.find(item => item.id === 'coq10')!;
  const germanText = 'Forschungsbasierter Richtwert';
  testI18n.addResourceBundle('de', 'tips', { coq10: { targets: { summary: germanText, description: germanText } } });
  const screen = await render(<TargetsSection tip={tip} colors={Colors.light} t={(key: string, options: object) => t(key, { ...options, lng: 'de-DE' })} />);
  expect(screen.getByText(germanText)).toBeTruthy();

  const proteinTip = tips.find(item => item.id === 'protein_rotation')!;
  await screen.rerender(<TargetsSection tip={proteinTip} colors={Colors.light} t={(key: string, options: object) => t(key, { ...options, lng: 'de-DE' })} />);
  expect(screen.getByText(englishTips.protein_rotation.targets.description)).toBeTruthy();
});

it('shows the journal link only when the tip has a plan action', async () => {
  const tip = tips.find(item => item.habitTargets?.length);
  const onShowJournal = jest.fn();
  const screen = await render(<TargetsSection tip={tip} colors={Colors.light} t={t} />);
  expect(screen.queryByRole('link')).toBeNull();
  await screen.rerender(<TargetsSection tip={tip} colors={Colors.light} t={t} onShowJournal={onShowJournal} />);
  await fireEvent.press(screen.getByRole('link'));
  expect(onShowJournal).toHaveBeenCalledTimes(1);
});

it('shows premium information and opens Premium only for AI tracking targets', async () => {
  const aiTip = tips.find(item => item.trackingTargets?.some(target => target.aiInstruction));
  const regularTip = tips.find(item => item.habitTargets?.length);
  expect(aiTip).toBeDefined();
  const onDiscoverPremium = jest.fn();
  const screen = await render(<TargetsSection tip={aiTip} colors={Colors.light} t={t} onDiscoverPremium={onDiscoverPremium} />);
  expect(screen.getByText('common:nutritionTargetSection.premiumExplainer')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'common:premium.premium' }));
  expect(onDiscoverPremium).toHaveBeenCalledTimes(1);
  await screen.rerender(<TargetsSection tip={regularTip} colors={Colors.light} t={t} onDiscoverPremium={onDiscoverPremium} />);
  expect(screen.queryByText('common:nutritionTargetSection.premiumExplainer')).toBeNull();
  expect(screen.queryByRole('button', { name: 'common:premium.premium' })).toBeNull();
});

it('renders nine weight-based amino acid goals and updates them when weight changes', async () => {
  const tip = tips.find(item => item.id === 'protein_rotation')!;
  const screen = await render(<TargetsSection tip={tip} colors={Colors.light} t={t} />);
  expect(screen.getAllByText(/\d+ mg \/ common:nutritionTargetSection.periods.daily/)).toHaveLength(9);
  expect(screen.getByText('Metionin + cystein')).toBeTruthy();
  expect(screen.getByText('Fenylalanin + tyrosin')).toBeTruthy();
  expect(screen.getByText(englishTips.protein_rotation.targets.description)).toBeTruthy();
  expect(screen.getByText(/2730 mg/)).toBeTruthy();
  expect(screen.queryByText('common:nutritionTargetSection.enterWeight')).toBeNull();
  mockWeight = 80;
  await screen.rerender(<TargetsSection tip={tip} colors={Colors.light} t={t} />);
  expect(screen.getByText(/3120 mg/)).toBeTruthy();
});

it('asks for weight instead of displaying invented or zero goals', async () => {
  mockWeight = undefined;
  const tip = tips.find(item => item.id === 'protein_rotation')!;
  const screen = await render(<TargetsSection tip={tip} colors={Colors.light} t={t} />);
  expect(screen.getByText('common:nutritionTargetSection.weightRequired')).toBeTruthy();
  await fireEvent.press(screen.getByText('common:nutritionTargetSection.enterWeight'));
  expect(mockPush).toHaveBeenCalledWith('/(stack)/settings/person');
  expect(screen.queryAllByText(/\d+ mg \/ common:nutritionTargetSection.periods.daily/)).toHaveLength(0);
});

it('displays and updates total protein from the user nutrition goal', async () => {
  const tip = tips.find(item => item.id === 'protein_rotation')!;
  const screen = await render(<TargetsSection tip={tip} colors={Colors.light} t={t} />);
  expect(screen.getByText('Totalprotein')).toBeTruthy();
  expect(screen.getByText(/140.0 g/)).toBeTruthy();
  mockProteinGoal = 160;
  await screen.rerender(<TargetsSection tip={tip} colors={Colors.light} t={t} />);
  expect(screen.getByText(/160.0 g/)).toBeTruthy();
});

it('links to the person card nutrition goals and hides tracking when protein is unset', async () => {
  mockProteinGoal = undefined;
  const tip = tips.find(item => item.id === 'protein_rotation')!;
  const screen = await render(<TargetsSection tip={tip} colors={Colors.light} t={t} onShowJournal={jest.fn()} />);
  expect(screen.getByText('common:nutritionTargetSection.proteinGoalRequired')).toBeTruthy();
  expect(screen.queryByText('Totalprotein')).toBeNull();
  expect(screen.queryByText('common:nutritionTargetSection.showJournal')).toBeNull();
  await fireEvent.press(screen.getByText('common:nutritionTargetSection.setProteinGoal'));
  expect(mockPush).toHaveBeenCalledWith('/settings/nutrition');
  mockProteinGoal = 150;
  await screen.rerender(<TargetsSection tip={tip} colors={Colors.light} t={t} onShowJournal={jest.fn()} />);
  expect(screen.queryByText('common:nutritionTargetSection.setProteinGoal')).toBeNull();
  expect(screen.getByText('Totalprotein')).toBeTruthy();
  expect(screen.getByText('common:nutritionTargetSection.showJournal')).toBeTruthy();
});

it.each([
  'berberine',
  'ashwagandha_adaptogen',
  'astaxanthin_recovery_antioxidant',
  'reishi_mushroom',
  'rhodiola_adaptogen',
  'lions_mane_mushroom',
  'cordyceps_adaptogen',
  'chaga_mushroom',
  'glynac',
])('shows an explanatory target card without inventing a nutrition goal for %s', async tipId => {
  const tip = tips.find(item => item.id === tipId)!;
  const screen = await render(<TargetsSection tip={tip} colors={Colors.light} t={t} />);
  expect(tip.targetPeriod).toBeUndefined();
  expect(screen.getByText('common:nutritionTargetSection.title')).toBeTruthy();
  expect(screen.getByText('common:nutritionTargetSection.noNutritionTarget')).toBeTruthy();
  expect(screen.queryByText(/common:nutritionTargetSection.periods/)).toBeNull();
});

it('uses the saved macro goal for 65+ and links to setup until macros are configured', async () => {
  const tip = tips.find(item => item.id === 'protein_older_adults')!;
  const screen = await render(<TargetsSection tip={tip} colors={Colors.light} t={t} />);
  expect(screen.getByText(/140.*g \/ common:nutritionTargetSection.periods.daily/)).toBeTruthy();
  mockMacroSetup = false;
  await screen.rerender(<TargetsSection tip={tip} colors={Colors.light} t={t} />);
  expect(screen.queryByText(/140.*g/)).toBeNull();
  expect(screen.getByText('common:nutritionTargetSection.macroSetupRequired')).toBeTruthy();
  await fireEvent.press(screen.getByText('common:nutritionTargetSection.setMacroGoals'));
  expect(mockPush).toHaveBeenCalledWith('/settings/nutrition');
});

it('shows all calculated macros and blocks them when the user switches to custom goals', async () => {
  const tip = tips.find(item => item.id === 'profile_macro_goals')!;
  mockCalculatedMacros = true;
  const screen = await render(<TargetsSection tip={tip} colors={Colors.light} t={t} />);
  for (const amount of [140, 220, 65]) {
    expect(screen.getByText(new RegExp(`${amount}.*g / common:nutritionTargetSection.periods.daily`))).toBeTruthy();
  }
  mockCalculatedMacros = false;
  await screen.rerender(<TargetsSection tip={tip} colors={Colors.light} t={t} />);
  expect(screen.queryByText(/140.*g/)).toBeNull();
  expect(screen.queryByText(/220.*g/)).toBeNull();
  expect(screen.getByText('common:nutritionTargetSection.setMacroGoals')).toBeTruthy();
});

it.each([
  ['oat_barley_beta_glucans_ldl', 'beta_glucans', 3],
  ['psyllium_ldl', 'psyllium', 5.2],
] as const)('shows a single daily gram goal for %s', async (id, key, amount) => {
  const tip = tips.find(item => item.id === id)!;
  const screen = await render(
    <TargetsSection
      tip={tip}
      colors={Colors.light}
      t={(translationKey: string, options?: { defaultValue?: string }) => (translationKey.startsWith('journal:') ? translationKey : t(translationKey, options))}
    />
  );
  expect(screen.getByText(`journal:nutritionLogger.fiberLabels.${key}`)).toBeTruthy();
  expect(screen.getByText(`${amount.toFixed(1)} g / common:nutritionTargetSection.periods.daily`)).toBeTruthy();
  expect(screen.queryByText('journal:nutritionLogger.fiberLabels.fiber_total')).toBeNull();
});

it('links disabled tracking to the existing macro card from tip details', async () => {
  mockCalculatedMacros = true;
  mockTrackMacros = false;
  const tip = tips.find(item => item.id === 'profile_macro_goals')!;
  const screen = await render(<TargetsSection tip={tip} colors={Colors.light} t={t} />);
  expect(screen.queryByText('common:nutritionTargetSection.setMacroGoals')).toBeNull();
  expect(screen.queryByText('common:nutritionTargetSection.macroSetupRequired')).toBeNull();
  await fireEvent.press(screen.getByText('common:nutritionGoals.logger.track'));
  expect(mockPush).toHaveBeenCalledWith({
    pathname: '/(tabs)/journal',
    params: { openTab: 'meal', focusTipId: 'macro-goals-settings', focusRequestId: expect.any(String) },
  });
});
