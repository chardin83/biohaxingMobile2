import React from 'react';
import { ScrollView, StyleSheet } from 'react-native';

import type { IdentifiedFood } from '@/types/nutrition/nutritionAnalysis';

import { AnalysisScanner } from './AnalysisScanner';
import { IngredientList } from './IngredientList';

export function IngredientAnalysisScanner({
  ingredients,
  height = 260,
  active = true,
}: Readonly<{ ingredients: readonly IdentifiedFood[]; height?: number; active?: boolean }>) {
  return (
    <AnalysisScanner height={height} active={active}>
      <ScrollView style={styles.scrollView}>
        <IngredientList ingredients={ingredients} style={{ minHeight: height }} />
      </ScrollView>
    </AnalysisScanner>
  );
}

const styles = StyleSheet.create({
  scrollView: { flex: 1 },
});
