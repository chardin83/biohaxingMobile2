import { fireEvent, render } from '@testing-library/react-native';

import NutritionBreakdown from '../NutritionBreakdown';

let mockTrialsRemaining = 3;
jest.mock('@/hooks/nutrition/useFreePhotoAnalysesRemaining', () => ({ useFreePhotoAnalysesRemaining: () => mockTrialsRemaining }));

let mockPremium = false;
jest.mock('@/constants/Premium', () => ({
  get PREMIUM() {
    return mockPremium;
  },
}));
jest.mock('expo-router/react-navigation', () => ({
  useTheme: () => ({ colors: { infoWeak: '#eef7ff', infoDefault: '#cde7ff', goldTransparent: '#fff7df', goldSoft: '#eac66a' } }),
}));
jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    i18n: { language: 'sv' },
    t: (key: string, options?: { value?: number; name?: string }) =>
      key.endsWith('.microbiomeInfo') ? `Information om ${options?.name}` :
      key.endsWith('.calories')
        ? `Kalorier: ${options?.value} kcal`
        : key.endsWith('.polyphenols')
          ? `Polyfenoler: ${options?.value} mg`
          : key.endsWith('.minerals')
            ? `Mineraler: ${options?.value} mg`
            : key.endsWith('.vitamins')
              ? `Vitaminer: ${options?.value} mg`
              : key.endsWith('.caffeineAmount')
                ? `Koffein: ${options?.value} mg`
                : key,
  }),
}));
jest.mock('../ThemedText', () => ({ ThemedText: require('react-native').Text }));
jest.mock('../ThemedModal', () => ({ ThemedModal: ({ children, visible }: any) => (visible ? children : null) }));
jest.mock('../ui/IconSymbol', () => ({ IconSymbol: () => null }));
jest.mock('../ui/PremiumOffer', () => () => {
  const { Text } = require('react-native');
  return <Text>Premium offer</Text>;
});
jest.mock('../ui/MicrobiomeDetailsBottomSheet', () => ({ bacteriaId, onDismiss }: { bacteriaId: string; onDismiss: () => void }) => {
  const { Text } = require('react-native');
  return <Text onPress={onDismiss}>Info: {bacteriaId}</Text>;
});
jest.mock('../journal/AlcoholInfoBottomSheet', () => () => null);

beforeEach(() => {
  mockTrialsRemaining = 3;
  mockPremium = false;
});

const nutrition = { name: 'Lunch', calories: 200, protein: 10, carbohydrates: 20, fat: 5, fiber: 3 };

test('shows the extra nutrient headings even without data and highlights Biohaxing values in blue', async () => {
  const screen = await render(<NutritionBreakdown nutrition={nutrition} keyPrefix="test" />);
  expect(screen.getByText('journal:nutritionLogger.microbiomeTitle')).toBeTruthy();
  expect(screen.getByText('Mineraler')).toBeTruthy();
  expect(screen.getByText('Vitaminer')).toBeTruthy();
  expect(screen.getByText('Polyfenoler')).toBeTruthy();
  expect(screen.getByText('Koffein')).toBeTruthy();
  for (const id of ['nutrition-biohaxing-extras']) {
    expect(require('react-native').StyleSheet.flatten(screen.getByTestId(id).props.style).backgroundColor).toBe('#eef7ff');
  }
  await fireEvent.press(screen.getByText('journal:nutritionLogger.microbiomeTitle'));
  expect(screen.getByText('journal:nutritionLogger.extraNutritionMissing')).toBeTruthy();
  expect(screen.getAllByText('—').length).toBeGreaterThan(0);
});

test('protein opens a blue Biohaxing panel even when amino acid values are missing', async () => {
  const screen = await render(<NutritionBreakdown nutrition={nutrition} keyPrefix="test" />);
  expect(screen.queryByTestId('nutrition-amino-acids')).toBeNull();
  await fireEvent.press(screen.getByText('journal:nutritionLogger.protein'));
  const panel = screen.getByTestId('nutrition-amino-acids');
  expect(require('react-native').StyleSheet.flatten(panel.props.style).backgroundColor).toBe('#eef7ff');
  expect(screen.getByText('journal:nutritionLogger.aminoAcidsBiohaxingInfo')).toBeTruthy();
  expect(screen.getByText('journal:nutritionLogger.extraNutritionMissing')).toBeTruthy();
  await fireEvent.press(screen.getByText('journal:nutritionLogger.protein'));
  expect(screen.queryByTestId('nutrition-amino-acids')).toBeNull();
});

