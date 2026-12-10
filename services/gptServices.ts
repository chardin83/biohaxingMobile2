// services/gptService.ts
import debug from 'debug';
import { File } from 'expo-file-system';
import { t } from 'i18next';
import { Platform } from 'react-native';

import { ENDPOINTS } from '@/config';
import { AIPrompts } from '@/constants/AIPrompts';
import { PREMIUM } from '@/constants/Premium';
import type { InsightQuestionType } from '@/constants/tipXP';
import englishFood from '@/locales/en/food.json';
import swedishFood from '@/locales/sv/food.json';
import { tips } from '@/locales/tips';
import { parseAnswerWithFollowUps } from '@/services/answerWithFollowUps';
import { type ArchivedPlansByCategory, type PlanDraft, PlansByCategory } from '@/src/context/storage/plans/planTypes';
import type { UserProfile } from '@/src/context/storage/userProfile/userProfileTypes';
import { ReasonSummary } from '@/src/context/StorageContext';
import { GPTResponse } from '@/src/domain/GPTResponse';
import { Message } from '@/src/domain/Message';
import i18n from '@/src/i18n';
import type { ProfileSharing } from '@/types/aiSharing';
import type { BarcodeEnrichmentInput } from '@/types/nutrition/barcodeAnalysis';
import { FOOD_NUTRIENT_PROFILES, type FoodKey } from '@/types/nutrition/foodProfiles';
import type { IdentifiedFood } from '@/types/nutrition/nutritionAnalysis';
import { getArchivedPlanContext } from '@/utils/archivedPlanContext';
import { getSharedPlanProfile, isTipAgeEligible } from '@/utils/planProfile';
import { resolvePlanTip } from '@/utils/resolvePlanTip';

const log = debug('app:gptServices');

type SupportLevel = 'high' | 'medium' | 'low' | 'unknown';
type DrinkConfidence = 'high' | 'medium' | 'low' | 'unknown';

export type DrinkType =
  | 'water'
  | 'coffee'
  | 'tea'
  | 'coffee_with_milk'
  | 'tea_with_milk'
  | 'soft_drink'
  | 'sugar_free_soft_drink'
  | 'energy_drink'
  | 'sugar_free_energy_drink'
  | 'juice'
  | 'milk'
  | 'oat_drink'
  | 'almond_drink'
  | 'red_wine'
  | 'white_wine'
  | 'beer'
  | 'spirits'
  | 'oak_aged_spirits'
  | 'drink';

export const ALCOHOL_TYPES = ['red_wine', 'white_wine', 'beer', 'spirits', 'oak_aged_spirits'] as const satisfies readonly DrinkType[];

export type AlcoholType = (typeof ALCOHOL_TYPES)[number];

export const isAlcohol = (type: DrinkType): type is AlcoholType => ALCOHOL_TYPES.includes(type as AlcoholType);

export type DetectedDrink = {
  type: DrinkType;
  name: string;
  amountMl?: number;
  milkAmountMl?: number;
  sugarFree?: boolean;
  caffeinated?: boolean;
  confidence: DrinkConfidence;
};

export interface NutritionAnalysisResponse {
  analysisTier?: NutritionAnalysisTier;
  mealName?: string;
  detectedFoods?: IdentifiedFood[];
  analyzedFoods?: IdentifiedFood[];
  type: 'identification' | 'match_result' | 'text' | 'nutrition' | 'error';
  content?: string;
  match?: boolean;
  confidence?: number;
  uploadedFileId?: string;
  raw?: any;

  detectedDrinks?: DetectedDrink[];

