import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { Colors } from '@/src/theme/Colors';

import OnboardingPlan from '../../../../app/(onboarding)/onboardingplan';

const mockT = (key: string, options?: any) => {
  if (key === 'common:createPlan.goals.suggestions') return ['Sova bättre', 'Få mer energi', 'Minska stress', 'Nå en hälsosammare vikt'];
  return options?.returnObjects ? [] : key;
};
const mockReplace = jest.fn();
const mockComplete = jest.fn();
const mockSetOnboardingStep = jest.fn();
const mockSetPlans = jest.fn();
const mockSetTempPlans = jest.fn();
const mockGenerate = jest.fn();
let mockShareInterests = true;
let mockShareArchivedPlans = false;
const mockArchives = { training: [], nutrition: [], other: [], supplements: [] };
let mockSharePersonalDetails = true;
let mockTempPlans: any = null;
const mockAddPlanTip = jest.fn();
const mockPlans = { supplements: [], training: [], nutrition: [], other: [] };
jest.mock('expo-router', () => ({ useRouter: () => ({ replace: mockReplace, push: jest.fn() }) }));
jest.mock('expo-router/react-navigation', () => ({ useTheme: () => ({ colors: jest.requireActual('@/src/theme/Colors').Colors.light, dark: false }) }));
jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: mockT,
    i18n: { language: 'sv' },
  }),
}));
jest.mock('@/src/context/StorageContext', () => ({
  useStorage: () => ({
    plans: mockPlans,
    tempPlans: mockTempPlans,
    setPlans: mockSetPlans,
    addPlanTip: mockAddPlanTip,
    setTempPlans: mockSetTempPlans,
    myAreas: ['sleep'],
    myLevel: 1,
    shareHealthPlan: true,
    shareInterests: mockShareInterests,
    shareArchivedPlans: mockShareArchivedPlans,
    archivedPlans: mockArchives,
    profileSharing: { age: mockSharePersonalDetails, biologicalSex: false, heightCm: false, weightKg: false, activityPal: false },
    userProfile: { trackMacros: false, birthDate: '1990-01-01', biologicalSex: 'female' },
    setHasCompletedOnboarding: mockComplete,
    setOnboardingStep: mockSetOnboardingStep,
  }),
}));
jest.mock('@/services/gptServices', () => ({ createPlan: (...args: any[]) => mockGenerate(...args) }));
jest.mock('@/locales/tips', () => ({ tips: [{ id: 'daily_walk', title: 'daily_walk.title' }] }));
jest.mock('@/components/ui/IconSymbol', () => ({ IconSymbol: () => null }));
jest.mock('@/components/ui/TipDetailsBottomSheet', () => ({ tipId, onDismiss }: any) => {
  const { View, Text, Pressable } = require('react-native');
  return tipId ? (
    <View>
      <Text>Details: {tipId}</Text>
      <Pressable onPress={onDismiss}>
        <Text>Close details</Text>
      </Pressable>
    </View>
  ) : null;
});
jest.mock('@/components/AllInfoPopup', () => ({ visible, onConfirm, setVisible, busy }: any) => {
  const { Pressable, Text } = require('react-native');
  return visible ? (
    <Pressable
      disabled={busy}
      onPress={() => {
        onConfirm();
        setVisible(false);
      }}
    >
      <Text>Confirm AI sharing</Text>
    </Pressable>
  ) : null;
});
jest.mock('@/components/ShowAllButton', () => () => null);
jest.mock('@/components/GradientText', () => ({
  GradientText: ({ children }: any) => {
    const { Text } = require('react-native');
    return <Text>{children}</Text>;
  },
}));
jest.mock('@/components/ThemedText', () => ({
  ThemedText: ({ children }: any) => {
    const { Text } = require('react-native');
    return <Text>{children}</Text>;
  },
}));
jest.mock('@/components/Collapsible', () => ({
  Collapsible: (props: any) => {
    if (props.isOpen === undefined) return props.children;
    const { Collapsible } = jest.requireActual('@/components/Collapsible');
    return <Collapsible {...props} />;
  },
}));
jest.mock('@/components/ui/Card', () => ({ Card: ({ children, style }: any) => { const { View } = require("react-native"); return <View testID="plan-card" style={style}>{children}</View>; } }));
jest.mock('@/components/ui/inputs/Checkbox', () => ({
  Checkbox: ({ label, accessibilityLabel, onPress, checked }: any) => {
    const { Text, Pressable } = require('react-native');
    return (
      <Pressable accessibilityLabel={accessibilityLabel ?? label} onPress={onPress} accessibilityState={{ checked }}>
        <Text>{label}</Text>
      </Pressable>
    );
  },
}));
jest.mock('@/components/ui/inputs/TextInput', () => ({ placeholder, value, onChangeText }: any) => {
  const { TextInput } = require('react-native');
  return <TextInput placeholder={placeholder} value={value} onChangeText={onChangeText} />;
});
jest.mock('@/components/ui/Container', () => ({ children, footer, currentStep, totalSteps, onBackPress }: any) => {
  const { View, Text, Pressable } = require('react-native');
  return (
    <View>
      <Text>
        {currentStep}/{totalSteps}
      </Text>
      <Pressable onPress={onBackPress}>
        <Text>Back</Text>
      </Pressable>
      {children}
      {footer}
    </View>
  );
});
jest.mock('@/components/ui/AppButton', () => ({ title, onPress, disabled }: any) => {
  const { Pressable, Text } = require('react-native');
  return (
    <Pressable onPress={onPress} disabled={disabled}>
      <Text>{title}</Text>
    </Pressable>
  );
});
let mockGeneratePress: () => void;
jest.mock('@/components/ui/GoldenGlowButton', () => ({
  GoldenGlowButton: ({ title, onPress, disabled, loading }: any) => {
    mockGeneratePress = onPress;
    const { Pressable, Text } = require('react-native');
    return (
      <Pressable testID="generate-plan-button" onPress={onPress} disabled={disabled} accessibilityState={{ disabled, busy: loading }}>
        <Text>{title}</Text>
      </Pressable>
    );
  },
}));