test('protein shows the existing amino acid amounts in the blue panel', async () => {
  const screen = await render(<NutritionBreakdown nutrition={{ ...nutrition, aminoAcidsByType: { lysine: 1200 } }} keyPrefix="test" />);
  await fireEvent.press(screen.getByText('journal:nutritionLogger.protein'));
  expect(screen.getByText(/aminoAcidLabels.lysine.*1.2 g/)).toBeTruthy();
  expect(screen.queryByText('journal:nutritionLogger.extraNutritionMissing')).toBeNull();
});

test('all extra panels turn gold once Premium and trial access are unavailable', async () => {
  mockTrialsRemaining = 0;
  const screen = await render(<NutritionBreakdown nutrition={nutrition} keyPrefix="test" />);
  for (const id of ['nutrition-biohaxing-extras']) {
    expect(require('react-native').StyleSheet.flatten(screen.getByTestId(id).props.style).backgroundColor).toBe('#fff7df');
  }
  await fireEvent.press(screen.getByText('journal:nutritionLogger.protein'));
  expect(require('react-native').StyleSheet.flatten(screen.getByTestId('nutrition-amino-acids').props.style).backgroundColor).toBe('#fff7df');
  expect(
    screen.getByTestId('nutrition-extras-premium-footer').queryAll(node => node.props.children === 'journal:nutritionLogger.biohaxingPremiumRequired').length
  ).toBeGreaterThan(0);
});

test('active Premium keeps the panels blue even when no trial analyses remain', async () => {
  mockTrialsRemaining = 0;
  mockPremium = true;
  const screen = await render(<NutritionBreakdown nutrition={nutrition} keyPrefix="test" />);
  expect(require('react-native').StyleSheet.flatten(screen.getByTestId('nutrition-biohaxing-extras').props.style).backgroundColor).toBe('#eef7ff');
  await fireEvent.press(screen.getByText('journal:nutritionLogger.protein'));
  expect(require('react-native').StyleSheet.flatten(screen.getByTestId('nutrition-amino-acids').props.style).backgroundColor).toBe('#eef7ff');
  expect(screen.queryByText('journal:nutritionLogger.biohaxingPremiumRequired')).toBeNull();
});

test('keeps vitamins and minerals outside the shared panel with one shared Premium link and separate links for amino acids and fiber', async () => {
  mockTrialsRemaining = 0;
  const screen = await render(<NutritionBreakdown nutrition={nutrition} keyPrefix="test" />);
  const panel = screen.getByTestId('nutrition-biohaxing-extras');
  for (const id of ['nutrition-microbiome', 'nutrition-polyphenols']) {
    expect(panel.queryAll(node => node.props.testID === id).length).toBeGreaterThan(0);
    expect(require('react-native').StyleSheet.flatten(screen.getByTestId(id).props.style)?.backgroundColor).toBeUndefined();
  }
  for (const label of [
    'Mineraler',
    'Vitaminer',
    'Polyfenoler',
    'journal:nutritionLogger.microbiomeTitle',
    'journal:nutritionLogger.protein',
    'journal:nutritionLogger.fiber',
  ]) {
    await fireEvent.press(screen.getByText(label));
  }
  expect(screen.queryByText('journal:nutritionLogger.extraNutritionMissing')).toBeNull();
  expect(screen.getByText('journal:nutritionLogger.microbiomeBiohaxingInfo')).toBeTruthy();
  expect(screen.getByText('journal:nutritionLogger.mineralsBiohaxingInfo')).toBeTruthy();
  expect(screen.getByText('journal:nutritionLogger.vitaminsBiohaxingInfo')).toBeTruthy();
  expect(screen.getAllByLabelText('common:premium.premium')).toHaveLength(3);
  expect(panel.queryAll(node => node.props.accessibilityLabel === 'common:premium.premium' && node.props.accessibilityRole === 'button').length).toBeGreaterThan(
    0
  );
  await fireEvent.press(screen.getAllByLabelText('common:premium.premium')[0]);
  expect(screen.getByText('Premium offer')).toBeTruthy();
});