  nutrition?: {
    mealName?: string;
    protein?: number;
    calories?: number;
    carbohydrates?: number;
    sugarsGrams?: number;
    addedSugarGrams?: number;
    saltGrams?: number;
    fat?: number;
    fiber?: number;
    glycemicIndex?: number;
    caffeineMg?: number;
    spermidineMg?: number;
    ergothioneineMg?: number;
    coq10Mg?: number;
    alcoholGrams?: number;

    nutritionDetails?: {
      glycemicIndex?: number;
      caffeineMg?: number;
      alcoholGrams?: number;
      fiber?: {
        total?: number;
        gelForming?: number;
        nonGelForming?: number;
        fermentable?: number;
        subtypes?: Array<{
          subtype: string;
          amountG?: number;
          likelySources?: string[];
        }>;
        unit?: 'g';
      };

      polyphenols?: {
        totalMg?: number;
        byType?: Record<string, number>;
        likelySources?: string[];
      };

      minerals?: {
        totalMg?: number;
        sodium?: number;
        potassium?: number;
        magnesium?: number;
        calcium?: number;
        iron?: number;
        zinc?: number;
        selenium?: number;
        iodine?: number;
        phosphorus?: number;
        copper?: number;
        manganese?: number;
      };

      vitamins?: {
        totalMg?: number;
        vitamin_a?: number;
        vitamin_c?: number;
        vitamin_d?: number;
        vitamin_e?: number;
        vitamin_k?: number;
        vitamin_b1?: number;
        vitamin_b2?: number;
        vitamin_b3?: number;
        vitamin_b5?: number;
        vitamin_b6?: number;
        vitamin_b7?: number;
        vitamin_b9?: number;
        vitamin_b12?: number;
      };

      microbiomeSupport?: Array<{
        microbe: string;
        supportLevel: SupportLevel;
        linkedNutrients: string[];
        likelyFoods: string[];
        rationale?: string;
      }>;
    };

    aminoAcidsByType?: Record<string, number>;
    vitaminsByType?: Record<string, number>;

    weeklyTrackingSignals?:
      | Record<string, string[] | number>
      | Array<{
          key?: string;
          trackingKey?: string;
          items?: string[];
          count?: number;
          increment?: number;
          countIncrement?: number;
        }>;

    confidenceLabel?: SupportLevel;
    analysisMode?: 'observed' | 'estimated' | 'fallback';
    foodSources?: string[];
    aiAssumptions?: string[];
    referenceSources?: string[];

    [k: string]: any;
  };

  nutritionDetails?: {
    glycemicIndex?: number;
    caffeineMg?: number;
    alcoholGrams?: number;
    fiber?: {
      total?: number;
      gelForming?: number;
      nonGelForming?: number;
      fermentable?: number;
      subtypes?: Array<{
        subtype: string;
        amountG?: number;
        likelySources?: string[];
      }>;
      unit?: 'g';
    };

    polyphenols?: {
      totalMg?: number;
      byType?: Record<string, number>;
      likelySources?: string[];
    };

    minerals?: Record<string, number | undefined>;
    vitamins?: Record<string, number | undefined>;

    microbiomeSupport?: Array<{
      microbe: string;
      supportLevel: SupportLevel;
      linkedNutrients: string[];
      likelyFoods: string[];
      rationale?: string;
    }>;
  };

  aminoAcidsByType?: Record<string, number>;
  vitaminsByType?: Record<string, number>;

  weeklyTrackingSignals?:
    | Record<string, string[] | number>
    | Array<{
        key?: string;
        trackingKey?: string;
        items?: string[];
        count?: number;
        increment?: number;
        countIncrement?: number;
      }>;

  confidenceLabel?: SupportLevel;
  analysisMode?: 'observed' | 'estimated' | 'fallback';
  foodSources?: string[];
  aiAssumptions?: string[];
  referenceSources?: string[];

  message?: string;
}

type TrackingTargetInput = {
  key: string;
  unit: 'items' | 'count';
  amount?: number;
  aiInstruction?: string;
};

export type NutritionAnalysisTier = 'free' | 'premium' | 'trial';

export type NutritionAnalysisFeatures = {
  fiberBreakdown?: boolean;
  polyphenolBreakdown?: boolean;
  aminoAcidBreakdown?: boolean;
  microbiomeSupport?: boolean;
};

type AnalyseParams = {
  mealName?: string;
  stage?: 'identify' | 'analyze' | 'enrich';
  barcodeProduct?: BarcodeEnrichmentInput;
  confirmedFoods?: IdentifiedFood[];
  uri?: string;
  name?: string;
  type?: string;
  mealDescription?: string;
  file_base64?: string;
  mime?: string;
  ingredientListUri?: string;
  ingredientListName?: string;
  ingredientListType?: string;
  ingredientListBase64?: string;
  ingredientListMime?: string;
  prompt?: string;
  supplement?: string;
  locale?: 'sv' | 'en';
  trackingTargets?: TrackingTargetInput[];
  analysisTier?: NutritionAnalysisTier;
  analysisFeatures?: NutritionAnalysisFeatures;
};

