import { useTheme } from 'expo-router/react-navigation';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { ThemedText } from '@/components/ThemedText';
import type { IconSymbolName } from '@/components/ui/icon-symbol-map';
import { IconSymbol } from '@/components/ui/IconSymbol';

type Props = Readonly<{
  questions?: readonly string[];
  followUpQuestions?: readonly string[];
  isQuestionDisabled?: (question: string) => boolean;
  onQuestionPress: (question: string) => void;
  getQuestionIcon?: (question: string) => IconSymbolName | undefined;
  renderQuestionAccessory?: (question: string) => React.ReactNode;
  busy?: boolean;
  disabled?: boolean;
  composerDisabled?: boolean;
  description?: string;
}>;

export default function AIChatBox({
  questions = [],
  followUpQuestions = [],
  isQuestionDisabled,
  onQuestionPress,
  getQuestionIcon,
  renderQuestionAccessory,
  busy = false,
  disabled = false,
  composerDisabled = false,
  description,
}: Props) {
  const { colors } = useTheme();
  const { t } = useTranslation('common');
  const [question, setQuestion] = React.useState('');
  const isDisabled = busy || disabled;
  const canCompose = !isDisabled && !composerDisabled;
  const canSend = canCompose && question.trim().length > 0;

  const sendQuestion = () => {
    if (!canSend) return;
    onQuestionPress(question.trim());
    setQuestion('');
  };

  const renderQuestion = (suggestion: string, followUp = false) => {
    const icon = followUp ? undefined : getQuestionIcon?.(suggestion);
    const questionDisabled = followUp ? !canCompose : isDisabled || isQuestionDisabled?.(suggestion);
    return (
      <Pressable
        key={suggestion}
        accessibilityRole="button"
        accessibilityLabel={suggestion}
        accessibilityState={{ disabled: questionDisabled }}
        disabled={questionDisabled}
        onPress={() => onQuestionPress(suggestion)}
        style={({ pressed }) => {
          const activeOpacity = pressed ? 0.7 : 1;
          return [styles.tile, { backgroundColor: colors.overlayLight, opacity: questionDisabled ? 0.5 : activeOpacity }];
        }}
      >
        {icon && <IconSymbol name={icon} size={20} color={colors.textMuted} />}
        <ThemedText type="caption" style={styles.questionLabel}>
          {suggestion}
        </ThemedText>
        {!followUp && renderQuestionAccessory?.(suggestion)}
      </Pressable>
    );
  };

  return (
    <View style={[styles.container, { borderColor: colors.borderLight }]}>
      <View style={styles.heading}>
        <IconSymbol name="aiChat" size={32} color={colors.textMuted} />
        <ThemedText type="defaultSemiBold" style={styles.title}>
          {t('aiChatBox.title')}
        </ThemedText>
      </View>
      <ThemedText type="caption" style={{ color: colors.textMuted }}>
        {description ?? t('aiChatBox.description')}
      </ThemedText>
      {questions.length > 0 && <View style={styles.questions}>{questions.map(suggestion => renderQuestion(suggestion))}</View>}
      {followUpQuestions.length > 0 && (
        <View style={styles.questions}>
          <ThemedText type="caption" style={{ color: colors.textMuted }}>
            {t('aiChatBox.followUpTitle')}
          </ThemedText>
          {followUpQuestions.map(suggestion => renderQuestion(suggestion, true))}
        </View>
      )}
      <View style={[styles.composer, { borderColor: colors.border, backgroundColor: colors.overlayLight }]}>
        <TextInput
          value={question}
          onChangeText={setQuestion}
          placeholder={t('aiChatBox.placeholder')}
          accessibilityLabel={t('aiChatBox.placeholder')}
          placeholderTextColor={colors.textMuted}
          style={[styles.input, { color: colors.text }]}
          editable={canCompose}
          multiline
          maxLength={2000}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('aiChatBox.send')}
          accessibilityState={{ disabled: !canSend, busy }}
          disabled={!canSend}
          onPress={sendQuestion}
          style={({ pressed }) => {
            const activeOpacity = pressed ? 0.7 : 1;
            return [styles.send, { opacity: canSend ? activeOpacity : 0.4 }];
          }}
        >
          <IconSymbol name="paperplane.fill" size={20} color={canSend ? colors.primaryText : colors.textMuted} />
        </Pressable>
      </View>
      {busy && (
        <ThemedText type="caption" accessibilityLiveRegion="polite" style={{ color: colors.textMuted }}>
          {t('aiChatBox.answering')}
        </ThemedText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { marginTop: 16, paddingTop: 14, borderTopWidth: StyleSheet.hairlineWidth, gap: 8 },
  heading: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { flex: 1 },
  questions: { gap: 8, marginTop: 4 },
  tile: { borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12, minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 8 },
  questionLabel: { flex: 1 },
  composer: { flexDirection: 'row', alignItems: 'flex-end', borderWidth: StyleSheet.hairlineWidth, borderRadius: 16, paddingLeft: 14, marginTop: 4 },
  input: { flex: 1, fontSize: 14, lineHeight: 20, minHeight: 48, maxHeight: 120, paddingVertical: 14, textAlignVertical: 'top' },
  send: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
});