test('blue mineral and vitamin sections show descriptions and invite the extra analysis when values are missing', async () => {
  const screen = await render(<NutritionBreakdown nutrition={nutrition} keyPrefix="test" />);
  await fireEvent.press(screen.getByText('Mineraler'));
  await fireEvent.press(screen.getByText('Vitaminer'));
  expect(screen.getByText('journal:nutritionLogger.mineralsBiohaxingInfo')).toBeTruthy();
  expect(screen.getByText('journal:nutritionLogger.vitaminsBiohaxingInfo')).toBeTruthy();
  expect(screen.getAllByText('journal:nutritionLogger.extraNutritionMissing')).toHaveLength(2);
});

test('catalog nutrition stays blue and shows values without Premium offers or analysis explanations', async () => {
  mockTrialsRemaining = 0;
  const screen = await render(
    <NutritionBreakdown nutrition={{ ...nutrition, aminoAcidsByType: { lysine: 1200 }, mineralsByType: { iron: 2 } }} keyPrefix="catalog" existingDataOnly />
  );
  expect(require('react-native').StyleSheet.flatten(screen.getByTestId('nutrition-biohaxing-extras').props.style).backgroundColor).toBe('#eef7ff');
  for (const label of [
    'Mineraler',
    'Vitaminer',
    'Polyfenoler',
    'journal:nutritionLogger.microbiomeTitle',
    'journal:nutritionLogger.protein',
  ]) {
    await fireEvent.press(screen.getByText(label));
  }
  expect(screen.queryByLabelText('common:premium.premium')).toBeNull();
  expect(screen.queryByText('journal:nutritionLogger.extraNutritionMissing')).toBeNull();
  expect(screen.queryByText(/BiohaxingInfo$/)).toBeNull();
  expect(screen.getByText(/aminoAcidLabels.lysine.*1.2 g/)).toBeTruthy();
  expect(screen.getByText(/mineralLabels.iron.*2.0 mg/)).toBeTruthy();
});

test('active Premium hides promotional descriptions but still explains missing values', async () => {
  mockPremium = true;
  mockTrialsRemaining = 0;
  const screen = await render(<NutritionBreakdown nutrition={nutrition} keyPrefix="premium" />);
  for (const label of [
    'Mineraler',
    'Vitaminer',
    'Polyfenoler',
    'journal:nutritionLogger.microbiomeTitle',
    'journal:nutritionLogger.protein',
    'journal:nutritionLogger.fiber',
  ]) {
    await fireEvent.press(screen.getByText(label));
  }
  expect(screen.queryByText(/BiohaxingInfo$/)).toBeNull();
  expect(screen.queryByLabelText('common:premium.premium')).toBeNull();
  expect(screen.getAllByText('journal:nutritionLogger.extraNutritionMissing')).toHaveLength(6);
});

test('caffeine and alcohol remain outside the Premium panel', async () => {
  const screen = await render(<NutritionBreakdown nutrition={{ ...nutrition, caffeineMg: 80, alcoholGrams: 10 }} keyPrefix="test" />);
  const panel = screen.getByTestId('nutrition-biohaxing-extras');
  for (const id of ['nutrition-caffeine', 'nutrition-alcohol', 'nutrition-minerals', 'nutrition-vitamins']) {
    expect(screen.getByTestId(id)).toBeTruthy();
    expect(panel.queryAll(node => node.props.testID === id)).toHaveLength(0);
  }
});

test('marks AI values beside calories, caffeine and alcohol outside the premium panel', async () => {
  const screen = await render(
    <NutritionBreakdown
      nutrition={{ ...nutrition, caffeineMg: 80, alcoholGrams: 0, aiEstimatedNutrients: ['calories', 'caffeineMg', 'alcoholGrams'] }}
      keyPrefix="ai"
    />
  );
  expect(screen.getAllByLabelText('journal:nutritionLogger.aiEstimatedValue')).toHaveLength(3);
  const panel = screen.getByTestId('nutrition-biohaxing-extras');
  expect(panel.queryAll(node => node.props.accessibilityLabel === 'journal:nutritionLogger.aiEstimatedValue')).toHaveLength(0);
  await screen.rerender(<NutritionBreakdown nutrition={{ ...nutrition, caffeineMg: 80, alcoholGrams: 0 }} keyPrefix="label" />);
  expect(screen.queryByLabelText('journal:nutritionLogger.aiEstimatedValue')).toBeNull();
});

