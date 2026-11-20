import React from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { type ChatMessage, createChatMessage } from '@/app/domain/Message';
import { ThemedText } from '@/components/ThemedText';
import AIConversation from '@/components/ui/AIConversation';
import type { ContainerScrollRef } from '@/components/ui/Container';
import XPBadge from '@/components/ui/XPBadge';
import { getInsightQuestionXP, INSIGHT_QUESTION_TYPES, type InsightQuestionType } from '@/constants/tipXP';
import { useCoachQuestions } from '@/hooks/useCoachQuestions';
import type { AnswerWithFollowUps } from '@/services/answerWithFollowUps';
import { askTipQuestion } from '@/services/gptServices';

const insightQuestions = {
  studies: { label: 'whatStudiesExist', icon: 'book' },
  experts: { label: 'whoAreTheExperts', icon: 'person' },
  risks: { label: 'whatAreTheRisks', icon: 'warning' },
} as const;

type CriticalThinkingSectionProps = Readonly<{
  askedQuestions: readonly string[];
  tipTitle: string;
  tipDescription: string;
  onQuestionAnswered: (type: InsightQuestionType) => void;
  scrollRef?: React.RefObject<ContainerScrollRef | null>;
}>;

export default function CriticalThinkingSection({ askedQuestions, tipTitle, tipDescription, onQuestionAnswered, scrollRef }: CriticalThinkingSectionProps) {
  const { t } = useTranslation('common');
  const { ready, remaining, consumeQuestion } = useCoachQuestions();
  const [history, setHistory] = React.useState<ChatMessage[]>([]);
  const [answeredThisVisit, setAnsweredThisVisit] = React.useState<InsightQuestionType[]>([]);
  const [followUpQuestions, setFollowUpQuestions] = React.useState<AnswerWithFollowUps['followUpQuestions']>();
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState(false);
  const pending = React.useRef(false);
  const quotaReached = ready && remaining <= 0;
  const suggestions = INSIGHT_QUESTION_TYPES.map(type => ({ type, label: t(`common:tipDetails.${insightQuestions[type].label}`) }));
  const getQuestionType = (question: string) => suggestions.find(({ label }) => label === question)?.type;

  const isStarterDisabled = (question: string) => {
    const type = getQuestionType(question);
    return type !== undefined && answeredThisVisit.includes(type);
  };

  const askQuestion = async (question: string) => {
    const questionType = getQuestionType(question);
    if (pending.current || isStarterDisabled(question) || (!questionType && (!ready || quotaReached))) return;
    pending.current = true;
    setBusy(true);
    setError(false);

    try {
      if (!questionType && !(await consumeQuestion())) return;
      const nextHistory = [...history, createChatMessage({ role: 'user', content: question })];
      const { analysis, followUpQuestions: nextQuestions } = await askTipQuestion(tipTitle, tipDescription, nextHistory, questionType);
      setHistory([...nextHistory, createChatMessage({ role: 'assistant', content: analysis })]);
      setFollowUpQuestions(nextQuestions);
      if (questionType) {
        setAnsweredThisVisit(previous => [...previous, questionType]);
        if (!askedQuestions.includes(questionType)) onQuestionAnswered(questionType);
      }
    } catch {
      setError(true);
    } finally {
      pending.current = false;
      setBusy(false);
    }
  };

  return (
    <View style={styles.section}>
      <ThemedText type="title3">{t('common:tipDetails.criticalThinking')}</ThemedText>
      <AIConversation
        history={history}
        scrollRef={scrollRef}
        topOffset={100}
        questions={suggestions.map(({ label }) => label)}
        followUpQuestions={followUpQuestions}
        isQuestionDisabled={isStarterDisabled}
        getQuestionIcon={question => {
          const type = getQuestionType(question);
          return type && insightQuestions[type].icon;
        }}
        onQuestionPress={askQuestion}
        busy={busy}
        composerDisabled={!ready || quotaReached}
        renderQuestionAccessory={question => {
          const type = getQuestionType(question);
          if (!type) return null;
          const xp = answeredThisVisit.includes(type) ? 0 : getInsightQuestionXP(askedQuestions, type);
          return <XPBadge amount={xp} showPlus checked={xp === 0} />;
        }}
      />
      {quotaReached && <ThemedText type="caption">{t('common:createPlan.questions.limit')}</ThemedText>}
      {error && <ThemedText accessibilityRole="alert">{t('common:createPlan.questions.error')}</ThemedText>}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { marginBottom: 20 },
});
