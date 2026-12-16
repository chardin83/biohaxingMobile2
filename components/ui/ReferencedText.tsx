import { useTheme } from 'expo-router/react-navigation';
import { useState } from 'react';
import type { ViewInstance } from 'react-native';

import { ThemedText, type ThemedTextVariant } from '@/components/ThemedText';
import type { Reference } from '@/types/reference';

import ReferenceList from './ReferenceList';

export default function ReferencedText({
  text,
  references = [],
  referencesTitle,
  textType = 'caption',
  onFocusReference,
}: Readonly<{
  text: string;
  references?: readonly Reference[];
  referencesTitle?: string;
  textType?: ThemedTextVariant;
  onFocusReference?: (target: ViewInstance) => void;
}>) {
  const { colors } = useTheme();
  const [referencesOpen, setReferencesOpen] = useState(false);
  const [focusedNumbers, setFocusedNumbers] = useState<readonly number[]>([]);

  const showCitation = (citation: string) => {
    const ranges = citation.slice(1, -1).split(',').map(part => part.trim().split(/[–-]/).map(Number));
    const numbers = Array.from({ length: references.length }, (_, index) => index + 1);
    setFocusedNumbers(numbers.filter(number => ranges.some(([first, last = first]) => number >= first && number <= last)));
    setReferencesOpen(true);
  };

  // Use ## on its own line for a section heading in translated text.
  const blocks = text.split(/(?:^|\n+)(## [^\n]+)(?:\n+|$)/);
  const content = blocks.map((block, blockIndex) => {
    if (!block) return null;
    if (blockIndex % 2) {
      return (
        <ThemedText key={blockIndex} type="title3" accessibilityRole="header" style={{ marginTop: blockIndex > 1 || blocks[0] ? 16 : 0 }}>
          {block.slice(3)}
        </ThemedText>
      );
    }
    return (
      <ThemedText key={blockIndex} type={textType}>
        {references.length ? block.split(/(\(\d+(?:[–,-]\s*\d+)*\))/).map((part, index) =>
          index % 2 ? (
            <ThemedText key={`${index}-${part}`} type={textType} style={{ color: colors.primary }} accessibilityRole="button" onPress={() => showCitation(part)}>
              {part}
            </ThemedText>
          ) : part
        ) : block}
      </ThemedText>
    );
  });

  if (!references.length) return <>{content}</>;

  return (
    <>
      {content}
      <ReferenceList
        title={referencesTitle ?? ''}
        references={references}
        isOpen={referencesOpen}
        onOpenChange={setReferencesOpen}
        focusedNumbers={focusedNumbers}
        onFocusReference={onFocusReference}
      />
    </>
  );
}
