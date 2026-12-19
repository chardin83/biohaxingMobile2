import { useTheme } from 'expo-router/react-navigation';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { ThemedModal } from '@/components/ThemedModal';
import { ThemedText } from '@/components/ThemedText';
import AIConversation from '@/components/ui/AIConversation';
import AppButton from '@/components/ui/AppButton';
import { Card } from '@/components/ui/Card';
import type { ContainerScrollRef } from '@/components/ui/Container';
import { IconSymbol } from '@/components/ui/IconSymbol';
import PremiumOffer from '@/components/ui/PremiumOffer';
import { PREMIUM } from '@/constants/Premium';
import { type MetricId, metrics } from '@/locales/metrics';
import { analyzeMetric, askMetricQuestion, type MetricAnalysisContext, type MetricAnalysisResult, serializeMetricAnalysis } from '@/services/metricAnalysis';
import { useStorage } from '@/src/context/StorageContext';
import { type ChatMessage, createChatMessage } from '@/src/domain/Message';

import MetricSharingModal from './MetricSharingModal';

type ApprovedAnalysis = { data: string; includesLog: boolean; includesSupplements: boolean };

export default function MetricAnalysis({
  context,
  hasData,
  days,
  metricNames,
  metricId,
  scrollRef,
}: Readonly<{
  context: MetricAnalysisContext;
  hasData: boolean;
  days: number;
  metricNames: string[];
  metricId: MetricId;
  scrollRef: React.RefObject<ContainerScrollRef | null>;
}>) {
  const { t, i18n } = useTranslation();
  const { colors } = useTheme();
  const [premiumVisible, setPremiumVisible] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const { metricSharing, lifeStyleLog, takenDates } = useStorage();
  const [sharingVisible, setSharingVisible] = React.useState(false);
  const [approved, setApproved] = React.useState<ApprovedAnalysis>();
  const requestId = React.useRef(0);
  const hasAnalyzed = !!approved;
  const [result, setResult] = React.useState<MetricAnalysisResult | null>(null);
  const [history, setHistory] = React.useState<ChatMessage[]>([]);
  const [failedQuestion, setFailedQuestion] = React.useState<string | undefined>();
  const [error, setError] = React.useState(false);
  React.useEffect(() => {
    if (!approved) return;
    const revoked = !metricSharing.metrics ||
      (approved.includesLog && !metricSharing.lifeStyleLog) ||
      (approved.includesSupplements && !metricSharing.supplements);
    if (revoked) {
      requestId.current += 1;
      setApproved(undefined);
      setHistory([]);
      setResult(null);
      setFailedQuestion(undefined);
      setError(false);
    }
  }, [approved, metricSharing]);
  const pending = React.useRef(false);
  const mounted = React.useRef(true);
  React.useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const canAnalyze = (question?: string, sharing?: ApprovedAnalysis) => {
    if (!PREMIUM) {
      setPremiumVisible(true);
      return false;
    }
    if (pending.current || (!question && !hasData)) return false;
    if (!question && !sharing) {
      setSharingVisible(true);
      return false;
    }
    return true;
  };

  const requestAnalysis = (nextHistory: ChatMessage[], request?: ApprovedAnalysis) => {
    const messages = nextHistory.map(({ role, content }) => ({ role, content }));
    const language = i18n.resolvedLanguage ?? i18n.language;
    if (request) return analyzeMetric(request.data, language, messages);

    const descriptionKey = metrics[metricId].descriptionKey;
    const description = descriptionKey ? t(`metrics:${descriptionKey}`, { defaultValue: '' }) : '';
    return askMetricQuestion({ name: metricNames[0], description }, language, messages);
  };

  const isCurrentRequest = (id: number) => mounted.current && id === requestId.current;

  const analyze = async (question?: string, sharing?: ApprovedAnalysis) => {
    if (!canAnalyze(question, sharing)) return;
    const id = requestId.current;
    pending.current = true;
    setBusy(true);
    setError(false);
    const nextHistory: ChatMessage[] = question ? [...history, createChatMessage({ role: 'user', content: question })] : [];
    try {
      const content = await requestAnalysis(nextHistory, sharing ?? approved);
      if (!isCurrentRequest(id)) return;
      setResult(content);
      setHistory([...(question ? nextHistory : history), createChatMessage({ role: 'assistant', content: JSON.stringify(content) })]);
      if (sharing) setApproved(sharing);
      setFailedQuestion(undefined);
    } catch {
      if (isCurrentRequest(id)) {
        setError(true);
        setFailedQuestion(question);
      }
    } finally {
      pending.current = false;
      if (mounted.current) setBusy(false);
    }
  };

  return (
    <Card>
      <View style={styles.heading}>
        <IconSymbol name="sparkles" size={22} color={colors.primary} />
        <ThemedText type="title3" style={[styles.title, { color: colors.cardTitle }]}>
          {t('metrics:aiAnalysis.title')}
        </ThemedText>
      </View>
      {hasAnalyzed ? (
        <ThemedText type="caption" style={{ color: colors.textMuted }}>
          {t('metrics:aiAnalysis.summary', { count: days, metrics: metricNames.join(' · ') })}
        </ThemedText>
      ) : (
        <ThemedText>{t('metrics:aiAnalysis.description')}</ThemedText>
      )}
      {!hasData && <ThemedText>{t('metrics:aiAnalysis.noData')}</ThemedText>}
      {error && (
        <View>
          <ThemedText accessibilityRole="alert">{t('metrics:aiAnalysis.error')}</ThemedText>
          {failedQuestion && <AppButton title={t('metrics:aiAnalysis.retry')} disabled={busy} onPress={() => analyze(failedQuestion)} />}
        </View>
      )}
      {!hasAnalyzed && (
        <AppButton
          title={t(PREMIUM ? 'metrics:aiAnalysis.analyze' : 'metrics:aiAnalysis.unlock')}
          variant={PREMIUM ? 'primary' : 'premium'}
          busy={busy}
          disabled={busy || (PREMIUM && !hasData)}
          onPress={() => analyze()}
          style={styles.button}
        />
      )}
      {!PREMIUM && (
        <ThemedText type="caption" style={[styles.premiumNote, { color: colors.textMuted }]}>
          {t('metrics:aiAnalysis.premiumOnly')}
        </ThemedText>
      )}
      <AIConversation
        history={history}
        scrollRef={scrollRef}
        topOffset={100}
        getAnswerContent={content => (JSON.parse(content) as MetricAnalysisResult).analysis}
        questions={result?.followUpQuestions ?? (t(`metrics:starterQuestions.${metricId}`, { returnObjects: true }) as string[])}
        onQuestionPress={question => analyze(question)}
        busy={busy}
        description={hasAnalyzed ? t('metrics:aiAnalysis.followUpDescription') : undefined}
      />
      {sharingVisible && (
        <MetricSharingModal
          onClose={() => setSharingVisible(false)}
          onConfirm={sharing => {
            setSharingVisible(false);
            return analyze(undefined, {
              data: serializeMetricAnalysis(context, {
                lifeStyleLog: sharing.lifeStyleLog ? lifeStyleLog : undefined,
                takenDates: sharing.supplements ? takenDates : undefined,
              }),
              includesSupplements: sharing.supplements,
              includesLog: sharing.lifeStyleLog,
            });
          }}
        />
      )}
      {premiumVisible && (
        <ThemedModal visible title={t('common:premium.premium')} onClose={() => setPremiumVisible(false)} showCancelButton={false}>
          <PremiumOffer onDismiss={() => setPremiumVisible(false)} />
        </ThemedModal>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  heading: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 14 },
  title: { flex: 1, fontSize: 18 },
  button: {
    marginTop: 14,
  },
  premiumNote: { marginTop: 6, textAlign: 'center' },
});