async function appendNutritionFile(form: FormData, params: AnalyseParams): Promise<void> {
  if (params.stage === 'enrich' && params.barcodeProduct) return;
  if (params.file_base64) {
    const raw = params.file_base64.includes(',') ? params.file_base64.split(',')[1] : params.file_base64;
    form.append('file_base64', raw);
    form.append('mime', params.mime ?? 'image/jpeg');
    return;
  }

  if (params.uri) {
    if (Platform.OS === 'web') {
      const image = await fetch(params.uri);
      if (!image.ok) throw new Error('Could not read the selected image');
      form.append('file', await image.blob(), params.name ?? `upload_${Date.now()}.jpg`);
    } else {
      form.append('file', new File(params.uri));
    }
    return;
  }

  throw new Error('No file data provided to NutritionAnalyze');
}

async function appendIngredientFile(form: FormData, params: AnalyseParams): Promise<void> {
  if (params.ingredientListBase64) {
    const raw = params.ingredientListBase64.includes(',') ? params.ingredientListBase64.split(',')[1] : params.ingredientListBase64;
    form.append('ingredient_list_base64', raw);
    form.append('ingredient_list_mime', params.ingredientListMime ?? 'image/jpeg');
    return;
  }

  if (params.ingredientListUri) {
    if (Platform.OS === 'web') {
      const image = await fetch(params.ingredientListUri);
      if (!image.ok) throw new Error('Could not read the ingredient list image');
      form.append('ingredient_list_file', await image.blob(), params.ingredientListName ?? `ingredient_list_${Date.now()}.jpg`);
    } else {
      form.append('ingredient_list_file', new File(params.ingredientListUri));
    }
  }
}

function appendNutritionOptions(form: FormData, params: AnalyseParams, locale: 'sv' | 'en'): NutritionAnalysisTier {
  const nonPremiumTier = params.analysisTier === 'trial' ? 'trial' : 'free';
  const analysisTier: NutritionAnalysisTier = PREMIUM ? (params.analysisTier ?? 'premium') : nonPremiumTier;
  const languageInstruction = locale === 'sv' ? 'Write all free-text outputs in Swedish.' : 'Write all free-text outputs in English.';

  form.append(
    'prompt',
    `${params.prompt ?? ''}\n${languageInstruction}\nReturn nutrition.glycemicIndex as a dimensionless glycemic index (glucose = 100), never scaled by portion size. Preserve barcodeProduct.knownNutritionPer100.glycemicIndex when provided; otherwise estimate only when supported by the identified food and preparation, and omit when unknown or not applicable. Include glycemicIndex in aiEstimatedNutrients when estimated.`.trim()
  );
  if (params.stage) form.append('stage', params.stage);
  if (params.stage === 'identify') {
    const labels: Partial<Record<FoodKey, { name: string }>> = (locale === 'sv' ? swedishFood : englishFood).foods;
    const catalog = (Object.keys(FOOD_NUTRIENT_PROFILES) as FoodKey[]).flatMap(key => {
      const { preparation } = FOOD_NUTRIENT_PROFILES[key];
      return preparation ? [{ key, name: labels[key]?.name ?? key, preparation }] : [];
    });
    form.append('foodCatalog', JSON.stringify(catalog));
  }
  if (params.barcodeProduct) form.append('barcodeProduct', JSON.stringify(params.barcodeProduct));
  if (params.mealName) form.append('mealName', params.mealName);
  if (params.confirmedFoods) form.append('confirmedFoods', JSON.stringify(params.confirmedFoods));
  form.append('mealDescription', params.mealDescription ?? '');
  form.append('supplement', params.supplement ?? '');
  form.append('locale', locale);
  form.append('analysisTier', analysisTier);

  if (params.analysisFeatures && Object.keys(params.analysisFeatures).length > 0) {
    form.append('analysisFeatures', JSON.stringify(params.analysisFeatures));
  }
  const trackingTargets = params.trackingTargets?.filter(target => analysisTier !== 'free' || !target.aiInstruction?.trim());
  if (trackingTargets?.length) {
    form.append('trackingTargets', JSON.stringify(trackingTargets));
  }

  return analysisTier;
}

async function parseNutritionResponse(response: Response): Promise<NutritionAnalysisResponse> {
  const text = await response.text();
  let json: NutritionAnalysisResponse | null = null;

  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    throw new Error(`Invalid JSON from server: ${text}`);
  }

  if (!response.ok) {
    const message = (json && (json.message || json.content)) ?? `HTTP ${response.status}`;
    throw new Error(message);
  }

  return json!;
}