beforeEach(() => {
  jest.clearAllMocks();
  mockTempPlans = null;
  mockSharePersonalDetails = true;
  mockShareInterests = true;
  mockShareArchivedPlans = false;
});

async function renderPlanWithGoal() {
  const screen = await render(<OnboardingPlan />);
  await fireEvent.press(screen.getByRole('checkbox', { name: 'Sova bättre' }));
  return screen;
}

it('shows a goal error and stops generation when no goal was entered', async () => {
  const screen = await render(<OnboardingPlan />);
  await fireEvent.press(screen.getByTestId('generate-plan-button'));
  expect(screen.getByRole('alert', { name: 'createPlan.goals.required' })).toBeTruthy();
  expect(mockGenerate).not.toHaveBeenCalled();
  expect(screen.queryByText('Confirm AI sharing')).toBeNull();
});

it('accepts an entered custom goal without selecting a tile', async () => {
  mockGenerate.mockResolvedValue({ plans: mockPlans });
  const screen = await render(<OnboardingPlan />);
  await fireEvent.changeText(screen.getByPlaceholderText('common:createPlan.goals.customPlaceholder'), '  Orka vandra  ');
  await fireEvent.press(screen.getByTestId('generate-plan-button'));
  await waitFor(() => expect(mockSetTempPlans).toHaveBeenCalledWith({ ...mockPlans, requestedGoals: ['Orka vandra'] }));
  expect(mockGenerate.mock.calls[0][1]).toEqual(['Orka vandra']);
});

