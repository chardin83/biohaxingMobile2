import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';

export function useNumberFormat(maximumFractionDigits: number, minimumFractionDigits = 0) {
  const { i18n } = useTranslation();
  const language = i18n?.language;

  return useMemo(
    () => new Intl.NumberFormat(language, { maximumFractionDigits, minimumFractionDigits, useGrouping: false }).format,
    [language, maximumFractionDigits, minimumFractionDigits]
  );
}