export const buildSystemPrompt = (plans: PlansByCategory, shareHealthPlan: boolean): string => {
  const supplementPlans = plans?.supplements ?? [];

  if (shareHealthPlan && supplementPlans.length > 0) {
    const planSummary = supplementPlans
      .map(plan => {
        if (!plan.supplements?.length) return null;
        const supplements = plan.supplements
          .map(({ supplement }) => `${supplement.name} (${supplement.quantity}${supplement.unit})`)
          .join(', ');
        return `🕒 ${plan.prefferedTime}: ${supplements}`;
      })
      .filter(Boolean)
      .join('\n');

    const prompt = t('prompts:system.withPlanTemplate', { plan: planSummary });

    log('[buildSystemPrompt] withPlanTemplate:', prompt);

    return prompt;
  }

  return t('prompts:system.noPlan');
};

export const askGPT = async (messagesToSend: Message[]): Promise<GPTResponse> => {
  const res = await fetch(ENDPOINTS.askAIv2, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ messages: messagesToSend.map(({ role, content }) => ({ role, content })) }),
  });

  const text = await res.text();
  return JSON.parse(text) as GPTResponse;
};

export async function askPlanQuestion(history: Message[]) {
  const language = i18n.resolvedLanguage ?? i18n.language;
  const reply = await askGPT([{ role: 'system', content: i18n.t('prompts:system.planQuestions', { language }) }, ...history]);
  if (reply.type !== 'text' || !reply.content?.trim()) throw new Error('Empty plan guidance response');
  return parseAnswerWithFollowUps(reply.content);
}

export async function askTipQuestion(tipTitle: string, tipDescription: string, history: Message[], questionType?: InsightQuestionType) {
  const language = i18n.resolvedLanguage ?? i18n.language;
  const tipInfo = JSON.stringify({ title: tipTitle, description: tipDescription });
  const messages = questionType
    ? [...history.slice(0, -1), { role: 'user' as const, content: AIPrompts.insights[questionType](tipInfo, key => i18n.t(key)) }]
    : [{ role: 'user' as const, content: tipInfo }, ...history];
  const reply = await askGPT([{ role: 'system', content: i18n.t('prompts:system.tipQuestions', { language }) }, ...messages]);
  if (reply.type !== 'text' || !reply.content?.trim()) throw new Error('Empty tip guidance response');
  return parseAnswerWithFollowUps(reply.content);
}

function getNutritionLocale(params: AnalyseParams): 'sv' | 'en' {
  const activeLanguage = (i18n.resolvedLanguage ?? i18n.language ?? 'en').toLowerCase();
  const fallbackLocale: 'sv' | 'en' = activeLanguage.startsWith('sv') ? 'sv' : 'en';
  return params.locale ?? fallbackLocale;
}

function logNutritionRequest(params: AnalyseParams, analysisTier: NutritionAnalysisTier, locale: 'sv' | 'en'): void {
  log('[NutritionAnalyze] request', {
    endpoint: ENDPOINTS.handleNutritionCheck,
    analysisTier,
    analysisFeatures: params.analysisFeatures,
    hasIngredientList: Boolean(params.ingredientListBase64 || params.ingredientListUri),
    trackingTargetCount: params.trackingTargets?.length ?? 0,
    locale,
  });
}

async function runNutritionAnalysis(params: AnalyseParams): Promise<NutritionAnalysisResponse> {
  const form = new FormData();
  const locale = getNutritionLocale(params);

  if (params.stage !== 'analyze' || !params.confirmedFoods?.length) {
    await appendNutritionFile(form, params);
    await appendIngredientFile(form, params);
  }
  const analysisTier = appendNutritionOptions(form, params, locale);
  logNutritionRequest(params, analysisTier, locale);

  const response = await fetch(ENDPOINTS.handleNutritionCheck, {
    method: 'POST',
    body: form,
  });

  return parseNutritionResponse(response);
}

function isRetryableNutritionError(message: string): boolean {
  const normalized = message.toLowerCase();
  return normalized.includes('socket hang up') || normalized.includes('econnreset') || normalized.includes('timeout');
}

export async function NutritionAnalyze(params: AnalyseParams): Promise<NutritionAnalysisResponse> {
  try {
    return await runNutritionAnalysis(params);
  } catch (error) {
    const firstMessage = error instanceof Error ? error.message : String(error);
    if (!isRetryableNutritionError(firstMessage)) {
      throw error;
    }

    await new Promise(resolve => setTimeout(resolve, 700));
    return await runNutritionAnalysis(params);
  }
}

