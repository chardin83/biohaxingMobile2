import { fireEvent, render, waitFor } from '@testing-library/react-native';
import React from 'react';

import { analyzeMetric, buildMetricAnalysisContext } from '@/services/metricAnalysis';

import MetricAnalysis from '../metrics/MetricAnalysis';

const mockStorage = {
  metricSharing: { metrics: false, lifeStyleLog: false },
  setMetricSharing: jest.fn(),
  lifeStyleLog: {
    '2026-01-01': { alcohol: { value: true } },
    '2026-01-02': { caffeine: { value: false, recordedAt: 'private' } },
    '2026-01-09': { alcohol: { value: true } },
  },
};
jest.mock('@/src/context/StorageContext', () => ({ useStorage: () => mockStorage }));
jest.mock('@/src/i18n', () => ({ t: (key: string) => key }));
jest.mock('@/constants/Premium', () => ({ PREMIUM: true }));
jest.mock('@/services/gptServices', () => ({ askGPT: jest.fn() }));
jest.mock('@/services/metricAnalysis', () => ({ ...jest.requireActual('@/services/metricAnalysis'), analyzeMetric: jest.fn() }));
jest.mock('expo-router/react-navigation', () => ({ useTheme: () => ({ colors: {} }) }));
jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'sv' } }) }));
jest.mock('@/components/ui/IconSymbol', () => ({ IconSymbol: () => null }));
jest.mock('@/components/ui/PremiumOffer', () => () => null);
jest.mock('@/components/ui/AIConversation', () => ({ onQuestionPress }: { onQuestionPress: (question: string) => void }) => {
  const { Button } = require('react-native');
  return <Button title="follow-up" onPress={() => onQuestionPress('Why?')} />;
});
jest.mock('@/components/ui/Card', () => ({ Card: require('react-native').View }));
jest.mock('@/components/ThemedText', () => ({ ThemedText: require('react-native').Text }));
jest.mock('@/components/ui/AppButton', () => require('react-native').Button);
jest.mock('@/components/ThemedModal', () => ({
  ThemedModal: ({ title, onSave, onClose, onSaveDisabled, children }: React.ComponentProps<typeof import('@/components/ThemedModal').ThemedModal>) => {
    const { Text, Button } = require('react-native');
    return (
      <>
        <Text>{title}</Text>
        {children}
        <Button title="confirm" onPress={onSave} disabled={onSaveDisabled} />
        <Button title="cancel" onPress={onClose} />
      </>
    );
  },
}));

const context = {
  metric: buildMetricAnalysisContext(
    { metricName: 'HRV', unit: 'ms', accentColor: '#000', data: [{ date: '2026-01-02', value: 45 }] },
    7,
    new Date('2026-01-08')
  ),
};

function analysisCard() {
  return (
    <MetricAnalysis context={context} metricId="hrv_rmssd" metricNames={['HRV']} days={7} hasData scrollRef={{ current: null }} />
  );
}

async function openSharing() {
  const screen = await render(analysisCard());
  await fireEvent.press(screen.getByText('metrics:aiAnalysis.analyze'));
  return screen;
}

beforeEach(() => {
  jest.clearAllMocks();
  mockStorage.metricSharing = { metrics: false, lifeStyleLog: false };
  mockStorage.setMetricSharing.mockImplementation(async value => { mockStorage.metricSharing = value; });
  jest.mocked(analyzeMetric).mockResolvedValue({ analysis: 'Answer', followUpQuestions: ['a', 'b', 'c'] });
});

it('offers only two choices and sends nothing when cancelled', async () => {
  const screen = await openSharing();
  expect(screen.getByText('common:aiSharing.title')).toBeTruthy();
  expect(screen.getAllByRole('checkbox')).toHaveLength(2);
  await fireEvent.press(screen.getByTestId('sharing-lifeStyleLog'));
  await fireEvent.press(screen.getByText('confirm'));
  await fireEvent.press(screen.getByText('cancel'));
  expect(mockStorage.setMetricSharing).not.toHaveBeenCalled();
  expect(analyzeMetric).not.toHaveBeenCalled();
});

it.each([false, true])('shares only confirmed data with lifestyle consent %s', async includeLog => {
  const screen = await openSharing();
  await fireEvent.press(screen.getByTestId('sharing-metrics'));
  if (includeLog) await fireEvent.press(screen.getByTestId('sharing-lifeStyleLog'));
  expect(analyzeMetric).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByText('confirm'));
  await waitFor(() => expect(analyzeMetric).toHaveBeenCalledTimes(1));
  const sent = JSON.parse(jest.mocked(analyzeMetric).mock.calls[0][0]);
  expect(sent.metric.values).toEqual(context.metric.values);
  expect(sent.lifeStyleLog).toEqual(includeLog ? { '2026-01-02': { caffeine: false } } : undefined);
});

it('blocks analysis if saving the selection fails', async () => {
  mockStorage.setMetricSharing.mockRejectedValueOnce(new Error('storage'));
  const screen = await openSharing();
  await fireEvent.press(screen.getByTestId('sharing-metrics'));
  await fireEvent.press(screen.getByText('confirm'));
  expect(await screen.findByText('common:aiSharing.saveError')).toBeTruthy();
  expect(analyzeMetric).not.toHaveBeenCalled();
});

it('reuses the approved data until lifestyle sharing is revoked', async () => {
  mockStorage.metricSharing = { metrics: true, lifeStyleLog: true };
  const screen = await openSharing();
  await fireEvent.press(screen.getByText('confirm'));
  await screen.findByText('metrics:aiAnalysis.summary');
  await fireEvent.press(screen.getByText('follow-up'));
  const calls = jest.mocked(analyzeMetric).mock.calls;
  expect(calls[1][0]).toBe(calls[0][0]);
  mockStorage.metricSharing = { metrics: true, lifeStyleLog: false };
  await screen.rerender(analysisCard());
  expect(screen.queryByText('metrics:aiAnalysis.summary')).toBeNull();
  expect(screen.getByText('metrics:aiAnalysis.analyze')).toBeTruthy();
});