test('shows registered micronutrients even without premium and preserves explicit zero', async () => {
  mockTrialsRemaining = 0;
  const screen = await render(
    <NutritionBreakdown
      nutrition={{ ...nutrition, vitaminsByType: { vitamin_c: 80, vitamin_b12: 0.0025 }, mineralsByType: { calcium: 120, iron: 0 } }}
      keyPrefix="off"
    />
  );
  await fireEvent.press(screen.getByText('Mineraler'));
  await fireEvent.press(screen.getByText('Vitaminer'));
  expect(screen.getByText(/mineralLabels.calcium.*120.0 mg/)).toBeTruthy();
  expect(screen.getByText(/mineralLabels.iron.*0.0 mg/)).toBeTruthy();
  expect(screen.getByText(/vitaminLabels.vitamin_c.*80 mg/)).toBeTruthy();
  expect(screen.getByText(/vitaminLabels.vitamin_b12.*0.0025 mg/)).toBeTruthy();
  expect(screen.queryByText('journal:nutritionLogger.extraNutritionMissing')).toBeNull();
});

test('marks only AI-completed individual vitamins and minerals and their headings', async () => {
  const screen = await render(
    <NutritionBreakdown
      nutrition={{
        ...nutrition,
        vitaminsByType: { vitamin_c: 80, vitamin_d: 0.01 },
        mineralsByType: { calcium: 120, iron: 2 },
        aiEstimatedVitamins: ['vitamin_d'],
        aiEstimatedMinerals: ['iron'],
      }}
      keyPrefix="micros"
    />
  );
  expect(screen.getAllByLabelText('journal:nutritionLogger.aiEstimatedValue')).toHaveLength(2);
  await fireEvent.press(screen.getByText('Vitaminer'));
  await fireEvent.press(screen.getByText('Mineraler'));
  expect(screen.getAllByLabelText('journal:nutritionLogger.aiEstimatedValue')).toHaveLength(4);
  const vitaminC = screen.getByText(/vitaminLabels.vitamin_c.*80 mg/);
  expect(vitaminC.parent?.queryAll(node => node.props.accessibilityLabel === 'journal:nutritionLogger.aiEstimatedValue')).toHaveLength(0);
  await screen.rerender(<NutritionBreakdown nutrition={{ ...nutrition, vitaminsByType: { vitamin_c: 80 }, mineralsByType: { calcium: 120 } }} keyPrefix="micros" />);
  expect(screen.queryByLabelText('journal:nutritionLogger.aiEstimatedValue')).toBeNull();
});

test.each([
  ['spermidine', 'journal:nutritionLogger.bioactiveCompounds', /spermidineAmount/],
  ['zinc', 'Mineraler', /mineralLabels.zinc.*—/],
  ['vitamin_c', 'Vitaminer', /vitaminLabels.vitamin_c.*—/],
  ['coq10', 'journal:nutritionLogger.bioactiveCompounds', /coq10Amount/],
  ['lysine', 'journal:nutritionLogger.protein', /aminoAcidLabels.lysine.*—/],
] as const)('opens the group for %s and shows its target row', async (focusedNutrient, heading, row) => {
  const screen = await render(<NutritionBreakdown nutrition={nutrition} keyPrefix="test" existingDataOnly focusedNutrient={focusedNutrient} />);
  expect(screen.getByRole('button', { name: heading, expanded: true })).toBeTruthy();
  expect(screen.getByText(row)).toBeTruthy();
});

test('microbiome shows only named bacteria, even for older meals with nutrient and food lists', async () => {
  mockPremium = true;
  const legacy = { linkedNutrients: ['Kostfibrer', 'Polyfenoler'], likelyFoods: ['Blåbär'], supportLevel: 'medium' as const };
  const screen = await render(<NutritionBreakdown keyPrefix="meal" nutrition={{ ...nutrition, microbiomeSupport: [
    { ...legacy, microbe: 'Bifidobacterium' },
    { ...legacy, microbe: 'Faecalibacterium prausnitzii' },
    { ...legacy, microbe: 'Kostfibrer' },
    { ...legacy, microbe: 'Tarmbakterier' },
    { ...legacy, microbe: 'Akkermansia', supportLevel: 'low' },
    { ...legacy, microbe: 'Roseburia', supportLevel: 'unknown' },
  ] }} />);
  await fireEvent.press(screen.getByText('journal:nutritionLogger.microbiomeTitle'));
  expect(screen.getByText('Bifidobacterium')).toBeTruthy();
  expect(screen.getByText('journal:nutritionLogger.microbiomeLowEvidence')).toBeTruthy();
  for (const name of ['Bifidobacterium', 'Akkermansia']) {
    await fireEvent.press(screen.getByText(name));
    await fireEvent.press(screen.getByText(`Info: ${name}`));
    expect(screen.queryByText(`Info: ${name}`)).toBeNull();
  }
  expect(screen.queryByText(/Faecalibacterium/)).toBeNull();
  expect(screen.queryByText(/Kostfibrer|Blåbär|Tarmbakterier|Roseburia|linkedNutrients/)).toBeNull();
});

