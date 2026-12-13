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
  referencesTitle: string;
  textType?: ThemedTextVariant;
  onFocusReference?: (target: ViewInstance) => void;
}>) {
  const { colors } = useTheme();
  const [referencesOpen, setReferencesOpen] = useState(false);
  const [focusedNumbers, setFocusedNumbers] = useState<readonly number[]>([]);

  if (!references.length) return <ThemedText type={textType}>{text}</ThemedText>;

  const showCitation = (citation: string) => {
    const ranges = citation.slice(1, -1).split(',').map(part => part.trim().split(/[–-]/).map(Number));
    const numbers = Array.from({ length: references.length }, (_, index) => index + 1);
    setFocusedNumbers(numbers.filter(number => ranges.some(([first, last = first]) => number >= first && number <= last)));
    setReferencesOpen(true);
  };

  return (
    <>
      <ThemedText type={textType}>
        {text.split(/(\(\d+(?:[–,-]\s*\d+)*\))/).map((part, index) =>
          index % 2 ? (
            <ThemedText key={`${index}-${part}`} type={textType} style={{ color: colors.primary }} accessibilityRole="button" onPress={() => showCitation(part)}>
              {part}
            </ThemedText>
          ) : part
        )}
      </ThemedText>
      <ReferenceList
        title={referencesTitle}
        references={references}
        isOpen={referencesOpen}
        onOpenChange={setReferencesOpen}
        focusedNumbers={focusedNumbers}
        onFocusReference={onFocusReference}
      />
    </>
  );
}
