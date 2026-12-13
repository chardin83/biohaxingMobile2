import React from 'react';
import { StyleSheet, View, type ViewInstance } from 'react-native';

import ChatMessageContent from '@/components/ChatMessageContent';
import { ThemedText } from '@/components/ThemedText';
import type { ChatMessage } from '@/src/domain/Message';

import AIChatBox from './AIChatBox';
import type { ContainerScrollRef } from './Container';

type AIConversationProps = React.ComponentProps<typeof AIChatBox> &
  Readonly<{
    history: readonly ChatMessage[];
    scrollRef?: React.RefObject<ContainerScrollRef | null>;
    topOffset?: number;
    getAnswerContent?: (content: string) => string;
  }>;

export default function AIConversation({ history, scrollRef, topOffset = 16, getAnswerContent, ...chatBoxProps }: AIConversationProps) {
  const latestTurnRef = React.useRef<ViewInstance>(null);
  const lastScrolledTurn = React.useRef<string | null>(null);
  const lastMessage = history.at(-1);
  const previousMessage = history.at(-2);
  const latestTurn = previousMessage?.role === 'user' ? previousMessage : lastMessage;
  const anchorId = lastMessage?.role === 'assistant' ? latestTurn?.id : undefined;

  const scrollToLatestTurn = (id: string) => {
    const target = latestTurnRef.current;
    const container = scrollRef?.current;
    if (!target || !container || id !== anchorId || lastScrolledTurn.current === id) return;
    lastScrolledTurn.current = id;
    container.scrollToElement(target, { align: 'top', topOffset });
  };

  return (
    <>
      {history.length > 0 && (
        <View accessibilityLiveRegion="polite" style={styles.history}>
          {history.map(message => {
            const isAnchor = message.id === anchorId;
            return (
              <View
                key={message.id}
                ref={isAnchor ? latestTurnRef : undefined}
                collapsable={isAnchor ? false : undefined}
                onLayout={isAnchor ? () => scrollToLatestTurn(message.id) : undefined}
              >
                {message.role === 'user' ? (
                  <ThemedText type="title3" accessibilityRole="header">
                    {message.content}
                  </ThemedText>
                ) : (
                  <ChatMessageContent content={getAnswerContent?.(message.content) ?? message.content} />
                )}
              </View>
            );
          })}
        </View>
      )}
      <AIChatBox {...chatBoxProps} />
    </>
  );
}

const styles = StyleSheet.create({
  history: { marginTop: 12, gap: 8 },
});
