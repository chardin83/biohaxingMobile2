import { useTheme } from 'expo-router/react-navigation';
import { useState } from 'react';
import { StyleSheet, type ViewInstance } from 'react-native';

import { ThemedText, type ThemedTextVariant } from '@/components/ThemedText';
import type { Reference } from '@/types/reference';

import ReferenceList from './ReferenceList';

// Distinguish repeated headings and citations without depending on unrelated siblings.
function createKeyGenerator() {
  const counts = new Map<string, number>();
  return (value: string) => {
    const occurrence = (counts.get(value) ?? 0) + 1;
    counts.set(value, occurrence);
    return `${occurrence}:${value}`;
  };
}

function splitBlocks(text: string) {
  const blocks: { key: string; heading: boolean; value: string }[] = [];
  const keyFor = createKeyGenerator();
  const lines: string[] = [];
  const flushText = () => {
    const value = lines.join('\n');
    if (value) blocks.push({ key: keyFor(value), heading: false, value });
    lines.length = 0;
  };

  for (const line of text.split(/\r?\n/)) {
    if (line.startsWith('## ') && line.length > 3) {
      while (lines.at(-1) === '') lines.pop();
      flushText();
      blocks.push({ key: keyFor(line), heading: true, value: line.slice(3) });
    } else if (line || lines.length || !blocks.length) {
      lines.push(line);
    }
  }
  flushText();
  return blocks;
}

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

  const blocks = splitBlocks(text);
  const content = blocks.map(block => {
    if (block.heading) {
      return (
        <ThemedText key={block.key} type="title3" accessibilityRole="header" style={block === blocks[0] ? undefined : styles.heading}>
          {block.value}
        </ThemedText>
      );
    }
    const citationKey = createKeyGenerator();
    return (
      <ThemedText key={block.key} type={textType}>
        {references.length ? block.value.split(/(\(\d+(?:[–,-]\s*\d+)*\))/).map((part, index) =>
          index % 2 ? (
            <ThemedText key={citationKey(part)} type={textType} style={{ color: colors.primary }} accessibilityRole="button" onPress={() => showCitation(part)}>
              {part}
            </ThemedText>
          ) : part
        ) : block.value}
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

const styles = StyleSheet.create({ heading: { marginTop: 16 } });
