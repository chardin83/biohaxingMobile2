import * as Localization from 'expo-localization'; // Use expo-localization
import i18next from 'i18next';
import { initReactI18next } from 'react-i18next';

import enAreas from '../locales/en/areas.json';
import enCommon from '../locales/en/common.json';
import enFood from '../locales/en/food.json';
import enGenes from '../locales/en/genes.json';
import enJournal from '../locales/en/journal.json';
import enLevels from '../locales/en/levels.json';
import enMetrics from '../locales/en/metrics.json';
import enMicrobiome from '../locales/en/microbiome.json';
import enPrompts from '../locales/en/prompts.json';
import enSettings from '../locales/en/settings.json';
import enSupplements from '../locales/en/supplements.json';
import enTipGroups from '../locales/en/tipGroups.json';
import enTips from '../locales/en/tips.json';
import enTraining from '../locales/en/training.json';
import svAreas from '../locales/sv/areas.json';
import svCommon from '../locales/sv/common.json';
import svFood from '../locales/sv/food.json';
import svGenes from '../locales/sv/genes.json';
import svJournal from '../locales/sv/journal.json';
import svLevels from '../locales/sv/levels.json';
import svMetrics from '../locales/sv/metrics.json';
import svMicrobiome from '../locales/sv/microbiome.json';
import svPrompts from '../locales/sv/prompts.json';
import svSettings from '../locales/sv/settings.json';
import svSupplements from '../locales/sv/supplements.json';
import svTipGroups from '../locales/sv/tipGroups.json';
import svTips from '../locales/sv/tips.json';
import svTraining from '../locales/sv/training.json';

// Define resources for i18n
const resources = {
  en: {
    common: enCommon,
    food: enFood,
    tips: enTips,
    tipGroups: enTipGroups,
    supplements: enSupplements,
    areas: enAreas,
    levels: enLevels,
    prompts: enPrompts,
    genes: enGenes,
    journal: enJournal,
    metrics: enMetrics,
    microbiome: enMicrobiome,
      settings: enSettings,
      training: enTraining,
  },
  sv: {
    common: svCommon,
    food: svFood,
    tips: svTips,
    tipGroups: svTipGroups,
    supplements: svSupplements,
    areas: svAreas,
    levels: svLevels,
    prompts: svPrompts,
    genes: svGenes,
    journal: svJournal,
    metrics: svMetrics,
    microbiome: svMicrobiome,
      settings: svSettings,
      training: svTraining,
  },
};

// Custom Language Detector for Expo
const customLanguageDetector = {
  type: 'languageDetector' as const,
  async: true,
  detect: (callback: (language: string) => void) => {
    const locales = Localization.getLocales();
    const rawLanguage =
      locales[0]?.languageCode ??
      locales[0]?.languageTag?.split('-')[0] ??
      'en';
    const locale = rawLanguage.toLowerCase().startsWith('sv') ? 'sv' : 'en';
    console.log('Language chosen for i18n:', locale);
    callback(locale);
  },
  init: () => {},
  cacheUserLanguage: () => {},
};

// Initialize i18n
i18next
  .use(customLanguageDetector)
  .use(initReactI18next)
  .init({
    resources,
    fallbackLng: 'en',
    debug: false,
    defaultNS: 'common', // Default namespace
    ns: ['tipGroups', 'common', 'food', 'tips', 'supplements', 'areas', 'levels', 'prompts', 'genes', 'metrics', 'microbiome', 'settings', 'training', 'journal'], // Available namespaces
    interpolation: {
      escapeValue: false, // Not needed for React
    },
  })
  .catch(error => {
    console.error('Failed to initialize i18n:', error);
  });

export default i18next;