type PlanTipPayload = {
  id: string;
  title: string;
  areas: string[];
  minAge?: number;
};

export interface CreatePlanResponse {
  plans: PlanDraft;
}

function extractPlansFromResponse(raw: any): PlanDraft | null {
  // Om server redan returnerar { plans }
  if (raw?.plans) return raw.plans;

  // Om server returnerar hela OpenAI-svaret
  const args = raw?.choices?.[0]?.message?.function_call?.arguments;
  if (!args) return null;

  const parsed = JSON.parse(args);
  return parsed?.plans ?? null;
}

function normalizePlanTips(
  items:
    | Array<{
        id?: string;
        tipId?: string;
        createdBy?: string;
        editedAt?: string;
        editedBy?: string;
        startedAt?: string;
      }>
    | undefined,
  category: 'training' | 'nutrition' | 'other',
  locale: 'sv' | 'en',
  age: number
) {
  const now = new Date().toISOString();
  return (items ?? []).map((item: any) => {
    const tip = resolvePlanTip(item, tips, candidate => i18n.t(`tips:${candidate.title}`, { lng: locale }));
    if (!tip || !isTipAgeEligible(tip, age)) throw new Error('createPlan: unknown or age-ineligible tip reference');
    return {
      tipId: tip.id,
      startedAt: item.startedAt ?? now,
      createdBy: item.createdBy ?? 'AI',
      editedAt: item.editedAt ?? now,
      editedBy: item.editedBy ?? item.createdBy ?? 'AI',
      planCategory: category,
    };
  });
}

function normalizeReasonSummary(value: any): ReasonSummary {
  if (!value) return { text: '', createdAt: '' };
  if (typeof value === 'string') {
    return { text: value, createdAt: new Date().toISOString() };
  }
  const text = typeof value.text === 'string' ? value.text : '';
  const createdAt = typeof value.createdAt === 'string' ? value.createdAt : '';
  return { text, createdAt };
}

type CreatePlanOptions = {
  userProfile: UserProfile;
  profileSharing: ProfileSharing;
  archivedPlans?: ArchivedPlansByCategory;
};

export async function createPlan(
  plans: PlansByCategory,
  goals: string[],
  myLevel: number,
  locale: 'sv' | 'en',
  userAreas: string[],
  { userProfile, profileSharing, archivedPlans }: CreatePlanOptions
): Promise<CreatePlanResponse> {
  const profile = getSharedPlanProfile(userProfile, profileSharing);
  if (profile.age === undefined) throw new Error('createPlan: age is required');
  const filteredTips = tips.filter(tip => (tip.level ?? 1) <= myLevel && isTipAgeEligible(tip, profile.age));

  const translatedTips: PlanTipPayload[] = filteredTips.map(tip => ({
    id: tip.id,
    title: i18n.t(`tips:${tip.title}`, { lng: locale }),
    minAge: tip.minAge,
    areas: tip.areas.map(a => a.id),
    planCategory: tip.planCategory,
    supplements: tip.supplements,
  }));

  log('[createPlan] tips (first 3):', translatedTips.slice(0, 3));
  console.log('[createPlan] goals:', goals);
  log('[createPlan] userAreas:', userAreas);
  log('[createPlan] myLevel:', myLevel);

  const response = await fetch(ENDPOINTS.createPlan, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ tips: translatedTips, plans, goals, userAreas, locale, userProfile: profile, ...(archivedPlans ? { archivedPlans: getArchivedPlanContext(archivedPlans) } : {}) }),
  });

  const text = await response.text();
  if (!response.ok) throw new Error(`createPlan failed: ${response.status} ${text}`);

  const raw = JSON.parse(text);
  const newPlans = extractPlansFromResponse(raw);

  if (!newPlans) throw new Error('createPlan: invalid response format');

  return {
    plans: {
      ...newPlans,
      reasonSummary: normalizeReasonSummary((newPlans as any).reasonSummary),
      training: normalizePlanTips(newPlans.training as any, 'training', locale, profile.age),
      nutrition: normalizePlanTips(newPlans.nutrition as any, 'nutrition', locale, profile.age),
      other: normalizePlanTips(newPlans.other as any, 'other', locale, profile.age),
    },
  };
}
