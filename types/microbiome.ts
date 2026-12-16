import { microbiome } from '@/locales/microbiome';

export type MicrobiomeSupportEntry = {
  microbe: string;
  supportLevel: 'high' | 'medium' | 'low' | 'unknown';
  linkedNutrients: string[];
  likelyFoods: string[];
  rationale?: string;
};

const gutBacteria = new Set(microbiome.map(item => item.id));

export const hasNamedMicrobiomeSupport = ({ microbe, supportLevel }: Pick<MicrobiomeSupportEntry, 'microbe' | 'supportLevel'>) =>
  gutBacteria.has(microbe) && (supportLevel === 'low' || supportLevel === 'medium' || supportLevel === 'high');

const supportLevelScore = (value: MicrobiomeSupportEntry['supportLevel']): number => {
  if (value === 'high') return 3;
  if (value === 'medium') return 2;
  if (value === 'low') return 1;
  return 0;
};

export const mergeMicrobiomeSupportLists = (entries: MicrobiomeSupportEntry[]): MicrobiomeSupportEntry[] => {
  const byMicrobe = new Map<string, MicrobiomeSupportEntry>();

  entries.forEach(entry => {
    const key = entry.microbe.trim();
    if (!gutBacteria.has(key)) return;

    const existing = byMicrobe.get(key);
    if (!existing) {
      byMicrobe.set(key, {
        microbe: key,
        supportLevel: entry.supportLevel,
        linkedNutrients: Array.from(new Set(entry.linkedNutrients)),
        likelyFoods: Array.from(new Set(entry.likelyFoods)),
        rationale: entry.rationale,
      });
      return;
    }

    const nextLevel = supportLevelScore(entry.supportLevel) > supportLevelScore(existing.supportLevel) ? entry.supportLevel : existing.supportLevel;

    byMicrobe.set(key, {
      microbe: existing.microbe,
      supportLevel: nextLevel,
      linkedNutrients: Array.from(new Set([...existing.linkedNutrients, ...(entry.linkedNutrients ?? [])])),
      likelyFoods: Array.from(new Set([...existing.likelyFoods, ...(entry.likelyFoods ?? [])])),
      rationale: existing.rationale ?? entry.rationale,
    });
  });

  return Array.from(byMicrobe.values());
};
