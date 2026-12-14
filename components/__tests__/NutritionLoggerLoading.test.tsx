import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import { lazy, Suspense } from 'react';

import { NutritionLoggerPlaceholder } from '../journal/NutritionLoggerPlaceholder';
import AppButton from '../ui/AppButton';
import { DeferredScreenContent } from '../ui/DeferredScreenContent';

jest.mock('expo-router/react-navigation', () => ({
  useIsFocused: () => true,
  useTheme: () => ({ colors: jest.requireActual('@/src/theme/Colors').Colors.light }),
}));
jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
jest.mock('../ui/IconSymbol', () => ({ IconSymbol: () => null }));

it('shows a disabled meal button before starting the nutrition logger and while it loads', async () => {
  const frames: FrameRequestCallback[] = [];
  const requestFrame = jest.spyOn(globalThis, 'requestAnimationFrame').mockImplementation(callback => frames.push(callback));
  const cancelFrame = jest.spyOn(globalThis, 'cancelAnimationFrame').mockImplementation(() => {});
  try {
    let finishLoading!: (module: { default: () => React.JSX.Element }) => void;
    const loadLogger = jest.fn(
      () =>
        new Promise<{ default: () => React.JSX.Element }>(resolve => {
          finishLoading = resolve;
        })
    );
    const Logger = lazy(loadLogger);
    const placeholder = <NutritionLoggerPlaceholder />;
    const screen = await render(
      <Suspense fallback={placeholder}>
        <DeferredScreenContent waitForPaint placeholder={placeholder}>
          <Logger />
        </DeferredScreenContent>
      </Suspense>
    );

    const buttonName = 'journal:nutritionLogger.addNutrition';
    expect(screen.getByRole('button', { name: buttonName })).toBeDisabled();
    expect(screen.getByText('common:nutritionGoals.logger.title')).toBeVisible();
    expect(screen.getByText('journal:nutritionLogger.summaryTitle')).toBeVisible();
    expect(screen.getByText('journal:nutritionLogger.periodDaily')).toBeVisible();
    expect(screen.getByText('journal:nutritionLogger.periodWeekly')).toBeVisible();
    expect(loadLogger).not.toHaveBeenCalled();

    await act(() => frames.shift()?.(0));
    expect(loadLogger).not.toHaveBeenCalled();

    await act(async () => frames.shift()?.(16));
    expect(loadLogger).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: buttonName })).toBeDisabled();

    const openMealLogger = jest.fn();
    await act(async () => finishLoading({ default: () => <AppButton title={buttonName} onPress={openMealLogger} /> }));
    await waitFor(() => expect(screen.getByRole('button', { name: buttonName })).toBeEnabled());
    await fireEvent.press(screen.getByRole('button', { name: buttonName }));
    expect(openMealLogger).toHaveBeenCalledTimes(1);
    await screen.unmount();
  } finally {
    requestFrame.mockRestore();
    cancelFrame.mockRestore();
  }
});