it('lets users select and deselect multiple goal tiles independently', async () => {
  const screen = await render(<OnboardingPlan />);
  const sleep = () => screen.getByRole('checkbox', { name: 'Sova bättre' });
  const energy = () => screen.getByRole('checkbox', { name: 'Få mer energi' });

  await fireEvent.press(sleep());
  await fireEvent.press(energy());
  expect(sleep().props.accessibilityState.checked).toBe(true);
  expect(energy().props.accessibilityState.checked).toBe(true);

  await fireEvent.press(sleep());
  expect(sleep().props.accessibilityState.checked).toBe(false);
  expect(energy().props.accessibilityState.checked).toBe(true);
});
it('finishes onboarding when the AI step is skipped', async () => {
  const screen = await render(<OnboardingPlan />);
  expect(screen.getByText('7/7')).toBeTruthy();
  expect(mockComplete).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByText('onboarding.skipAIPlan'));
  expect(mockComplete).toHaveBeenCalledWith(true);
  expect(mockReplace).toHaveBeenCalledWith('/dashboard');
});
it('returns to supplements without completing onboarding', async () => {
  const screen = await render(<OnboardingPlan />);
  await fireEvent.press(screen.getByText('Back'));
  expect(mockComplete).not.toHaveBeenCalled();
  expect(mockReplace).toHaveBeenCalledWith('/(onboarding)/onboardingsupplements');
});
it('only completes onboarding after accepting the generated plan', async () => {
  const generated = { ...mockPlans, training: [{ tipId: 'daily_walk' }] };
  mockGenerate.mockResolvedValue({ plans: generated });
  const screen = await renderPlanWithGoal();
  await fireEvent.press(screen.getByRole('checkbox', { name: 'Få mer energi' }));
  await fireEvent.press(screen.getByText('createPlan.createAIPlan'));
  const draft = { ...generated, requestedGoals: ['Sova bättre', 'Få mer energi'] };
  await waitFor(() => expect(mockSetTempPlans).toHaveBeenCalledWith(draft));
  expect(mockGenerate.mock.calls[0][5].userProfile).toMatchObject({ birthDate: '1990-01-01', biologicalSex: 'female' });
  expect(mockComplete).not.toHaveBeenCalled();
  mockTempPlans = draft;
  await screen.rerender(<OnboardingPlan />);
  const goalsHeader = screen.getByRole('button', { name: 'createPlan.goals.title, Sova bättre, Få mer energi', expanded: false });
  expect(screen.queryByTestId('generate-plan-button')).toBeNull();
  expect(screen.getByText('createPlan.resultTitle')).toBeTruthy();
  await fireEvent.press(goalsHeader);
  expect(screen.getByTestId('generate-plan-button').props.accessibilityState.disabled).toBe(true);
  await fireEvent.press(screen.getByText('createPlan.acceptAIPlan'));
  expect(mockSetPlans).toHaveBeenCalled();
  expect(mockAddPlanTip).toHaveBeenCalledWith(expect.objectContaining({ tipId: 'daily_walk', planCategory: 'training' }));
  expect(mockComplete).toHaveBeenCalledWith(true);
});
it('shows an error and allows retry when generation fails', async () => {
  mockGenerate.mockRejectedValue(new Error('offline'));
  const screen = await renderPlanWithGoal();
  await fireEvent.press(screen.getByText('createPlan.createAIPlan'));
  await waitFor(() => expect(screen.getByText('onboarding.aiPlanError')).toBeTruthy());
  expect(mockComplete).not.toHaveBeenCalled();
  mockGenerate.mockResolvedValueOnce({ plans: mockPlans });
  await fireEvent.press(screen.getByText('createPlan.createAIPlan'));
  await waitFor(() => expect(mockSetTempPlans).toHaveBeenCalledWith({ ...mockPlans, requestedGoals: ['Sova bättre'] }));
});

it('shows the translated tip title in a generated plan', async () => {
  mockTempPlans = { ...mockPlans, training: [{ tipId: 'daily_walk' }] };
  const screen = await render(<OnboardingPlan />);
  expect(screen.getByText('tips:daily_walk.title')).toBeTruthy();
  expect(screen.queryByText('daily_walk')).toBeNull();
});

it('opens and closes tip details without accepting the plan', async () => {
  mockTempPlans = { ...mockPlans, training: [{ tipId: 'daily_walk' }] };
  const screen = await render(<OnboardingPlan />);
  await fireEvent.press(screen.getByLabelText('createPlan.tipDetails'));
  expect(screen.getByText('Details: daily_walk')).toBeTruthy();
  expect(mockSetPlans).not.toHaveBeenCalled();
  expect(mockComplete).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByText('Close details'));
  expect(screen.queryByText('Details: daily_walk')).toBeNull();
});

it('does not send a plan request without separate permission for personal details', async () => {
  mockSharePersonalDetails = false;
  const screen = await renderPlanWithGoal();
  await fireEvent.press(screen.getByText('createPlan.createAIPlan'));
  expect(mockGenerate).not.toHaveBeenCalled();
  expect(screen.getByText('aiSharing.requiredForPlan')).toBeTruthy();
  await fireEvent.press(screen.getByText('onboarding.skipAIPlan'));
  expect(mockComplete).toHaveBeenCalledWith(true);
});

it.each([true, false])('only provides archives when the optional permission is %s', async share => {
  mockShareArchivedPlans = share;
  mockGenerate.mockResolvedValue({ plans: mockPlans });
  const screen = await renderPlanWithGoal();
  await fireEvent.press(screen.getByText('createPlan.createAIPlan'));
  await waitFor(() => expect(mockGenerate).toHaveBeenCalled());
  expect(mockGenerate.mock.calls[0][5].archivedPlans).toEqual(share ? mockArchives : undefined);
});
it('does not generate without interests consent', async () => {
  mockShareInterests = false;
  const screen = await renderPlanWithGoal();
  await fireEvent.press(screen.getByText('createPlan.createAIPlan'));
  expect(mockGenerate).not.toHaveBeenCalled();
});

