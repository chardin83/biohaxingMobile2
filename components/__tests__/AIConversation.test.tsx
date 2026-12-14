import { fireEvent, render } from '@testing-library/react-native';

import AIConversation from '@/components/ui/AIConversation';

jest.mock('@/components/ui/AIChatBox', () => ({ __esModule: true, default: () => null }));
jest.mock('@/components/ChatMessageContent', () => ({
  __esModule: true,
  default: ({ content }: { content: string }) => {
    const { Text } = require('react-native');
    return <Text>{content}</Text>;
  },
}));
jest.mock('expo-router/react-navigation', () => ({ useTheme: () => ({ colors: jest.requireActual('@/src/theme/Colors').Colors.light }) }));

it('scrolls to the initial analysis and then to each answered question once', async () => {
  const scrollToElement = jest.fn();
  const scrollRef = { current: { scrollToElement, scrollTo: jest.fn(), scrollToEnd: jest.fn() } };
  const initialAnswer = { id: 'analysis', role: 'assistant', content: 'Initial analysis' } as const;
  const question = { id: 'question', role: 'user', content: 'What changed?' } as const;
  const answer = { id: 'answer', role: 'assistant', content: 'A new answer' } as const;
  const props = { scrollRef, onQuestionPress: jest.fn(), topOffset: 100 };
  const screen = await render(<AIConversation {...props} history={[initialAnswer]} />);

  await fireEvent(screen.getByText(initialAnswer.content).parent!, 'layout');
  expect(scrollToElement).toHaveBeenCalledTimes(1);

  await screen.rerender(<AIConversation {...props} history={[initialAnswer, question, answer]} />);
  const questionView = screen.getByRole('header', { name: question.content }).parent!;
  await fireEvent(questionView, 'layout');
  await fireEvent(questionView, 'layout');

  expect(scrollToElement).toHaveBeenCalledTimes(2);
  expect(scrollToElement).toHaveBeenLastCalledWith(expect.any(Object), { align: 'top', topOffset: 100 });
  expect(screen.getByText(answer.content)).toBeTruthy();
});