test.each([{ analysisTier: 'premium' as const }, { analysisTier: 'trial' as const }, { analysisCompleted: true }])(
  'a completed analysis does not prompt another analysis (%j)',
  async status => {
    mockPremium = status.analysisTier !== 'trial';
    const screen = await render(<NutritionBreakdown nutrition={{ ...nutrition, ...status, microbiomeSupport: [] }} keyPrefix="review" />);
    await fireEvent.press(screen.getByText('journal:nutritionLogger.microbiomeTitle'));
    expect(screen.queryByText('journal:nutritionLogger.analysisValueMissing')).toBeNull();
    expect(screen.queryByText('journal:nutritionLogger.microbiomeBiohaxingInfo')).toBeNull();
    await fireEvent.press(screen.getByText('Mineraler'));
    expect(screen.getByText('journal:nutritionLogger.analysisValueMissing')).toBeTruthy();
    expect(screen.queryByText('journal:nutritionLogger.extraNutritionMissing')).toBeNull();
  }
);

test('saved meals show a dash in the fiber panel only when there are no fiber details', async () => {
  const title = 'journal:nutritionLogger.fiber';
  const screen = await render(
    <NutritionBreakdown nutrition={{ ...nutrition, fiberByType: { fiber_total: 3 } }} keyPrefix="meal" existingDataOnly />
  );
  const initialDashes = screen.getAllByText('—').length;
  await fireEvent.press(screen.getByRole('button', { name: title }));
  expect(screen.getAllByText('—')).toHaveLength(initialDashes + 1);
  await screen.rerender(
    <NutritionBreakdown nutrition={{ ...nutrition, fiberSubtypeTotals: { pectin: 1 } }} keyPrefix="meal" existingDataOnly />
  );
  expect(screen.getAllByText('—')).toHaveLength(initialDashes);
  expect(screen.getAllByText(/fiberSubtypeLabels.pectin/).length).toBeGreaterThan(0);
});

test('daily carotenoids show a Premium total and the combined lutein and zeaxanthin amount', async () => {
  mockPremium = true;
  const daily = { ...nutrition, carotenoidsByType: { lutein_zeaxanthin: 0.906, beta_carotene: 0.066 } };
  const screen = await render(<NutritionBreakdown nutrition={daily} keyPrefix="daily" existingDataOnly />);
  expect(screen.getByText('972 µg')).toBeTruthy();
  await fireEvent.press(screen.getByText('journal:nutritionLogger.carotenoids'));
  expect(screen.getByText(/lutein_zeaxanthin.*906 µg/)).toBeTruthy();
});

test('daily carotenoid amounts stay private without Premium even with trial analyses left', async () => {
  const daily = { ...nutrition, carotenoidsByType: { lutein_zeaxanthin: 0.906 } };
  const screen = await render(<NutritionBreakdown nutrition={daily} keyPrefix="daily" existingDataOnly />);
  await fireEvent.press(screen.getByText('journal:nutritionLogger.carotenoids'));
  expect(screen.getByText('journal:nutritionLogger.carotenoidsPremium')).toBeTruthy();
  expect(screen.queryByText(/906 µg/)).toBeNull();
});

test('Premium distinguishes missing carotenoid data from a measured zero', async () => {
  mockPremium = true;
  const screen = await render(<NutritionBreakdown nutrition={nutrition} keyPrefix="daily" existingDataOnly />);
  await fireEvent.press(screen.getByText('journal:nutritionLogger.carotenoids'));
  expect(screen.getByText('journal:nutritionLogger.carotenoidsMissing')).toBeTruthy();
  await screen.rerender(<NutritionBreakdown nutrition={{ ...nutrition, carotenoidsByType: { lycopene: 0 } }} keyPrefix="daily" existingDataOnly />);
  expect(screen.queryByText('journal:nutritionLogger.carotenoidsMissing')).toBeNull();
  expect(screen.getByText(/lycopene.*0 µg/)).toBeTruthy();
});
