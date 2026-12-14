import { fireEvent, render, renderHook, waitFor } from '@testing-library/react-native';
import React from 'react';

import NutritionPage from '@/app/(stack)/settings/nutrition';
import NutritionDistributionStep from '@/components/NutritionDistributionStep';
import NutritionEnergySummary from '@/components/NutritionEnergySummary';
import { useMacros } from '@/hooks/nutrition/useMacros';
import { calculateEnergyNeeds } from '@/utils/energyNeeds';

const mockUpdateProfile = jest.fn();
const mockDismissTo = jest.fn();
const mockPush = jest.fn();
const mockReplace = jest.fn();
let mockProfile = {};

jest.mock('@/src/context/StorageContext', () => ({
  useStorage: () => ({ userProfile: mockProfile, updateUserProfile: mockUpdateProfile }),
}));
jest.mock('expo-router', () => ({
  router: {
    dismissTo: (...args: unknown[]) => mockDismissTo(...args),
    push: (...args: unknown[]) => mockPush(...args),
    replace: (...args: unknown[]) => mockReplace(...args),
  },
}));
jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'sv' } }) }));
jest.mock('expo-router/react-navigation', () => ({
  useTheme: () => ({ colors: jest.requireActual('@/src/theme/Colors').Colors.light }),
  useFocusEffect: (callback: () => void) => require('react').useEffect(callback, [callback]),
}));
jest.mock('@/components/NutritionPersonalDetails', () => () => {
  const { Text } = require('react-native');
  return <Text>guide</Text>;
});
jest.mock('@/components/PersonalDetailsSettings', () => ({ errors }: { errors?: Record<string, string | undefined> }) => {
  const { View, Text } = require('react-native');
  return <View>{Object.entries(errors ?? {}).map(([key, error]) => (error ? <Text key={key}>{`${key}: ${error}`}</Text> : null))}</View>;
});
jest.mock('@/components/NutritionSettings', () => () => {
  const { Text } = require('react-native');
  return <Text>goals</Text>;
});
jest.mock(
  '@/components/ui/Container',
  () =>
    ({ children, footer, onBackPress }: { children: React.ReactNode; footer: React.ReactNode; onBackPress?: () => void }) => {
      const { View, Pressable, Text } = require('react-native');
      return (
        <View>
          {onBackPress && (
            <Pressable onPress={onBackPress}>
              <Text>back</Text>
            </Pressable>
          )}
          {children}
          {footer}
        </View>
      );
    }
);
jest.mock('@/components/ui/AppButton', () => ({ title, onPress, disabled }: { title: string; onPress: () => void; disabled: boolean }) => {
  const { Pressable, Text } = require('react-native');
  return (
    <Pressable onPress={onPress} disabled={disabled}>
      <Text>{title}</Text>
    </Pressable>
  );
});
jest.mock('@/components/ui/Notice', () => () => null);
jest.mock('@/components/HenryInfoNotice', () => () => null);
jest.mock('@/components/ui/IconSymbol', () => ({ IconSymbol: () => null }));