it('shows loading and disables the page button immediately after modal confirmation', async () => {
  let resolve: (value: any) => void = () => {};
  mockGenerate.mockImplementationOnce(
    () =>
      new Promise(done => {
        resolve = done;
      })
  );
  mockShareInterests = false;
  const screen = await renderPlanWithGoal();
  await fireEvent.press(screen.getByTestId('generate-plan-button'));
  expect(screen.getByText('Confirm AI sharing')).toBeTruthy();
  mockShareInterests = true;
  await screen.rerender(<OnboardingPlan />);
  await fireEvent.press(screen.getByText('Confirm AI sharing'));
  expect(screen.queryByText('Confirm AI sharing')).toBeNull();
  expect(screen.getByTestId('generate-plan-button').props.accessibilityState.disabled).toBe(true);
  expect(screen.getByTestId('generate-plan-button').props.accessibilityState.busy).toBe(true);
  expect(screen.getAllByText('createPlan.creatingAIPlan').length).toBeGreaterThan(0);
  await fireEvent.press(screen.getByTestId('generate-plan-button'));
  expect(mockGenerate).toHaveBeenCalledTimes(1);
  await act(async () => resolve({ plans: mockPlans }));
  expect(screen.getByTestId('generate-plan-button').props.accessibilityState.disabled).toBe(false);
});

it('blocks duplicate requests even before React has rendered the loading state', async () => {
  let resolve: (value: any) => void = () => {};
  mockGenerate.mockImplementationOnce(
    () =>
      new Promise(done => {
        resolve = done;
      })
  );
  await renderPlanWithGoal();
  // Invoke the same handler twice before React commits the disabled state.
  const press = mockGeneratePress;
  await act(() => {
    press();
    press();
  });
  expect(mockGenerate).toHaveBeenCalledTimes(1);
  await act(async () => resolve({ plans: mockPlans }));
});

it.each([true, false])('selects the dashboard welcome based on whether an AI tip was accepted: %s', async approved => {
  mockTempPlans = { ...mockPlans, training: [{ tipId: 'daily_walk' }] };
  const screen = await render(<OnboardingPlan />);
  if (!approved) await fireEvent.press(screen.getByLabelText('createPlan.selectTip'));
  await fireEvent.press(screen.getByText('createPlan.acceptAIPlan'));
  if (approved) {
    expect(mockSetOnboardingStep).toHaveBeenCalledWith(5);
    expect(mockReplace).toHaveBeenCalledWith('/dashboard');
  } else {
    expect(mockSetPlans).not.toHaveBeenCalled();
    expect(mockSetOnboardingStep).not.toHaveBeenCalled();
    expect(mockComplete).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByText('onboarding.skipAIPlan'));
    expect(mockSetOnboardingStep).toHaveBeenCalledWith(6);
    expect(mockReplace).toHaveBeenCalledWith('/dashboard');
  }
});

it('cannot accept an empty generated plan', async () => {
  mockTempPlans = mockPlans;
  const screen = await render(<OnboardingPlan />);
  await fireEvent.press(screen.getByText('createPlan.acceptAIPlan'));
  expect(mockSetPlans).not.toHaveBeenCalled();
  expect(mockComplete).not.toHaveBeenCalled();
});

it('marks tip cards red after accepting without selections and clears errors when a tip is selected', async () => {
  mockTempPlans = { ...mockPlans, training: [{ tipId: 'daily_walk' }] };
  const screen = await render(<OnboardingPlan />);
  await fireEvent.press(screen.getByLabelText('createPlan.selectTip'));
  expect(screen.queryByText('createPlan.selectAtLeastOne')).toBeNull();
  await fireEvent.press(screen.getByText('createPlan.acceptAIPlan'));
  expect(screen.getByText('createPlan.selectAtLeastOne')).toBeTruthy();
  const cards = () => screen.getAllByTestId('plan-card');
  expect(cards().filter(card => StyleSheet.flatten(card.props.style)?.borderColor === Colors.light.error)).toHaveLength(1);
  expect(mockComplete).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByLabelText('createPlan.selectTip'));
  expect(screen.queryByText('createPlan.selectAtLeastOne')).toBeNull();
  expect(cards().filter(card => StyleSheet.flatten(card.props.style)?.borderColor === Colors.light.error)).toHaveLength(0);
  await fireEvent.press(screen.getByText('createPlan.acceptAIPlan'));
  expect(mockComplete).toHaveBeenCalledWith(true);
});

it('skips a supplement already present in another plan when accepting a draft', async () => {
  const supplement = { id: 'magnesium', name: 'Magnesium', quantity: '1', unit: 'capsule' };
  const evening = { name: 'Kväll', prefferedTime: '22:00', notify: false, supplements: [{ supplement }] };
  const morning = { ...evening, name: 'Morgon', prefferedTime: '08:00' };
  mockTempPlans = { ...mockPlans, supplements: [morning] };

  const screen = await render(<OnboardingPlan />);
  await fireEvent.press(screen.getByText('createPlan.acceptAIPlan'));

  const updatePlans = mockSetPlans.mock.calls[0][0];
  expect(updatePlans({ ...mockPlans, supplements: [evening] }).supplements).toEqual([evening]);
});
