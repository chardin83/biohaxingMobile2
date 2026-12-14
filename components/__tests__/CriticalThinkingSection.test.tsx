import { fireEvent, render, waitFor } from '@testing-library/react-native';

import CriticalThinkingSection from '@/components/sections/details/CriticalThinkingSection';
import { getInsightQuestionXP, MAX_TIP_EDUCATION_XP } from '@/constants/tipXP';
import {
  XP_FOR_CHAT_QUESTION,
  XP_FOR_INFORMATION_READ,
  XP_FOR_RELATED_FOODS_READ,
  XP_FOR_RELATED_METRICS_READ,
  XP_FOR_TIMING_READ,
  XP_FOR_VERDICT,
} from '@/constants/XP';

jest.mock('expo-router/react-navigation', () => ({ useTheme: () => ({ colors: jest.requireActual('@/src/theme/Colors').Colors.light }) }));
jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
jest.mock('../ui/IconSymbol', () => ({
  IconSymbol: ({ name }: { name: string }) => {
    const mockReact = require('react');
    return mockReact.createElement(require('react-native').Text, null, name);
  },
}));

jest.mock('@/hooks/useCoachQuestions', () => ({
  useCoachQuestions: () => ({ ready: true, remaining: 3, consumeQuestion: async () => true }),
}));
const followUpQuestions = ['How strong is the evidence?', 'How large were the studies?', 'What remains uncertain?'];
const mockAskTipQuestion = jest.fn(async (..._args: unknown[]) => ({ analysis: 'An AI answer', followUpQuestions }));
jest.mock('@/services/gptServices', () => ({ askTipQuestion: (...args: unknown[]) => mockAskTipQuestion(...args) }));
jest.mock('@/components/ChatMessageContent', () => ({ __esModule: true, default: () => null }));
jest.mock('expo-crypto', () => {
  let nextId = 0;
  return { randomUUID: () => String(++nextId) };
});

it('keeps the starter questions, disables them for the visit and offers three follow-up questions', async () => {
  const onQuestionAnswered = jest.fn();
  const props = { tipTitle: 'Tip', tipDescription: 'Description', onQuestionAnswered };
  const screen = await render(<CriticalThinkingSection {...props} askedQuestions={[]} />);
  expect(screen.getAllByText('+5 XP')).toHaveLength(3);
  for (const icon of ['book', 'person', 'warning']) {
    expect(screen.getByText(icon)).toBeTruthy();
  }
  const rows = [
    ['whatStudiesExist', 'studies'],
    ['whoAreTheExperts', 'experts'],
    ['whatAreTheRisks', 'risks'],
  ];
  expect(screen.queryByText('aiChatBox.followUpTitle')).toBeNull();
  for (const [titleKey, type] of rows) {
    const name = `common:tipDetails.${titleKey}`;
    await fireEvent.press(screen.getByRole('button', { name }));
    await waitFor(() => expect(onQuestionAnswered).toHaveBeenLastCalledWith(type));
    expect(screen.getByRole('button', { name })).toBeDisabled();
  }
  expect(screen.queryByText('+5 XP')).toBeNull();
  expect(screen.getAllByText('checkCircle')).toHaveLength(3);
  expect(screen.getByText('aiChatBox.followUpTitle')).toBeTruthy();
  for (const question of followUpQuestions) {
    expect(screen.getByRole('button', { name: question })).toBeEnabled();
  }

  await fireEvent.press(screen.getByRole('button', { name: 'common:tipDetails.whatStudiesExist' }));
  expect(mockAskTipQuestion).toHaveBeenCalledTimes(3);
  await fireEvent.press(screen.getByRole('button', { name: followUpQuestions[0] }));
  await waitFor(() => expect(mockAskTipQuestion).toHaveBeenCalledTimes(4));
  await waitFor(() => expect(screen.queryByText('aiChatBox.answering')).toBeNull());
  expect(onQuestionAnswered).toHaveBeenCalledTimes(3);

  await screen.unmount();
  const nextVisit = await render(<CriticalThinkingSection {...props} askedQuestions={['studies']} />);
  expect(nextVisit.getByRole('button', { name: 'common:tipDetails.whatStudiesExist' })).toBeEnabled();
  expect(nextVisit.getByText('checkCircle')).toBeTruthy();
});

it('uses the central XP values and prevents repeat question rewards', () => {
  expect(getInsightQuestionXP([], 'studies')).toBe(XP_FOR_CHAT_QUESTION);
  expect(getInsightQuestionXP(['studies'], 'studies')).toBe(0);
  expect(getInsightQuestionXP(['studies'], 'experts')).toBe(XP_FOR_CHAT_QUESTION);
  expect(MAX_TIP_EDUCATION_XP).toBe(
    XP_FOR_RELATED_FOODS_READ + XP_FOR_RELATED_METRICS_READ + XP_FOR_TIMING_READ + XP_FOR_INFORMATION_READ + 3 * XP_FOR_CHAT_QUESTION + XP_FOR_VERDICT
  );
});