describe('nutrition guide completion', () => {
  beforeEach(() => {
    mockProfile = { birthDate: '1990-01-01', weightKg: 70, heightCm: 170, biologicalSex: 'female', activityPal: 1.6 };
    jest.clearAllMocks();
    mockUpdateProfile.mockReset().mockResolvedValue({});
  });

  it('shows the guide on the first visit and goals after completion', async () => {
    const { getByText, rerender } = await render(<NutritionPage />);
    expect(getByText('guide')).toBeTruthy();
    mockProfile = { nutritionGuideCompleted: true };
    await rerender(<NutritionPage />);
    expect(getByText('goals')).toBeTruthy();
    mockProfile = { nutritionGuideSkipped: true };
    await rerender(<NutritionPage />);
    expect(getByText('goals')).toBeTruthy();
  });

  it('saves completion before leaving the fourth step', async () => {
    mockUpdateProfile.mockResolvedValueOnce({ nutritionGuideCompleted: true });
    const { getByText } = await render(<NutritionDistributionStep />);
    await fireEvent.press(getByText('onboarding.finish'));
    await waitFor(() => expect(mockDismissTo).toHaveBeenCalledWith('/settings/nutrition'));
    expect(mockUpdateProfile).toHaveBeenCalledWith(
      expect.objectContaining({ nutritionGuideCompleted: true, nutritionDistribution: 'balanced', nutritionGoals: expect.any(Object) })
    );
  });

  it('recalculates and saves balanced macros after the age changes while the guide is mounted', async () => {
    const { result } = await renderHook(useMacros);
    const profile = {
      weightKg: 70,
      heightCm: 170,
      biologicalSex: 'female' as const,
      activityPal: 1.6,
      nutritionDistribution: 'balanced' as const,
      nutritionGoals: { protein: 75, carbohydrates: 275, fat: 67 },
    };
    mockProfile = { ...profile, birthDate: '1990-01-01' };
    const screen = await render(<NutritionDistributionStep />);
    const seniorProfile = { ...profile, birthDate: '1950-01-01' };
    mockProfile = seniorProfile;
    await screen.rerender(<NutritionDistributionStep />);
    const expected = result.current.goalsForDistribution(
      'balanced',
      calculateEnergyNeeds(seniorProfile)!.total,
      seniorProfile.weightKg,
      seniorProfile.birthDate
    );
    expect(screen.getByText(String(expected.protein))).toBeTruthy();
    await fireEvent.press(screen.getByText('onboarding.finish'));
    await waitFor(() =>
      expect(mockUpdateProfile).toHaveBeenCalledWith({
        nutritionGoals: expected,
        nutritionDistribution: 'balanced',
        nutritionEnergySource: 'henry',
        nutritionGuideCompleted: true,
      })
    );
  });

  it('stays in the guide and shows an error if saving fails', async () => {
    mockUpdateProfile.mockRejectedValueOnce(new Error('save failed'));
    const { getByText } = await render(<NutritionDistributionStep />);
    await fireEvent.press(getByText('onboarding.finish'));
    await waitFor(() => expect(getByText('nutritionGoals.summary.saveError')).toBeTruthy());
    expect(mockDismissTo).not.toHaveBeenCalled();
  });
  it('continues from the summary to distribution without completing the guide', async () => {
    const { getByText } = await render(<NutritionEnergySummary />);
    await fireEvent.press(getByText('onboarding.continue'));
    expect(mockPush).toHaveBeenCalledWith('/settings/nutrition-distribution');
    expect(mockUpdateProfile).not.toHaveBeenCalled();
  });

  it('cannot finish the guide without the required personal details', async () => {
    mockProfile = {};
    const { getByText } = await render(<NutritionDistributionStep />);
    await fireEvent.press(getByText('onboarding.finish'));
    expect(mockUpdateProfile).not.toHaveBeenCalled();
  });

  it('marks all four missing fields required and allows continuing once they are filled', async () => {
    const PersonalStep = jest.requireActual('@/components/NutritionPersonalDetails').default;
    mockProfile = {};
    const screen = await render(<PersonalStep />);
    expect(screen.queryByText('age: labeledInput.requiredError')).toBeNull();
    await fireEvent.press(screen.getByText('onboarding.continue'));
    for (const field of ['age', 'weight', 'height', 'sex']) expect(screen.getByText(`${field}: labeledInput.requiredError`)).toBeTruthy();
    expect(mockPush).not.toHaveBeenCalled();
    mockProfile = { birthDate: '1990-01-01', weightKg: 70, heightCm: 170, biologicalSex: 'female' };
    await screen.rerender(<PersonalStep />);
    expect(screen.queryByText('weight: labeledInput.requiredError')).toBeNull();
    await fireEvent.press(screen.getByText('onboarding.continue'));
    expect(mockPush).toHaveBeenCalledWith('/settings/nutrition-activity');
  });

  it('opens manual goals without requiring personal details or saving default goals', async () => {
    const PersonalStep = jest.requireActual('@/components/NutritionPersonalDetails').default;
    mockProfile = {};
    const screen = await render(<PersonalStep />);
    await fireEvent.press(screen.getByText('nutritionGoals.manualTitle'));
    expect(mockPush).toHaveBeenCalledWith('/settings/nutrition-manual');
    expect(mockUpdateProfile).not.toHaveBeenCalled();
    expect(screen.queryByText('age: labeledInput.requiredError')).toBeNull();
  });

  it('allows continuing from personal details when intersex is selected', async () => {
    const PersonalStep = jest.requireActual('@/components/NutritionPersonalDetails').default;
    mockProfile = { birthDate: '1990-01-01', weightKg: 70, heightCm: 170, biologicalSex: 'intersex' };
    const screen = await render(<PersonalStep />);
    await fireEvent.press(screen.getByText('onboarding.continue'));
    expect(mockPush).toHaveBeenCalledWith('/settings/nutrition-activity');
    expect(screen.queryByText('sex: labeledInput.requiredError')).toBeNull();
  });

  it('allows continuing from the summary to manual targets for intersex', async () => {
    mockProfile = { birthDate: '1990-01-01', weightKg: 70, heightCm: 170, biologicalSex: 'intersex', activityPal: 1.6 };
    const screen = await render(<NutritionEnergySummary />);
    expect(screen.queryByText('onboarding.continue')).toBeNull();
    await fireEvent.press(screen.getByText('nutritionGoals.endGuide'));
    expect(mockPush).toHaveBeenCalledWith('/settings/nutrition-manual');
  });

  it('saves manual calories and macros without personal details and skips the guide after saving', async () => {
    const ManualSettings = jest.requireActual('@/components/NutritionSettings').ManualNutritionSettings;
    mockProfile = {};
    mockUpdateProfile.mockResolvedValueOnce({});
    const screen = await render(<ManualSettings />);
    await fireEvent.changeText(screen.getByLabelText('nutritionGoals.totalEnergy'), '2400');
    await fireEvent.press(screen.getByText('general.save'));
    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/settings/nutrition'));
    const saved = mockUpdateProfile.mock.calls.find(([updates]) => updates.nutritionGoals)?.[0];
    expect(saved.nutritionGuideCompleted).toBe(true);
    expect(saved.nutritionDistribution).toBe('balanced');
    const { protein, carbohydrates, fat } = saved.nutritionGoals;
    expect(Math.abs(protein * 4 + carbohydrates * 4 + fat * 9 - 2400)).toBeLessThanOrEqual(10);
  });

  it('shows dashes and empty inputs when no macro goals are saved', async () => {
    const ManualSettings = jest.requireActual('@/components/NutritionSettings').ManualNutritionSettings;
    mockProfile = {};
    const screen = await render(<ManualSettings />);
    expect(screen.getAllByText('–').length).toBeGreaterThanOrEqual(4);
    expect(screen.queryByText('2003 kcal')).toBeNull();
    expect(screen.getByText('nutritionGoals.distributions.balanced')).toBeTruthy();
    expect(screen.getAllByText('nutritionGoals.energyShare')).toHaveLength(3);
    expect(screen.getByLabelText('nutritionGoals.totalEnergy').props.value).toBe('');
    for (const key of ['protein', 'carbohydrates', 'fat']) expect(screen.queryByLabelText(`nutritionGoals.${key}`)).toBeNull();
    await fireEvent.press(screen.getByText('general.save'));
    expect(mockUpdateProfile).toHaveBeenCalledWith({ nutritionGuideSkipped: true });
    expect(mockUpdateProfile.mock.calls.some(([updates]) => updates.nutritionGoals)).toBe(false);
  });

  it('returns from manual goals to the person card instead of the guide', async () => {
    const ManualSettings = jest.requireActual('@/components/NutritionSettings').ManualNutritionSettings;
    mockProfile = {};
    const screen = await render(<ManualSettings />);
    await fireEvent.press(screen.getByText('back'));
    expect(mockDismissTo).toHaveBeenCalledWith('/settings/person');
    expect(mockUpdateProfile).toHaveBeenCalledWith({ nutritionGuideSkipped: true });
    expect(mockUpdateProfile.mock.calls.some(([updates]) => updates.nutritionGoals)).toBe(false);
  });

  it('expands the energy card and saves a new energy target while retaining balanced distribution', async () => {
    const Settings = jest.requireActual('@/components/NutritionSettings').default;
    mockProfile = {
      nutritionGuideCompleted: true,
      nutritionDistribution: 'balanced',
      nutritionEnergySource: 'henry',
      nutritionGoals: { protein: 75, carbohydrates: 275, fat: 67 },
    };
    const screen = await render(<Settings />);
    expect(screen.getByText('nutritionGoals.energySource.henry')).toBeTruthy();
    expect(screen.queryByLabelText('nutritionGoals.totalEnergy')).toBeNull();
    await fireEvent.press(screen.getByText('nutritionGoals.totalEnergy'));
    await fireEvent.changeText(screen.getByLabelText('nutritionGoals.totalEnergy'), '2600');
    expect(screen.getByText('nutritionGoals.energySource.custom')).toBeTruthy();
    await fireEvent.press(screen.getByText('general.save'));
    await waitFor(() =>
      expect(mockUpdateProfile).toHaveBeenCalledWith(expect.objectContaining({ nutritionDistribution: 'balanced', nutritionGoals: expect.any(Object) }))
    );
    expect(mockUpdateProfile.mock.calls[0][0].nutritionGoals.protein).toBeGreaterThan(75);
    expect(mockUpdateProfile.mock.calls[0][0].nutritionEnergySource).toBe('custom');
  });

  it('uses the save action for distribution changes instead of saving immediately', async () => {
    const Settings = jest.requireActual('@/components/NutritionSettings').default;
    mockProfile = { nutritionGuideCompleted: true, nutritionDistribution: 'balanced', nutritionGoals: { protein: 75, carbohydrates: 275, fat: 67 } };
    const screen = await render(<Settings />);
    await fireEvent.press(screen.getByText('nutritionGoals.distribution'));
    await fireEvent.press(screen.getByText('nutritionGoals.distributions.lowCarb'));
    for (const key of ['protein', 'carbohydrates', 'fat']) expect(screen.queryByLabelText(`nutritionGoals.${key}`)).toBeNull();
    expect(mockUpdateProfile).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByText('general.save'));
    await waitFor(() => expect(mockUpdateProfile).toHaveBeenCalledWith(expect.objectContaining({ nutritionDistribution: 'lowCarb' })));
  });

  it('allows editing macros only after selecting custom distribution', async () => {
    const Settings = jest.requireActual('@/components/NutritionSettings').default;
    mockProfile = { nutritionGuideSkipped: true };
    const screen = await render(<Settings initiallyEditing />);
    expect(screen.queryByLabelText('nutritionGoals.protein')).toBeNull();
    await fireEvent.press(screen.getByText('nutritionGoals.distribution'));
    await fireEvent.press(screen.getByText('nutritionGoals.distributions.custom'));
    for (const key of ['protein', 'carbohydrates', 'fat']) expect(screen.getByLabelText(`nutritionGoals.${key}`)).toBeTruthy();
  });

  it('keeps unsaved edits when continuing and discards them only when explicitly requested', async () => {
    const ManualSettings = jest.requireActual('@/components/NutritionSettings').ManualNutritionSettings;
    mockProfile = { nutritionGuideSkipped: true };
    const screen = await render(<ManualSettings />);
    await fireEvent.changeText(screen.getByLabelText('nutritionGoals.totalEnergy'), '2400');
    await fireEvent.press(screen.getByText('back'));
    expect(screen.getByText('nutritionGoals.unsaved.title')).toBeTruthy();
    expect(mockDismissTo).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByText('nutritionGoals.unsaved.continueEditing'));
    expect(screen.queryByText('nutritionGoals.unsaved.title')).toBeNull();
    expect(screen.getByLabelText('nutritionGoals.totalEnergy').props.value).not.toBe('');
    await fireEvent.press(screen.getByText('back'));
    await fireEvent.press(screen.getByText('nutritionGoals.unsaved.discard'));
    expect(mockDismissTo).toHaveBeenCalledWith('/settings/person');
    expect(mockUpdateProfile).not.toHaveBeenCalled();
  });

  it('saves before returning from the unsaved changes modal', async () => {
    const ManualSettings = jest.requireActual('@/components/NutritionSettings').ManualNutritionSettings;
    mockProfile = { nutritionGuideSkipped: true };
    const screen = await render(<ManualSettings />);
    await fireEvent.changeText(screen.getByLabelText('nutritionGoals.totalEnergy'), '2400');
    await fireEvent.press(screen.getByText('back'));
    await fireEvent.press(screen.getByText('nutritionGoals.unsaved.saveAndBack'));
    await waitFor(() => expect(mockDismissTo).toHaveBeenCalledWith('/settings/person'));
    expect(mockUpdateProfile).toHaveBeenCalledWith(expect.objectContaining({ nutritionGoals: expect.any(Object) }));
  });

  it('keeps the modal and edits open if saving fails', async () => {
    const ManualSettings = jest.requireActual('@/components/NutritionSettings').ManualNutritionSettings;
    mockProfile = { nutritionGuideSkipped: true };
    mockUpdateProfile.mockRejectedValueOnce(new Error('save failed'));
    const screen = await render(<ManualSettings />);
    await fireEvent.changeText(screen.getByLabelText('nutritionGoals.totalEnergy'), '2400');
    await fireEvent.press(screen.getByText('back'));
    await fireEvent.press(screen.getByText('nutritionGoals.unsaved.saveAndBack'));
    await waitFor(() => expect(screen.getAllByText('nutritionGoals.saveError').length).toBeGreaterThan(0));
    expect(screen.getByText('nutritionGoals.unsaved.title')).toBeTruthy();
    expect(mockDismissTo).not.toHaveBeenCalled();
  });
});

describe('personal details without macro tracking', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });
  it('requires only age when not tracking macros', async () => {
    const Details = jest.requireActual('@/components/NutritionPersonalDetails').default;
    mockProfile = { birthDate: '1990-01-01' };
    const next = jest.fn();
    const screen = await render(<Details profileOnly onContinue={next} />);
    await fireEvent.press(screen.getByText('onboarding.continue'));
    expect(next).toHaveBeenCalledTimes(1);
    expect(screen.queryByText('nutritionGoals.manualTitle')).toBeNull();
  });
  it.each([{ biologicalSex: 'female' }, {}])('does not proceed with incomplete required profile: %j', async profile => {
    const Details = jest.requireActual('@/components/NutritionPersonalDetails').default;
    mockProfile = profile;
    const next = jest.fn();
    const screen = await render(<Details profileOnly onContinue={next} />);
    await fireEvent.press(screen.getByText('onboarding.continue'));
    expect(next).not.toHaveBeenCalled();
  });
});
