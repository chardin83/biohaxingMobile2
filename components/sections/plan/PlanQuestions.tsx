import React from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet } from 'react-native';

import { type ChatMessage, createChatMessage } from '@/src/domain/Message';
import { ThemedText } from '@/components/ThemedText';
import AIConversation from '@/components/ui/AIConversation';
import { Card } from '@/components/ui/Card';
import type { ContainerScrollRef } from '@/components/ui/Container';
import { useCoachQuestions } from '@/hooks/useCoachQuestions';
import type { AnswerWithFollowUps } from '@/services/answerWithFollowUps';
import { askPlanQuestion } from '@/services/gptServices';

export default function PlanQuestions({ scrollRef }: Readonly<{ scrollRef: React.RefObject<ContainerScrollRef | null> }>) {
  const { t } = useTranslation('common');
  const { ready, remaining, consumeQuestion } = useCoachQuestions();
  const [history, setHistory] = React.useState<ChatMessage[]>([]);
  const [followUpQuestions, setFollowUpQuestions] = React.useState<AnswerWithFollowUps['followUpQuestions']>();
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState(false);
  const pending = React.useRef(false);
  const quotaReached = ready && remaining <= 0;

  const askQuestion = async (question: string) => {
    if (!ready || quotaReached || pending.current) return;
    pending.current = true;
    setBusy(true);
    setError(false);

    try {
      if (!(await consumeQuestion())) return;
      const nextHistory = [...history, createChatMessage({ role: 'user', content: question })];
      const { analysis, followUpQuestions: suggestions } = await askPlanQuestion(nextHistory);
      setHistory([...nextHistory, createChatMessage({ role: 'assistant', content: analysis })]);
      setFollowUpQuestions(suggestions);
    } catch {
      setError(true);
    } finally {
      pending.current = false;
      setBusy(false);
    }
  };

  return (
    <Card style={styles.card}>
      <AIConversation
        history={history}
        scrollRef={scrollRef}
        description={t('createPlan.questions.description')}
        questions={followUpQuestions ?? [t('createPlan.questions.benefits'), t('createPlan.questions.focus'), t('createPlan.questions.review')]}
        onQuestionPress={askQuestion}
        busy={busy}
        disabled={!ready || quotaReached}
      />
      {quotaReached && <ThemedText type="caption">{t('createPlan.questions.limit')}</ThemedText>}
      {error && <ThemedText accessibilityRole="alert">{t('createPlan.questions.error')}</ThemedText>}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { marginTop: 12 },
});
