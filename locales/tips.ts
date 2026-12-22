import type { Href } from 'expo-router';

import { type IconSymbolName } from '@/components/ui/icon-symbol-map';
import { AminoAcidType } from '@/constants/aminoAcids';
import { FiberSubtype, FiberType } from '@/constants/fiber';
import type { LifeStyleId } from '@/constants/lifeStyle';
import { MineralType } from '@/constants/minerals';
import { NutrientType } from '@/constants/nutrients';
import { PolyphenolType } from '@/constants/polyphenols';
import { WHO_ADULT_AMINO_ACID_TARGETS } from '@/constants/proteinRotation';
import { VitaminType } from '@/constants/vitamins';
import type { DrinkType } from '@/services/gptServices';
import { type NutritionTargetPeriod } from '@/types/nutrition/nutritionTargets';
import { PlanCategory } from '@/types/planCategory';
import type { ReferenceText } from '@/types/reference';
import { TrainingActivityType } from '@/types/training';

import type { BodyPart } from './bodyParts';
import { supplementIds } from './supplementIds';
import type { TipGroupId } from './tipGroups';

type SupplementReference = {
  id: string;
};

export type TipArea = {
  id: string;
  descriptionKey: string;
};

export type TrainingRelation = 'anytime' | 'preWorkout' | 'postWorkout' | 'avoidPreWorkout' | 'avoidPostWorkout' | 'avoidNearWorkout'; // generellt “inte nära pass” (t.ex. ±3–6h)

export type DayPart = 'morning' | 'midday' | 'afternoon' | 'evening' | 'night';

export type TimeOfDayRule =
  | 'anytime'
  | 'avoidLateEvening' // koffein
  | 'avoidNight'; // ännu striktare om du vill

export type EvidenceConfidence = 'high' | 'medium' | 'low';
export type TipTargetIconName = Extract<
  IconSymbolName,
  'fiber' | 'polyphenol' | 'mineral' | 'vitamin' | 'protein' | 'carbs' | 'fat' | 'microbiome' | 'target' | 'chart'
>;

export type TargetPeriod = NutritionTargetPeriod;

export const FIBER_SUBTYPE_LABELS: Record<FiberSubtype, string> = {
  beta_glucans: 'Beta-glukaner',
  mushroom_beta_glucans: 'Betaglukaner från svamp',
  pectin: 'Pektin',
  psyllium: 'Psyllium',
  mucilage: 'Slemfibrer (mucilage)',
  cellulose: 'Cellulosa',
  hemicellulose: 'Hemicellulosa',
  lignin: 'Lignin',
  arabinoxylan: 'Arabinoxylan',
  resistant_starch: 'Resistent stärkelse',
  inulin: 'Inulin',
  inulin_type_fructans: 'Fruktaner (inulin och FOS)',
  fructooligosaccharides: 'Fruktooligosackarider (FOS)',
  galactooligosaccharides: 'Galaktooligosackarider (GOS)',
  pectic_oligosaccharides: 'Pektiska oligosackarider',
};

export type NutrientTag = FiberType | PolyphenolType | MineralType | VitaminType | AminoAcidType;

type BaseTarget<TUnit extends string> = {
  amount: number;
  unit: TUnit;
  supplementIds?: (keyof typeof supplementIds)[]; // Optional explicit mapping when a target should only be fulfilled by specific supplements
};

type WeightedTarget = {
  sourceBackedWeight?: number; // Default 1.0 when omitted
  inferredWeight?: number; // Default 0.7 when omitted
};

export type FiberTarget = {
  tag: FiberType | FiberSubtype;
} & BaseTarget<'g'> &
  WeightedTarget;

export type PolyphenolTarget = {
  tag: PolyphenolType;
} & BaseTarget<'mg'> &
  WeightedTarget;

export type MineralTarget = {
  tag: MineralType;
} & BaseTarget<'mg'> &
  WeightedTarget;

export type VitaminTarget = {
  tag: VitaminType;
} & BaseTarget<'mg' | 'μg'> &
  WeightedTarget;

export type AminoAcidTarget = {
  tag: AminoAcidType;
  amountPerKg?: number;
  trackingKeys?: readonly AminoAcidType[];
  labelKey?: string;
} & BaseTarget<'mg'> &
  WeightedTarget;

export type MacroTarget = BaseTarget<'g'> & { tag: 'protein' | 'carbohydrates' | 'fat' };

export type ProteinTarget = BaseTarget<'g'> & {
  tag: 'protein';
  fromUserProteinGoal?: boolean;
};

export type NutrientTarget = {
  tag: NutrientType;
} & BaseTarget<'mg'> &
  WeightedTarget;

export type TrackingTarget = {
  missedDayInfoKey?: string;
  trackingKey: string; // Dynamic counts or lists.
  // Optional dynamic guidance sent to AI for this key
  aiInstruction?: string; // Optional dynamic guidance sent to AI for this key
} & BaseTarget<'items' | 'count' | 'g'>;

export type HydrationTarget = {
  trackingKey: 'water_intake';
} & BaseTarget<'ml'>;

export type ActivityTarget = {
  activityTypes: readonly TrainingActivityType[];
  trackingKey:
    | 'zone2_minutes'
    | 'zone2_sessions'
    | 'running_minutes'
    | 'running_distance'
    | 'hiit_sessions'
    | 'interval_sessions'
    | 'hill_interval_sessions'
    | 'running_drill_sessions'
    | 'neuromuscular_sessions'
    | 'strength_mobility_sessions'
    | 'vigorous_activity_minutes';
} & BaseTarget<'minutes' | 'km' | 'sessions'>;

export type HabitInputMode = 'number' | 'daily-check' | 'slots' | 'automatic' | 'questionnaire';

export type HabitTarget = {
  trackingKey:
    | 'sleep_duration'
    | 'morning_light'
    | 'meditation'
    | 'tooth_brushing'
    | 'nature_time'
    | 'social_connection'
    | 'sleep_schedule_consistency'
    | 'box_breathing'
    | 'breathing_4_7_8'
    | 'alternate_nostril_breathing'
    | 'diaphragmatic_breathing'
    | 'sleep_environment'
    | 'sleep_hygiene'
    | 'pre_sleep_wind_down'
    | 'balance_training'
    | 'nasal_breathing'
    | 'calming_music'
    | 'hrv_recorded'
    | 'hrv_recovery_review'
    | 'glycemic_index_review';
  buttonLabels?: string[];
  missedDayInfoKey?: string;
  lifeStyleKeys?: LifeStyleId[];
  inputMode?: HabitInputMode;
} & BaseTarget<'minutes' | 'hours' | 'count'>;

export type TipNutritionFood = {
  key: string;
  drinkType?: DrinkType;
  detailsKey?: string; // Optional override when detail uses a separate translation key
  nutrientTags?: NutrientTag[];
  fiberSubtypes?: FiberSubtype[];
  sourceRefs?: string[];
  defaultConfidence?: EvidenceConfidence;
};

type TipTargets = Partial<ReferenceText> & Readonly<{ summaryKey?: string }>;

type TipBase = {
  id: string;
  minAge?: number; // Ålder i hela år för åldersanpassade tips.
  level?: number;
  xp?: number;
  areas: TipArea[];
  title: string;
  description: ReferenceText;
  supplements?: SupplementReference[];
  startPrompt?: string;
  groupIds?: TipGroupId[];

  trainingRelation?: TrainingRelation; // (kopplat till workout)
  preferredDayParts?: DayPart[]; // (när på dagen det passar)
  timeRule?: TimeOfDayRule; // (tidsrestriktioner)
  planCategory?: PlanCategory[]; // Markerar övergripande plan-kategori
  goalLinks?: ReadonlyArray<{
    id: string;
    titleKey: string;
    icon: IconSymbolName;
    href: Href;
  }>;
  goalConfirmation?: {
    trackingKey: HabitTarget['trackingKey'];
    seconds: number;
    pendingTitleKey: string;
    pendingDescriptionKey: string;
    completedTitleKey: string;
    completedDescriptionKey: string;
  };
  targets?: TipTargets;
  targetIconName?: TipTargetIconName; // Valfri ikon för target-rader i UI
  noNutritionTarget?: boolean;
  requiresMacroSetup?: boolean;
  requiresCalculatedMacros?: boolean;
  veganInfo?: string;
  nutritionFoods?: TipNutritionFood[]; // Rekommenderade livsmedel för nutritionstips
  bodyParts?: BodyPart['id'][]; // Rekommenderade delar av kroppen för detta tip
  microbiomeIds?: string[]; // Koppling till microbiome-bakterier
};

type TipWithoutTargets = {
  targetPeriod?: never;
  fiberTargets?: never;
  polyphenolTargets?: never;
  mineralTargets?: never;
  vitaminTargets?: never;
  aminoAcidTargets?: never;
  proteinTargets?: never;
  macroTargets?: never;
  trackingTargets?: never;
  hydrationTargets?: never;
  activityTargets?: never;
  habitTargets?: never;
  nutrientTargets?: never;
};

type TipWithTargets = {
  targetPeriod: TargetPeriod;
  fiberTargets?: FiberTarget[]; // Fibermål som används för plan-uppföljning
  polyphenolTargets?: PolyphenolTarget[]; // Polyfenolmål som används för plan-uppföljning
  mineralTargets?: MineralTarget[]; // Mineralmål som används för plan-uppföljning
  vitaminTargets?: VitaminTarget[]; // Vitaminmål som används för plan-uppföljning
  aminoAcidTargets?: AminoAcidTarget[]; // Aminosyramål som används för plan-uppföljning
  proteinTargets?: ProteinTarget[];
  macroTargets?: MacroTarget[];
  trackingTargets?: TrackingTarget[]; // Flexibla tracking-mål (växter, färger, fisk, etc.)
  hydrationTargets?: HydrationTarget[]; // Vätskemål
  activityTargets?: ActivityTarget[]; // Träningsmål som kan verifieras från aktivitetsdata
  habitTargets?: HabitTarget[]; // Beteendemål som användaren kan logga eller som kan hämtas från hälsodata
  nutrientTargets?: NutrientTarget[]; // Näringsämnesmål som används för plan-uppföljning
};

export type Tip = TipBase & (TipWithoutTargets | TipWithTargets);

const bilberryPortionReference = {
  authors: 'Habanova et al.',
  year: 2016,
  label: 'Intake of bilberries (Vaccinium myrtillus L.) reduced risk factors for cardiovascular disease by inducing favorable changes in lipoprotein profiles',
  url: 'https://pubmed.ncbi.nlm.nih.gov/27993193/',
};

const blueberryDigestiveReference = {
  authors: 'Wilder-Smith et al.',
  year: 2023,
  label: 'Blueberries Improve Abdominal Symptoms, Well-Being and Functioning in Patients with Functional Gastrointestinal Disorders',
  url: 'https://pubmed.ncbi.nlm.nih.gov/37242279/',
};

const blueberryVascularReferences = [
  {
    authors: 'Curtis et al.',
    year: 2019,
    label: 'Blueberries improve biomarkers of cardiometabolic function in participants with metabolic syndrome—results from a 6-month, double-blind, randomized controlled trial',
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6537945/',
  },
  {
    authors: 'He et al.',
    year: 2026,
    label: 'Blueberry consumption enhances vascular function but not cognitive abilities in healthy individuals: a systematic review and meta-analysis',
    url: 'https://pubmed.ncbi.nlm.nih.gov/41974068/',
  },
];

const rawTips: Tip[] = [
  {
    id: 'glycemic_index',
    level: 1,
    xp: 300,
    title: 'glycemic_index.title',
    description: {
      descriptionKey: 'glycemic_index.description',
      references: [
        {
          authors: 'Atkinson et al.',
          year: 2021,
          label: 'International tables of glycemic index and glycemic load values 2021: a systematic review',
          url: 'https://pubmed.ncbi.nlm.nih.gov/34258626/',
        },
        {
          authors: 'Chiavaroli et al.',
          year: 2021,
          label: 'Effect of low glycaemic index or load dietary patterns on glycaemic control and cardiometabolic risk factors in diabetes: systematic review and meta-analysis of randomised controlled trials',
          url: 'https://www.bmj.com/content/374/bmj.n1651',
        },
        {
          authors: 'Sacks et al.',
          year: 2014,
          label: 'Effects of high vs low glycemic index of dietary carbohydrate on cardiovascular disease risk factors and insulin sensitivity: the OmniCarb randomized clinical trial',
          url: 'https://pubmed.ncbi.nlm.nih.gov/25514303/',
        },
      ],
    },
    areas: [
      { id: 'energy', descriptionKey: 'glycemic_index.areas.energy' },
      { id: 'longevity', descriptionKey: 'glycemic_index.areas.longevity' },
    ],
    planCategory: ['nutrition'],
    timeRule: 'anytime',
    targetPeriod: 'daily',
    targetIconName: 'target',
    trackingTargets: [
      { trackingKey: 'glycemic_index_meals', amount: 1, unit: 'count' },
      { trackingKey: 'glycemic_index_review', amount: 1, unit: 'count', missedDayInfoKey: 'tips:missedDayGoal' },
    ],
    goalLinks: [
      {
        id: 'glycemic-index',
        titleKey: 'glycemic_index.goalReview.link',
        icon: 'chart',
        href: { pathname: '/(stack)/plan/[tipId]/metric/[metricId]', params: { tipId: 'glycemic_index', metricId: 'glycemic_index' } },
      },
    ],
    goalConfirmation: {
      trackingKey: 'glycemic_index_review',
      seconds: 5,
      pendingTitleKey: 'glycemic_index.goalReview.pendingTitle',
      pendingDescriptionKey: 'glycemic_index.goalReview.pendingDescription',
      completedTitleKey: 'glycemic_index.goalReview.completedTitle',
      completedDescriptionKey: 'glycemic_index.goalReview.completedDescription',
    },
  },
  {
    id: 'berberine',
    level: 7,
    xp: 500,
    areas: [
      { id: 'digestiveHealth', descriptionKey: 'berberine.areas.digestiveHealth' },
      { id: 'cardioFitness', descriptionKey: 'berberine.areas.cardioFitness' },
      { id: 'energy', descriptionKey: 'berberine.areas.energy' },
    ],
    title: 'berberine.title',
    description: { descriptionKey: 'berberine.description' },
    noNutritionTarget: true,
    supplements: [{ id: 'berberine' }],
    trainingRelation: 'anytime',
    preferredDayParts: ['morning', 'midday'],
    timeRule: 'anytime',
    planCategory: ['supplement'],
    nutritionFoods: [{ key: 'barberry' }],
    bodyParts: ['digestiveSystem'],
  },
  {
    id: 'spermidine',
    targets: { descriptionKey: 'spermidine.targets.description' },
    groupIds: ['bioactive_compounds'],
    level: 1,
    xp: 300,
    areas: [
      { id: 'longevity', descriptionKey: 'spermidine.areas.longevity' },
      { id: 'mind', descriptionKey: 'spermidine.areas.mind' },
    ],
    title: 'spermidine.title',
    description: {
      descriptionKey: 'spermidine.description',
      references: [
        {
          authors: 'Eisenberg et al.',
          year: 2016,
          label: 'Cardioprotection and lifespan extension by the natural polyamine spermidine',
          url: 'https://pubmed.ncbi.nlm.nih.gov/27841876/',
        },
        {
          authors: 'Muñoz-Esparza et al.',
          year: 2021,
          label: 'Occurrence of Polyamines in Foods and the Influence of Cooking Processes',
          url: 'https://pubmed.ncbi.nlm.nih.gov/34441529/',
        },
        {
          authors: 'Kiechl et al.',
          year: 2018,
          label: 'Higher spermidine intake is linked to lower mortality: a prospective population-based study',
          url: 'https://pubmed.ncbi.nlm.nih.gov/29955838/',
        },
        {
          authors: 'Schwarz et al.',
          year: 2022,
          label: 'Effects of Spermidine Supplementation on Cognition and Biomarkers in Older Adults With Subjective Cognitive Decline: A Randomized Clinical Trial',
          url: 'https://doi.org/10.1001/jamanetworkopen.2022.13875',
        },
      ],
    },
    supplements: [{ id: supplementIds.spermidine }],
    planCategory: ['nutrition', 'supplement'],
    timeRule: 'anytime',
    targetPeriod: 'daily',
    targetIconName: 'target',
    nutrientTargets: [{ tag: 'spermidine', amount: 5, unit: 'mg' }],
    bodyParts: ['brain'],
    nutritionFoods: [
      { key: 'soybeans' },
      { key: 'shiitakeMushrooms' },
      { key: 'parmesan' },
      { key: 'kingOysterMushrooms' },
      { key: 'oysterMushrooms' },
      { key: 'chanterelles' },
    ],
  },
  {
    id: 'ergothioneine',
    targets: { descriptionKey: 'ergothioneine.targets.description' },
    groupIds: ['bioactive_compounds'],
    level: 2,
    xp: 300,
    areas: [{ id: 'longevity', descriptionKey: 'ergothioneine.areas.longevity' }],
    title: 'ergothioneine.title',
    description: { descriptionKey: 'ergothioneine.description' },
    planCategory: ['nutrition'],
    targetPeriod: 'daily',
    targetIconName: 'target',
    nutrientTargets: [{ tag: 'ergothioneine', amount: 5, unit: 'mg' }],
    bodyParts: ['digestiveSystem', 'skin'],
    nutritionFoods: [{ key: 'shiitakeMushrooms' }, { key: 'kingOysterMushrooms' }, { key: 'oysterMushrooms' }, { key: 'chanterelles' }],
  },
  {
    id: 'urolithin_a',
    level: 9,
    xp: 500,
    areas: [{ id: 'energy', descriptionKey: 'urolithin_a.areas.energy' }],
    title: 'urolithin_a.title',
    description: { descriptionKey: 'urolithin_a.description' },
    supplements: [{ id: 'urolithinA' }, { id: 'pomegranateExtract' }],
    trainingRelation: 'anytime',
    preferredDayParts: ['morning'],
    timeRule: 'anytime',
    planCategory: ['supplement', 'nutrition'],
    targetPeriod: 'daily',
    targetIconName: 'polyphenol',
    polyphenolTargets: [{ tag: 'ellagitannins', amount: 200, unit: 'mg', sourceBackedWeight: 1, inferredWeight: 0.7 }],
    bodyParts: ['muscles'],
    nutritionFoods: [
      {
        key: 'pomegranate',
        nutrientTags: ['ellagitannins', 'polyphenols_total'],
        sourceRefs: ['Phenol-Explorer', 'USDA FoodData Central'],
        defaultConfidence: 'high',
      },
      {
        key: 'walnuts',
        nutrientTags: ['ellagitannins', 'polyphenols_total'],
        sourceRefs: ['Phenol-Explorer'],
        defaultConfidence: 'medium',
      },
      {
        key: 'strawberries',
        nutrientTags: ['ellagitannins', 'polyphenols_total'],
        sourceRefs: ['Phenol-Explorer'],
        defaultConfidence: 'medium',
      },
      {
        key: 'raspberries',
        nutrientTags: ['ellagitannins', 'polyphenols_total'],
        sourceRefs: ['Phenol-Explorer'],
        defaultConfidence: 'high',
      },
    ],
    microbiomeIds: ['Gordonibacter'],
  },
  {
    id: 'intermittent_fasting_12h',
    level: 2,
    xp: 300,
    areas: [
      { id: 'energy', descriptionKey: 'intermittent_fasting_12h.areas.energy' },
      { id: 'digestiveHealth', descriptionKey: 'intermittent_fasting_12h.areas.digestiveHealth' },
    ],
    title: 'intermittent_fasting_12h.title',
    description: { descriptionKey: 'intermittent_fasting_12h.description' },
    trainingRelation: 'anytime',
    preferredDayParts: ['evening', 'night'],
    timeRule: 'anytime',
    planCategory: ['nutrition'],
    bodyParts: ['digestiveSystem'],
  },
  {
    id: 'intermittent_fasting_16_8',
    level: 4,
    xp: 500,
    areas: [
      { id: 'energy', descriptionKey: 'intermittent_fasting_16_8.areas.energy' },
      { id: 'digestiveHealth', descriptionKey: 'intermittent_fasting_16_8.areas.digestiveHealth' },
    ],
    title: 'intermittent_fasting_16_8.title',
    description: { descriptionKey: 'intermittent_fasting_16_8.description' },
    trainingRelation: 'anytime',
    preferredDayParts: ['evening', 'night'],
    timeRule: 'anytime',
    planCategory: ['nutrition'],
    bodyParts: ['digestiveSystem'],
    microbiomeIds: ['Akkermansia'],
  },
  {
    id: 'vitamin_d',
    level: 4,
    xp: 700,
    areas: [
      { id: 'energy', descriptionKey: 'vitamin_d.areas.energy' },
      { id: 'immuneSupport', descriptionKey: 'vitamin_d.areas.immuneSupport' },
      { id: 'strength', descriptionKey: 'vitamin_d.areas.strength' },
      { id: 'nervousSystem', descriptionKey: 'vitamin_d.areas.nervousSystem' },
    ],
    title: 'vitamin_d.title',
    description: { descriptionKey: 'vitamin_d.description' },
    supplements: [{ id: 'vitaminD' }, { id: 'codLiverOil' }, { id: 'vitaminK2' }, { id: 'magnesiumGlycinate' }],
    startPrompt: 'vitamin_d.startPrompt',
    trainingRelation: 'anytime',
    preferredDayParts: ['morning'],
    timeRule: 'anytime',
    targetPeriod: 'daily',
    targetIconName: 'vitamin',
    vitaminTargets: [
      { tag: 'vitamin_d', amount: 10, unit: 'μg', supplementIds: ['vitaminD'] },
      { tag: 'vitamin_k', amount: 0.1, unit: 'mg', supplementIds: ['vitaminK2'] },
    ],
    planCategory: ['nutrition'],
    nutritionFoods: [{ key: 'sardines' }, { key: 'eggs' }, { key: 'milk', drinkType: 'milk' }, { key: 'chanterelles' }],
    bodyParts: ['immuneSystem', 'muscles', 'nervousSystem', 'bones'],
  },
  {
    id: 'vitamin_e_antioxidant_support',
    level: 9,
    xp: 500,
    areas: [
      { id: 'immuneSupport', descriptionKey: 'vitamin_e_antioxidant_support.areas.immuneSupport' },
      { id: 'cardioFitness', descriptionKey: 'vitamin_e_antioxidant_support.areas.cardioFitness' },
      { id: 'energy', descriptionKey: 'vitamin_e_antioxidant_support.areas.energy' },
    ],
    title: 'vitamin_e_antioxidant_support.title',
    description: { descriptionKey: 'vitamin_e_antioxidant_support.description' },
    supplements: [{ id: 'vitaminE' }, { id: 'vitaminEMixedTocopherols' }, { id: 'vitaminETocotrienols' }, { id: 'codLiverOil' }, { id: 'astaxanthin' }],
    trainingRelation: 'anytime',
    preferredDayParts: ['morning', 'evening'],
    timeRule: 'anytime',
    planCategory: ['supplement'],
    bodyParts: ['immuneSystem', 'skin'],
  },
  {
    id: 'coq10',
    targets: {
      descriptionKey: 'coq10.targets.description',
      summaryKey: 'coq10.targets.summary',
      references: [
        {
          authors: 'Zhao et al.',
          year: 2022,
          label: "Dose-Response Effect of Coenzyme Q10 Supplementation on Blood Pressure among Patients with Cardiometabolic Disorders: A Grading of Recommendations Assessment, Development, and Evaluation (GRADE)-Assessed Systematic Review and Meta-Analysis of Randomized Controlled Trials",
          url: 'https://pubmed.ncbi.nlm.nih.gov/36130103/',
        },
        {
          authors: 'Sabbatinelli et al.',
          year: 2020,
          label: "Ubiquinol Ameliorates Endothelial Dysfunction in Subjects with Mild-to-Moderate Dyslipidemia: A Randomized Clinical Trial",
          url: 'https://pubmed.ncbi.nlm.nih.gov/32326664/',
        },
        {
          authors: 'Bagheri Nesami et al.',
          year: 2015,
          label: "The Effect of Coenzyme Q10 Supplementation on Pro-Inflammatory Factors and Adiponectin in Mildly Hypertensive Patients: A Randomized, Double-Blind, Placebo-Controlled Trial",
          url: 'https://pubmed.ncbi.nlm.nih.gov/26780394/',
        },
        {
          authors: 'Mizuno et al.',
          year: 2020,
          label: "Ubiquinol-10 Intake Is Effective in Relieving Mild Fatigue in Healthy Individuals",
          url: 'https://pubmed.ncbi.nlm.nih.gov/32498248/',
        },
        {
          authors: 'Karimi et al.',
          year: 2025,
          label: "Effects of coenzyme Q10 administration on blood pressure and heart rate in adults: A systematic review and meta-analysis of randomized controlled trials",
          url: 'https://pubmed.ncbi.nlm.nih.gov/40495903/',
        },
      ],
    },
    level: 7,
    xp: 500,
    areas: [
      { id: 'energy', descriptionKey: 'coq10.areas.energy' },
      { id: 'immuneSupport', descriptionKey: 'coq10.areas.immuneSupport' },
      { id: 'cardioFitness', descriptionKey: 'coq10.areas.cardioFitness' },
    ],
    title: 'coq10.title',
    description: { descriptionKey: 'coq10.description' },
    targetIconName: 'target',
    supplements: [{ id: 'coenzymeQ10' }],
    targetPeriod: 'daily',
    nutrientTargets: [{ tag: 'coq10', amount: 100, unit: 'mg', supplementIds: ['coenzymeQ10'] }],
    trainingRelation: 'anytime',
    preferredDayParts: ['morning', 'midday'],
    timeRule: 'anytime',
    planCategory: ['nutrition', 'supplement'],
    nutritionFoods: [
      { key: 'liver' },
      { key: 'sardines' },
      { key: 'mackerel' },
      { key: 'beef' },
      { key: 'boiledSpinach', detailsKey: 'spinach' },
      { key: 'boiledBroccoli', detailsKey: 'broccoli' },
    ],
    bodyParts: ['heart', 'muscles'],
  },
  {
    id: 'cellular_energy_nad',
    level: 9,
    xp: 500,
    areas: [
      { id: 'energy', descriptionKey: 'cellular_energy_nad.areas.energy' },
      { id: 'immuneSupport', descriptionKey: 'cellular_energy_nad.areas.immuneSupport' },
      { id: 'nervousSystem', descriptionKey: 'cellular_energy_nad.areas.nervousSystem' },
    ],
    title: 'cellular_energy_nad.title',
    description: { descriptionKey: 'cellular_energy_nad.description' },
    supplements: [{ id: 'nad' }, { id: 'nmn' }, { id: 'nr' }, { id: 'niacin' }],
    trainingRelation: 'anytime',
    preferredDayParts: ['morning'],
    timeRule: 'anytime',
    planCategory: ['supplement'],
    bodyParts: ['nervousSystem', 'muscles'],
  },
  {
    id: 'sleep_timing_circadian',
    level: 1,
    xp: 500,
    areas: [
      { id: 'sleepQuality', descriptionKey: 'sleep_timing_circadian.areas.sleepQuality' },
      { id: 'immuneSupport', descriptionKey: 'sleep_timing_circadian.areas.immuneSupport' },
      { id: 'energy', descriptionKey: 'sleep_timing_circadian.areas.energy' },
      { id: 'longevity', descriptionKey: 'sleep_timing_circadian.areas.longevity' },
    ],
    title: 'sleep_timing_circadian.title',
    description: { descriptionKey: 'sleep_timing_circadian.description' },
    trainingRelation: 'anytime',
    preferredDayParts: ['evening'],
    timeRule: 'anytime',
    planCategory: ['other'],
    targetPeriod: 'daily',
    targetIconName: 'target',
    habitTargets: [{ trackingKey: 'sleep_schedule_consistency', amount: 1, unit: 'count', inputMode: 'automatic' }],
    bodyParts: ['nervousSystem'],
  },
  {
    id: 'magnesium',
    level: 4,
    xp: 700,
    areas: [
      { id: 'sleepQuality', descriptionKey: 'magnesium.areas.sleepQuality' },
      { id: 'nervousSystem', descriptionKey: 'magnesium.areas.nervousSystem' },
      { id: 'energy', descriptionKey: 'magnesium.areas.energy' },
    ],
    title: 'magnesium.title',
    description: { descriptionKey: 'magnesium.description' },
    supplements: [{ id: 'magnesium' }, { id: 'magnesiumGlycinate' }, { id: 'magnesiumCitrate' }, { id: 'magnesiumMalate' }, { id: 'magnesiumThreonate' }],
    trainingRelation: 'anytime',
    preferredDayParts: ['evening', 'night'],
    timeRule: 'anytime',
    planCategory: ['nutrition', 'supplement'],
    targetPeriod: 'daily',
    targetIconName: 'mineral',
    mineralTargets: [{ tag: 'magnesium', amount: 320, unit: 'mg', sourceBackedWeight: 1, inferredWeight: 0.7 }],
    nutritionFoods: [{ key: 'spinach' }, { key: 'pumpkinSeeds' }, { key: 'almonds' }, { key: 'darkChocolate' }, { key: 'blackBeans' }, { key: 'avocado' }],
    bodyParts: ['muscles', 'nervousSystem', 'bones'],
  },
  {
    id: 'zinc_comprehensive_support',
    level: 5,
    xp: 700,
    areas: [
      { id: 'immuneSupport', descriptionKey: 'zinc_comprehensive_support.areas.immuneSupport' },
      { id: 'nervousSystem', descriptionKey: 'zinc_comprehensive_support.areas.nervousSystem' },
      { id: 'energy', descriptionKey: 'zinc_comprehensive_support.areas.energy' },
      { id: 'womenHealth', descriptionKey: 'zinc_comprehensive_support.areas.womenHealth' },
      { id: 'menHealth', descriptionKey: 'zinc_comprehensive_support.areas.menHealth' },
    ],
    title: 'zinc_comprehensive_support.title',
    description: { descriptionKey: 'zinc_comprehensive_support.description' },
    supplements: [{ id: 'zinc' }, { id: 'zincPicolinate' }, { id: 'zincBisglycinate' }, { id: 'zincCitrate' }],
    trainingRelation: 'anytime',
    preferredDayParts: ['evening'],
    timeRule: 'anytime',
    planCategory: ['nutrition', 'supplement'],
    targetPeriod: 'daily',
    targetIconName: 'mineral',
    mineralTargets: [{ tag: 'zinc', amount: 10, unit: 'mg', sourceBackedWeight: 1, inferredWeight: 0.7 }],
    nutritionFoods: [{ key: 'oysters' }, { key: 'beef' }, { key: 'pumpkinSeeds' }, { key: 'chickpeas' }, { key: 'cashews' }],
    bodyParts: ['immuneSystem', 'skin'],
  },
  {
    id: 'selenium_thyroid_antioxidant',
    level: 5,
    xp: 500,
    areas: [
      { id: 'immuneSupport', descriptionKey: 'selenium_thyroid_antioxidant.areas.immuneSupport' },
      { id: 'energy', descriptionKey: 'selenium_thyroid_antioxidant.areas.energy' },
      { id: 'nervousSystem', descriptionKey: 'selenium_thyroid_antioxidant.areas.nervousSystem' },
    ],
    title: 'selenium_thyroid_antioxidant.title',
    description: { descriptionKey: 'selenium_thyroid_antioxidant.description' },
    supplements: [{ id: 'selenium' }],
    trainingRelation: 'anytime',
    preferredDayParts: ['morning'],
    timeRule: 'anytime',
    planCategory: ['nutrition', 'supplement'],
    targetPeriod: 'daily',
    targetIconName: 'mineral',
    mineralTargets: [{ tag: 'selenium', amount: 0.055, unit: 'mg', sourceBackedWeight: 1, inferredWeight: 0.7 }],
    nutritionFoods: [{ key: 'brazilNuts' }, { key: 'sardines' }, { key: 'eggs' }, { key: 'shiitakeMushrooms' }, { key: 'cod' }, { key: 'sunflowerSeeds' }],
    bodyParts: ['endocrineSystem', 'immuneSystem', 'hair'],
  },
  {
    id: 'iodine_thyroid_balance',
    level: 5,
    xp: 500,
    areas: [
      { id: 'energy', descriptionKey: 'iodine_thyroid_balance.areas.energy' },
      { id: 'immuneSupport', descriptionKey: 'iodine_thyroid_balance.areas.immuneSupport' },
      { id: 'nervousSystem', descriptionKey: 'iodine_thyroid_balance.areas.nervousSystem' },
    ],
    title: 'iodine_thyroid_balance.title',
    description: { descriptionKey: 'iodine_thyroid_balance.description' },
    supplements: [{ id: 'kelp' }],
    trainingRelation: 'anytime',
    preferredDayParts: ['morning'],
    timeRule: 'anytime',
    planCategory: ['nutrition', 'supplement'],
    targetPeriod: 'daily',
    targetIconName: 'mineral',
    mineralTargets: [{ tag: 'iodine', amount: 0.15, unit: 'mg', sourceBackedWeight: 1, inferredWeight: 0.7 }],
    nutritionFoods: [{ key: 'iodizedSeaSalt' }, { key: 'milk', drinkType: 'milk' }, { key: 'eggs' }, { key: 'cod' }],
    bodyParts: ['endocrineSystem', 'hair'],
  },
  {
    id: 'calm_alertness_ltheanine',
    groupIds: ['amino_acids'],
    level: 6,
    xp: 500,
    areas: [{ id: 'mind', descriptionKey: 'calm_alertness_ltheanine.areas.mind' }],
    title: 'calm_alertness_ltheanine.title',
    description: { descriptionKey: 'calm_alertness_ltheanine.description' },
    supplements: [{ id: 'lTheanine' }],
    trainingRelation: 'anytime',
    preferredDayParts: ['morning', 'midday'],
    timeRule: 'anytime',
    planCategory: ['supplement'],
    bodyParts: ['nervousSystem'],
  },
  {
    id: 'neurotransmitter_ltyrosine',
    groupIds: ['amino_acids'],
    level: 7,
    xp: 700,
    areas: [{ id: 'mind', descriptionKey: 'neurotransmitter_ltyrosine.areas.mind' }],
    title: 'neurotransmitter_ltyrosine.title',
    description: { descriptionKey: 'neurotransmitter_ltyrosine.description' },
    supplements: [{ id: 'lTyrosine' }],
    trainingRelation: 'anytime',
    preferredDayParts: ['morning'],
    timeRule: 'anytime',
    planCategory: ['supplement'],
    bodyParts: ['nervousSystem'],
  },
  {
    id: 'maintain_hydration',
    level: 1,
    xp: 300,
    areas: [
      { id: 'immuneSupport', descriptionKey: 'maintain_hydration.areas.immuneSupport' },
      { id: 'energy', descriptionKey: 'maintain_hydration.areas.energy' },
      { id: 'cardioFitness', descriptionKey: 'maintain_hydration.areas.cardioFitness' },
    ],
    title: 'maintain_hydration.title',
    description: {
      descriptionKey: 'maintain_hydration.description',
      references: [
        {
          authors: 'EFSA Panel on Dietetic Products, Nutrition, and Allergies',
          year: 2010,
          label: 'Scientific Opinion on Dietary Reference Values for water',
          url: 'https://doi.org/10.2903/j.efsa.2010.1459',
        },
        {
          authors: 'Armstrong et al.',
          year: 2012,
          label: 'Mild Dehydration Affects Mood in Healthy Young Women',
          url: 'https://doi.org/10.3945/jn.111.142000',
        },
      ],
    },
    trainingRelation: 'anytime',
    preferredDayParts: ['morning', 'midday', 'afternoon', 'evening'],
    timeRule: 'anytime',
    planCategory: ['nutrition'],
    targetPeriod: 'daily',
    targetIconName: 'target',
    hydrationTargets: [{ trackingKey: 'water_intake', amount: 2000, unit: 'ml' }],
    bodyParts: ['kidneys'],
  },
  {
    id: 'electrolytes_balance',
    level: 2,
    xp: 400,
    areas: [
      { id: 'energy', descriptionKey: 'electrolytes_balance.areas.energy' },
      { id: 'cardioFitness', descriptionKey: 'electrolytes_balance.areas.cardioFitness' },
      { id: 'nervousSystem', descriptionKey: 'electrolytes_balance.areas.nervousSystem' },
    ],
    title: 'electrolytes_balance.title',
    description: { descriptionKey: 'electrolytes_balance.description' },
    trainingRelation: 'anytime',
    preferredDayParts: ['morning', 'midday', 'afternoon'],
    timeRule: 'anytime',
    planCategory: ['nutrition'],
    nutritionFoods: [{ key: 'coconutWater' }, { key: 'potatoes' }],
    bodyParts: ['muscles', 'nervousSystem', 'kidneys'],
  },
  {
    id: 'dental_health_basics',
    level: 1,
    xp: 300,
    areas: [
      { id: 'immuneSupport', descriptionKey: 'dental_health_basics.areas.immuneSupport' },
      { id: 'digestiveHealth', descriptionKey: 'dental_health_basics.areas.digestiveHealth' },
    ],
    title: 'dental_health_basics.title',
    description: {
      descriptionKey: 'dental_health_basics.description',
      references: [
        {
          authors: 'Walsh et al.',
          year: 2019,
          label: 'Fluoride toothpastes of different concentrations for preventing dental caries',
          url: 'https://doi.org/10.1002/14651858.CD007868.pub3',
        },
        {
          authors: 'Worthington et al.',
          year: 2019,
          label: 'Home use of interdental cleaning devices, in addition to toothbrushing, for preventing and controlling periodontal diseases and dental caries',
          url: 'https://pubmed.ncbi.nlm.nih.gov/30968949/',
        },
        {
          authors: 'Moynihan and Kelly',
          year: 2014,
          label: 'Effect on caries of restricting sugars intake: systematic review to inform WHO guidelines',
          url: 'https://pubmed.ncbi.nlm.nih.gov/24323509/',
        },
        {
          authors: 'James et al.',
          year: 2017,
          label: 'Chlorhexidine mouthrinse as an adjunctive treatment for gingival health',
          url: 'https://pubmed.ncbi.nlm.nih.gov/28362061/',
        },
        {
          authors: 'Kapil et al.',
          year: 2013,
          label: 'Physiological role for nitrate-reducing oral bacteria in blood pressure control',
          url: 'https://pubmed.ncbi.nlm.nih.gov/23183324/',
        },
        {
          authors: 'Toonen et al.',
          year: 2026,
          label: 'The Effect of Chlorhexidine Mouthwash on Blood Pressure: A Systematic Review and Meta-Analysis',
          url: 'https://pubmed.ncbi.nlm.nih.gov/41820203/',
        },
      ],
    },
    trainingRelation: 'anytime',
    preferredDayParts: ['morning', 'evening'],
    timeRule: 'anytime',
    planCategory: ['other'],
    targetPeriod: 'daily',
    targetIconName: 'target',
    habitTargets: [
      {
        trackingKey: 'tooth_brushing',
        amount: 2,
        unit: 'count',
        buttonLabels: ['morning', 'night'],
        inputMode: 'slots',
      },
    ],
    bodyParts: ['teeth'],
    targets: { summaryKey: 'dental_health_basics.targets.summary' },
  },
  {
    id: 'vitamin_c_immunity',
    level: 2,
    xp: 500,
    areas: [{ id: 'immuneSupport', descriptionKey: 'vitamin_c_immunity.areas.immuneSupport' }],
    title: 'vitamin_c_immunity.title',
    description: { descriptionKey: 'vitamin_c_immunity.description' },
    supplements: [{ id: 'vitaminC' }],
    trainingRelation: 'anytime',
    preferredDayParts: ['midday', 'afternoon'],
    targetPeriod: 'daily',
    targetIconName: 'vitamin',
    vitaminTargets: [{ tag: 'vitamin_c', amount: 110, unit: 'mg', sourceBackedWeight: 1, inferredWeight: 0.7 }],
    timeRule: 'anytime',
    nutritionFoods: [{ key: 'orange' }, { key: 'redBellPepper' }, { key: 'kiwi' }, { key: 'blackCurrants' }],
    planCategory: ['nutrition', 'supplement'],
    bodyParts: ['immuneSystem', 'skin'],
  },
  {
    id: 'echinacea_herbs',
    level: 6,
    xp: 700,
    areas: [{ id: 'immuneSupport', descriptionKey: 'echinacea_herbs.areas.immuneSupport' }],
    title: 'echinacea_herbs.title',
    description: { descriptionKey: 'echinacea_herbs.description' },
    supplements: [{ id: 'echinacea' }],
    trainingRelation: 'anytime',
    preferredDayParts: ['midday', 'afternoon'],
    timeRule: 'anytime',
    planCategory: ['supplement'],
    bodyParts: ['immuneSystem'],
  },
  {
    id: 'glynac',
    level: 6,
    xp: 500,
    groupIds: ['sulfate', 'amino_acids'],
    areas: [
      { id: 'longevity', descriptionKey: 'glynac.areas.longevity' },
      { id: 'mind', descriptionKey: 'glynac.areas.mind' },
      { id: 'energy', descriptionKey: 'glynac.areas.energy' },
      { id: 'immuneSupport', descriptionKey: 'glynac.areas.immuneSupport' },
    ],
    title: 'glynac.title',
    description: { descriptionKey: 'glynac.description' },
    noNutritionTarget: true,
    supplements: [{ id: 'glycine' }, { id: 'nac' }],
    trainingRelation: 'anytime',
    timeRule: 'anytime',
    planCategory: ['supplement'],
    bodyParts: ['liver', 'brain'],
  },
  {
    id: 'muscle_leucine',
    groupIds: ['amino_acids'],
    level: 7,
    xp: 600,
    areas: [{ id: 'strength', descriptionKey: 'muscle_leucine.areas.strength' }],
    title: 'muscle_leucine.title',
    description: { descriptionKey: 'muscle_leucine.description' },
    supplements: [{ id: 'leucine' }],
    trainingRelation: 'postWorkout',
    preferredDayParts: ['midday', 'afternoon'],
    timeRule: 'anytime',
    planCategory: ['nutrition', 'supplement'],
    targetPeriod: 'daily',
    targetIconName: 'protein',
    aminoAcidTargets: [{ tag: 'leucine', amount: 7000, unit: 'mg', sourceBackedWeight: 1, inferredWeight: 0.5 }],
    nutritionFoods: [
      { key: 'beef', nutrientTags: ['leucine'] },
      { key: 'chickenBreast', nutrientTags: ['leucine'] },
      { key: 'canTuna', nutrientTags: ['leucine'] },
      { key: 'eggs', nutrientTags: ['leucine'] },
      { key: 'greekYogurt', nutrientTags: ['leucine'] },
      { key: 'wheyProtein', nutrientTags: ['leucine'] },
    ],
    bodyParts: ['muscles', 'bones'],
  },
  {
    id: 'bcaa_complex',
    groupIds: ['amino_acids'],
    level: 8,
    xp: 700,
    areas: [
      { id: 'strength', descriptionKey: 'bcaa_complex.areas.strength' },
      { id: 'cardioFitness', descriptionKey: 'bcaa_complex.areas.cardioFitness' },
    ],
    title: 'bcaa_complex.title',
    description: { descriptionKey: 'bcaa_complex.description' },
    supplements: [{ id: 'bcaa' }],
    trainingRelation: 'preWorkout',
    preferredDayParts: ['morning', 'midday'],
    timeRule: 'anytime',
    planCategory: ['nutrition', 'supplement'],
    targetPeriod: 'weekly',
    targetIconName: 'protein',
    aminoAcidTargets: [
      { tag: 'leucine', amount: 35000, unit: 'mg', sourceBackedWeight: 1, inferredWeight: 0.7 },
      { tag: 'isoleucine', amount: 17500, unit: 'mg', sourceBackedWeight: 1, inferredWeight: 0.6 },
      { tag: 'valine', amount: 17500, unit: 'mg', sourceBackedWeight: 1, inferredWeight: 0.6 },
    ],
    bodyParts: ['muscles'],
  },
  {
    id: 'arginine_pump',
    groupIds: ['amino_acids', 'nitric_oxide'],
    level: 6,
    xp: 500,
    areas: [
      { id: 'cardioFitness', descriptionKey: 'arginine_pump.areas.cardioFitness' },
      { id: 'strength', descriptionKey: 'arginine_pump.areas.strength' },
    ],
    title: 'arginine_pump.title',
    description: { descriptionKey: 'arginine_pump.description' },
    supplements: [{ id: 'arginine' }],
    trainingRelation: 'preWorkout',
    preferredDayParts: ['midday', 'afternoon'],
    timeRule: 'anytime',
    planCategory: ['nutrition', 'supplement'],
    targetPeriod: 'daily',
    targetIconName: 'protein',
    aminoAcidTargets: [{ tag: 'arginine', amount: 5000, unit: 'mg', sourceBackedWeight: 1, inferredWeight: 0.5 }],
    nutritionFoods: [
      { key: 'pumpkinSeeds', nutrientTags: ['arginine'] },
      { key: 'sesameSeeds', nutrientTags: ['arginine'] },
      { key: 'almonds', nutrientTags: ['arginine'] },
      { key: 'watermelon', nutrientTags: ['arginine'] },
    ],
    bodyParts: ['bloodVessels', 'muscles'],
  },
  {
    id: 'leucine_rich_food',
    level: 3,
    xp: 400,
    areas: [
      { id: 'strength', descriptionKey: 'leucine_rich_food.areas.strength' },
      { id: 'cardioFitness', descriptionKey: 'leucine_rich_food.areas.cardioFitness' },
    ],
    title: 'leucine_rich_food.title',
    description: { descriptionKey: 'leucine_rich_food.description' },
    trainingRelation: 'postWorkout',
    preferredDayParts: ['morning', 'afternoon'],
    timeRule: 'anytime',
    planCategory: ['nutrition'],
    targetPeriod: 'daily',
    targetIconName: 'protein',
    aminoAcidTargets: [{ tag: 'leucine', amount: 2500, unit: 'mg', sourceBackedWeight: 1, inferredWeight: 0.6 }],
    nutritionFoods: [
      { key: 'chickenBreast', nutrientTags: ['leucine'] },
      { key: 'canTuna', nutrientTags: ['leucine'] },
      { key: 'eggs', nutrientTags: ['leucine'] },
      { key: 'greekYogurt', nutrientTags: ['leucine'] },
      { key: 'cottageCheese', nutrientTags: ['leucine'] },
    ],
    bodyParts: ['muscles'],
  },
  {
    id: 'homocysteine_methylation_cardio',
    groupIds: ['nitric_oxide'],
    level: 8,
    xp: 700,
    areas: [
      {
        id: 'cardioFitness',
        descriptionKey: 'homocysteine_methylation_cardio.areas.cardioFitness',
      },
      {
        id: 'longevity',
        descriptionKey: 'homocysteine_methylation_cardio.areas.longevity',
      },
    ],
    title: 'homocysteine_methylation_cardio.title',
    description: { descriptionKey: 'homocysteine_methylation_cardio.description' },
    supplements: [
      { id: 'tmg' },
      { id: 'folicAcid' },
      { id: 'vitaminB6' },
      { id: 'vitaminB12' },
      { id: 'glycine' },
      { id: 'nac' },
      { id: 'greenTeaExtract' },
      { id: 'selenium' },
    ],
    trainingRelation: 'anytime',
    preferredDayParts: ['morning', 'midday'],
    timeRule: 'anytime',
    planCategory: ['nutrition', 'supplement'],
    targetPeriod: 'daily',
    targetIconName: 'vitamin',
    vitaminTargets: [
      { tag: 'vitamin_b6', amount: 1.7, unit: 'mg', sourceBackedWeight: 1, inferredWeight: 0.7, supplementIds: ['vitaminB6'] },
      { tag: 'vitamin_b9', amount: 0.4, unit: 'mg', sourceBackedWeight: 1, inferredWeight: 0.7, supplementIds: ['folicAcid'] },
      { tag: 'vitamin_b12', amount: 0.0024, unit: 'mg', sourceBackedWeight: 1, inferredWeight: 0.7, supplementIds: ['vitaminB12'] },
    ],
    aminoAcidTargets: [
      { tag: 'tmg', amount: 500, unit: 'mg', sourceBackedWeight: 1, inferredWeight: 0.7, supplementIds: ['tmg'] },
      { tag: 'glycine', amount: 3000, unit: 'mg', sourceBackedWeight: 1, inferredWeight: 0.6, supplementIds: ['glycine'] },
      { tag: 'cysteine', amount: 600, unit: 'mg', sourceBackedWeight: 1, inferredWeight: 0.6, supplementIds: ['nac'] },
    ],
    mineralTargets: [{ tag: 'selenium', amount: 0.055, unit: 'mg', sourceBackedWeight: 1, inferredWeight: 0.7, supplementIds: ['selenium'] }],
    nutritionFoods: [
      { key: 'beets', nutrientTags: ['tmg', 'vitamin_b9'] },
      { key: 'spinach', nutrientTags: ['tmg', 'vitamin_b6', 'vitamin_b9'] },
      { key: 'eggs', nutrientTags: ['tmg', 'vitamin_b12', 'glycine', 'selenium', 'cysteine'] },
      { key: 'broccoli', nutrientTags: ['tmg', 'vitamin_b6', 'vitamin_b9', 'cysteine'] },
      { key: 'salmon', nutrientTags: ['tmg', 'vitamin_b6', 'vitamin_b12', 'glycine'] },
      { key: 'chickpeas', nutrientTags: ['vitamin_b6', 'vitamin_b9'] },
      { key: 'brazilNuts', nutrientTags: ['selenium'] },
    ],
    bodyParts: ['bloodVessels', 'heart', 'liver'],
  },
  {
    id: 'collagen',
    level: 5,
    xp: 500,
    areas: [{ id: 'strength', descriptionKey: 'collagen.areas.strength' }],
    title: 'collagen.title',
    description: { descriptionKey: 'collagen.description' },
    supplements: [{ id: 'collagen' }],
    trainingRelation: 'anytime',
    preferredDayParts: ['morning', 'midday'],
    timeRule: 'anytime',
    planCategory: ['nutrition', 'supplement'],
    nutritionFoods: [{ key: 'beefShank' }, { key: 'chickenWings' }],
    bodyParts: ['joints', 'skin', 'bones'],
  },
  {
    id: 'citrulline_bloodflow_gut',
    groupIds: ['amino_acids', 'nitric_oxide'],
    level: 7,
    xp: 500,
    areas: [
      { id: 'digestiveHealth', descriptionKey: 'citrulline_bloodflow_gut.areas.digestiveHealth' },
      { id: 'cardioFitness', descriptionKey: 'citrulline_bloodflow_gut.areas.cardioFitness' },
    ],
    title: 'citrulline_bloodflow_gut.title',
    description: { descriptionKey: 'citrulline_bloodflow_gut.description' },
    supplements: [{ id: 'citrulline' }],
    trainingRelation: 'anytime',
    preferredDayParts: ['morning', 'midday'],
    timeRule: 'anytime',
    planCategory: ['nutrition', 'supplement'],
    targetPeriod: 'daily',
    targetIconName: 'protein',
    aminoAcidTargets: [{ tag: 'citrulline', amount: 3000, unit: 'mg', sourceBackedWeight: 1, inferredWeight: 0.5 }],
    nutritionFoods: [
      { key: 'watermelon', nutrientTags: ['citrulline'] },
      { key: 'cucumber', nutrientTags: ['citrulline'] },
    ],
    bodyParts: ['digestiveSystem', 'bloodVessels'],
  },
  {
    id: 'glutathione',
    groupIds: ['amino_acids'],
    level: 8,
    xp: 500,
    areas: [
      { id: 'longevity', descriptionKey: 'glutathione.areas.longevity' },
      { id: 'immuneSupport', descriptionKey: 'glutathione.areas.immuneSupport' },
      { id: 'energy', descriptionKey: 'glutathione.areas.energy' },
      { id: 'womenHealth', descriptionKey: 'glutathione.areas.womenHealth' },
    ],
    title: 'glutathione.title',
    description: { descriptionKey: 'glutathione.description' },
    supplements: [{ id: 'glutathione' }, { id: 'nac' }, { id: 'glycine' }, { id: 'glutamate' }, { id: 'selenium' }, { id: 'magnesium' }, { id: 'niacin' }],
    trainingRelation: 'anytime',
    preferredDayParts: ['morning', 'midday'],
    timeRule: 'anytime',
    planCategory: ['nutrition', 'supplement'],
    nutritionFoods: [{ key: 'broccoli' }, { key: 'avocado' }, { key: 'spinach' }],
    bodyParts: ['liver', 'immuneSystem'],
  },
  {
    id: 'box_breathing',
    level: 2,
    xp: 0,
    groupIds: ['breathwork_parasympathetic'],
    areas: [
      { id: 'nervousSystem', descriptionKey: 'box_breathing.areas.nervousSystem' },
      { id: 'immuneSupport', descriptionKey: 'box_breathing.areas.immuneSupport' },
    ],
    title: 'box_breathing.title',
    description: { descriptionKey: 'box_breathing.description' },
    supplements: [],
    trainingRelation: 'anytime',
    preferredDayParts: ['morning', 'midday', 'afternoon'],
    timeRule: 'anytime',
    planCategory: ['other'],
    targetPeriod: 'daily',
    targetIconName: 'target',
    habitTargets: [{ trackingKey: 'box_breathing', amount: 3, unit: 'minutes', inputMode: 'number' }],
    bodyParts: ['nervousSystem', 'lungs'],
  },
  {
    id: '4_7_8_breathing',
    level: 3,
    xp: 0,
    groupIds: ['breathwork_parasympathetic'],
    areas: [
      { id: 'nervousSystem', descriptionKey: '4_7_8_breathing.areas.nervousSystem' },
      { id: 'sleepQuality', descriptionKey: '4_7_8_breathing.areas.sleepQuality' },
    ],
    title: '4_7_8_breathing.title',
    description: { descriptionKey: '4_7_8_breathing.description' },
    supplements: [],
    trainingRelation: 'anytime',
    preferredDayParts: ['evening', 'night'],
    timeRule: 'anytime',
    planCategory: ['other'],
    targetPeriod: 'daily',
    targetIconName: 'target',
    habitTargets: [{ trackingKey: 'breathing_4_7_8', amount: 1, unit: 'count', inputMode: 'daily-check' }],
    bodyParts: ['nervousSystem', 'lungs'],
  },
  {
    id: 'alternate_nostril_breathing',
    level: 3,
    xp: 0,
    groupIds: ['breathwork_parasympathetic'],
    areas: [
      { id: 'nervousSystem', descriptionKey: 'alternate_nostril_breathing.areas.nervousSystem' },
      { id: 'mind', descriptionKey: 'alternate_nostril_breathing.areas.mind' },
    ],
    title: 'alternate_nostril_breathing.title',
    description: { descriptionKey: 'alternate_nostril_breathing.description' },
    supplements: [],
    trainingRelation: 'anytime',
    preferredDayParts: ['morning', 'midday'],
    timeRule: 'anytime',
    planCategory: ['other'],
    targetPeriod: 'daily',
    targetIconName: 'target',
    habitTargets: [{ trackingKey: 'alternate_nostril_breathing', amount: 3, unit: 'minutes', inputMode: 'number' }],
    bodyParts: ['nervousSystem', 'lungs'],
  },
  {
    id: 'diaphragmatic_breathing',
    level: 2,
    xp: 0,
    groupIds: ['breathwork_parasympathetic'],
    areas: [
      { id: 'nervousSystem', descriptionKey: 'diaphragmatic_breathing.areas.nervousSystem' },
      { id: 'energy', descriptionKey: 'diaphragmatic_breathing.areas.energy' },
    ],
    title: 'diaphragmatic_breathing.title',
    description: { descriptionKey: 'diaphragmatic_breathing.description' },
    supplements: [],
    trainingRelation: 'anytime',
    preferredDayParts: ['morning', 'midday', 'afternoon'],
    timeRule: 'anytime',
    planCategory: ['other'],
    targetPeriod: 'daily',
    targetIconName: 'target',
    habitTargets: [{ trackingKey: 'diaphragmatic_breathing', amount: 5, unit: 'minutes', inputMode: 'number' }],
    bodyParts: ['nervousSystem', 'lungs'],
  },
  {
    id: 'sleep_duration_consistency',
    level: 1,
    xp: 0,
    groupIds: ['sleep_optimization_recovery'],
    areas: [
      { id: 'sleepQuality', descriptionKey: 'sleep_duration_consistency.areas.sleepQuality' },
      { id: 'energy', descriptionKey: 'sleep_duration_consistency.areas.energy' },
    ],
    title: 'sleep_duration_consistency.title',
    description: { descriptionKey: 'sleep_duration_consistency.description' },
    supplements: [],
    trainingRelation: 'anytime',
    preferredDayParts: ['evening', 'night'],
    timeRule: 'anytime',
    targetPeriod: 'daily',
    targetIconName: 'target',
    habitTargets: [{ trackingKey: 'sleep_duration', amount: 7, unit: 'hours', inputMode: 'automatic' }],
    bodyParts: ['nervousSystem'],
  },
  {
    id: 'sleep_environment_optimization',
    level: 1,
    xp: 0,
    groupIds: ['sleep_optimization_recovery'],
    areas: [
      { id: 'sleepQuality', descriptionKey: 'sleep_environment_optimization.areas.sleepQuality' },
      { id: 'nervousSystem', descriptionKey: 'sleep_environment_optimization.areas.nervousSystem' },
    ],
    title: 'sleep_environment_optimization.title',
    description: { descriptionKey: 'sleep_environment_optimization.description' },
    supplements: [],
    trainingRelation: 'anytime',
    preferredDayParts: ['evening', 'night'],
    timeRule: 'anytime',
    planCategory: ['other'],
    targetPeriod: 'daily',
    targetIconName: 'target',
    habitTargets: [{ trackingKey: 'sleep_environment', amount: 1, unit: 'count', inputMode: 'daily-check' }],
    bodyParts: ['nervousSystem'],
  },
  {
    id: 'sleep_hygiene_practices',
    level: 1,
    xp: 0,
    groupIds: ['sleep_optimization_recovery'],
    areas: [
      { id: 'sleepQuality', descriptionKey: 'sleep_hygiene_practices.areas.sleepQuality' },
      { id: 'immuneSupport', descriptionKey: 'sleep_hygiene_practices.areas.immuneSupport' },
    ],
    title: 'sleep_hygiene_practices.title',
    description: { descriptionKey: 'sleep_hygiene_practices.description' },
    supplements: [],
    trainingRelation: 'anytime',
    preferredDayParts: ['evening'],
    timeRule: 'anytime',
    planCategory: ['other'],
    targetPeriod: 'daily',
    targetIconName: 'target',
    habitTargets: [{ trackingKey: 'sleep_hygiene', amount: 1, unit: 'count', inputMode: 'daily-check' }],
    bodyParts: ['nervousSystem'],
  },
  {
    id: 'pre_sleep_wind_down',
    level: 1,
    xp: 0,
    groupIds: ['sleep_optimization_recovery', 'light_sleep'],
    areas: [
      { id: 'sleepQuality', descriptionKey: 'pre_sleep_wind_down.areas.sleepQuality' },
      { id: 'nervousSystem', descriptionKey: 'pre_sleep_wind_down.areas.nervousSystem' },
    ],
    title: 'pre_sleep_wind_down.title',
    description: { descriptionKey: 'pre_sleep_wind_down.description' },
    supplements: [],
    trainingRelation: 'anytime',
    preferredDayParts: ['evening', 'night'],
    timeRule: 'anytime',
    planCategory: ['other'],
    targetPeriod: 'daily',
    targetIconName: 'target',
    habitTargets: [
      {
        trackingKey: 'pre_sleep_wind_down',
        amount: 3,
        unit: 'count',
        inputMode: 'questionnaire',
        lifeStyleKeys: ['dimmedLights', 'calmActivity', 'reducedScreens'],
      },
    ],
    bodyParts: ['nervousSystem'],
  },
  {
    id: 'sunlight_circadian',
    groupIds: ['light_sleep'],
    level: 1,
    xp: 0,
    areas: [
      { id: 'sleepQuality', descriptionKey: 'sunlight_circadian.areas.sleepQuality' },
      { id: 'nervousSystem', descriptionKey: 'sunlight_circadian.areas.nervousSystem' },
      { id: 'energy', descriptionKey: 'sunlight_circadian.areas.energy' },
      { id: 'immuneSupport', descriptionKey: 'sunlight_circadian.areas.immuneSupport' },
    ],
    title: 'sunlight_circadian.title',
    description: { descriptionKey: 'sunlight_circadian.description' },
    trainingRelation: 'anytime',
    preferredDayParts: ['morning'],
    timeRule: 'anytime',
    targetPeriod: 'daily',
    targetIconName: 'target',
    habitTargets: [{ trackingKey: 'morning_light', amount: 10, unit: 'minutes' }],
    bodyParts: ['nervousSystem'],
  },
  {
    id: 'cold_exposure_ans',
    level: 6,
    xp: 0,
    areas: [
      { id: 'nervousSystem', descriptionKey: 'cold_exposure_ans.areas.nervousSystem' },
      { id: 'immuneSupport', descriptionKey: 'cold_exposure_ans.areas.immuneSupport' },
      { id: 'energy', descriptionKey: 'cold_exposure_ans.areas.energy' },
    ],
    title: 'cold_exposure_ans.title',
    description: { descriptionKey: 'cold_exposure_ans.description' },
    trainingRelation: 'anytime',
    preferredDayParts: ['morning', 'midday'],
    timeRule: 'anytime',
    bodyParts: ['nervousSystem', 'skin', 'fattyTissue'],
  },
  {
    id: 'meditation_mindfulness',
    level: 2,
    xp: 0,
    areas: [
      { id: 'nervousSystem', descriptionKey: 'meditation_mindfulness.areas.nervousSystem' },
      { id: 'immuneSupport', descriptionKey: 'meditation_mindfulness.areas.immuneSupport' },
      { id: 'mind', descriptionKey: 'meditation_mindfulness.areas.mind' },
      { id: 'longevity', descriptionKey: 'meditation_mindfulness.areas.longevity' },
    ],
    title: 'meditation_mindfulness.title',
    description: { descriptionKey: 'meditation_mindfulness.description' },
    trainingRelation: 'anytime',
    preferredDayParts: ['morning', 'midday', 'evening'],
    timeRule: 'anytime',
    targetPeriod: 'daily',
    targetIconName: 'target',
    habitTargets: [{ trackingKey: 'meditation', amount: 10, unit: 'minutes' }],
    bodyParts: ['nervousSystem'],
  },
  {
    id: 'nature_parasympathetic',
    level: 1,
    xp: 0,
    areas: [
      { id: 'nervousSystem', descriptionKey: 'nature_parasympathetic.areas.nervousSystem' },
      { id: 'immuneSupport', descriptionKey: 'nature_parasympathetic.areas.immuneSupport' },
      { id: 'energy', descriptionKey: 'nature_parasympathetic.areas.energy' },
    ],
    title: 'nature_parasympathetic.title',
    description: { descriptionKey: 'nature_parasympathetic.description' },
    trainingRelation: 'anytime',
    preferredDayParts: ['midday', 'afternoon'],
    timeRule: 'anytime',
    targetPeriod: 'weekly',
    targetIconName: 'target',
    habitTargets: [{ trackingKey: 'nature_time', amount: 120, unit: 'minutes', inputMode: 'number' }],

    bodyParts: ['heart', 'nervousSystem'],
  },
  {
    id: 'hrv_recovery_monitoring',
    level: 6,
    xp: 0,
    areas: [
      { id: 'nervousSystem', descriptionKey: 'hrv_recovery_monitoring.areas.nervousSystem' },
      { id: 'immuneSupport', descriptionKey: 'hrv_recovery_monitoring.areas.immuneSupport' },
      { id: 'energy', descriptionKey: 'hrv_recovery_monitoring.areas.energy' },
      { id: 'cardioFitness', descriptionKey: 'hrv_recovery_monitoring.areas.cardioFitness' },
      { id: 'strength', descriptionKey: 'hrv_recovery_monitoring.areas.strength' },
      { id: 'longevity', descriptionKey: 'hrv_recovery_monitoring.areas.longevity' },
    ],
    title: 'hrv_recovery_monitoring.title',
    description: { descriptionKey: 'hrv_recovery_monitoring.description' },
    trainingRelation: 'anytime',
    preferredDayParts: ['morning'],
    timeRule: 'anytime',
    targetPeriod: 'daily',
    targetIconName: 'target',
    habitTargets: [
      { trackingKey: 'hrv_recorded', amount: 1, unit: 'count', inputMode: 'automatic' },
      {
        trackingKey: 'hrv_recovery_review',
        amount: 1,
        unit: 'count',
        inputMode: 'daily-check',
        missedDayInfoKey: 'tips:missedDayGoal',
      },
    ],
    goalLinks: [
      {
        id: 'recovery-status',
        titleKey: 'hrv_recovery_monitoring.goalReview.link',
        icon: 'chart',
        href: {
          pathname: '/(stack)/plan/[tipId]/metric/[metricId]',
          params: { tipId: 'hrv_recovery_monitoring', metricId: 'recovery_status' },
        },
      },
    ],
    goalConfirmation: {
      trackingKey: 'hrv_recovery_review',
      seconds: 5,
      pendingTitleKey: 'hrv_recovery_monitoring.goalReview.pendingTitle',
      pendingDescriptionKey: 'hrv_recovery_monitoring.goalReview.pendingDescription',
      completedTitleKey: 'hrv_recovery_monitoring.goalReview.completedTitle',
      completedDescriptionKey: 'hrv_recovery_monitoring.goalReview.completedDescription',
    },
    bodyParts: ['heart', 'nervousSystem'],
  },
  {
    id: 'social_connection_vagal',
    level: 1,
    xp: 0,
    areas: [
      { id: 'nervousSystem', descriptionKey: 'social_connection_vagal.areas.nervousSystem' },
      { id: 'immuneSupport', descriptionKey: 'social_connection_vagal.areas.immuneSupport' },
      { id: 'energy', descriptionKey: 'social_connection_vagal.areas.energy' },
    ],
    title: 'social_connection_vagal.title',
    description: {
      descriptionKey: 'social_connection_vagal.description',
      references: [
        {
          authors: 'Holt-Lunstad et al.',
          year: 2010,
          label: 'Social Relationships and Mortality Risk: A Meta-analytic Review',
          url: 'https://doi.org/10.1371/journal.pmed.1000316',
        },
        {
          authors: 'Wang et al.',
          year: 2023,
          label: 'A systematic review and meta-analysis of 90 cohort studies of social isolation, loneliness and mortality',
          url: 'https://pubmed.ncbi.nlm.nih.gov/37337095/',
        },
        {
          authors: 'Heinrichs et al.',
          year: 2003,
          label: 'Social support and oxytocin interact to suppress cortisol and subjective responses to psychosocial stress',
          url: 'https://pubmed.ncbi.nlm.nih.gov/14675803/',
        },
        {
          authors: 'Uchino et al.',
          year: 2018,
          label: 'Social support, social integration, and inflammatory cytokines: A meta-analysis',
          url: 'https://pubmed.ncbi.nlm.nih.gov/29565600/',
        },
        {
          authors: 'Fastame et al.',
          year: 2018,
          label: 'Resilience in Elders of the Sardinian Blue Zone: An Explorative Study',
          url: 'https://pubmed.ncbi.nlm.nih.gov/29495425/',
        },
      ],
    },
    trainingRelation: 'anytime',
    preferredDayParts: ['afternoon', 'evening'],
    timeRule: 'anytime',
    targetPeriod: 'weekly',
    targetIconName: 'target',
    habitTargets: [{ trackingKey: 'social_connection', amount: 2, unit: 'count', inputMode: 'daily-check' }],
    bodyParts: ['nervousSystem'],
  },
  {
    id: 'calming_music_waves',
    level: 1,
    xp: 0,
    areas: [
      { id: 'nervousSystem', descriptionKey: 'calming_music_waves.areas.nervousSystem' },
      { id: 'sleepQuality', descriptionKey: 'calming_music_waves.areas.sleepQuality' },
      { id: 'mind', descriptionKey: 'calming_music_waves.areas.mind' },
    ],
    title: 'calming_music_waves.title',
    description: {
      descriptionKey: 'calming_music_waves.description',
      references: [
        {
          authors: 'de Witte et al.',
          year: 2020,
          label: 'Effects of music interventions on stress-related outcomes: a systematic review and two meta-analyses',
          url: 'https://pubmed.ncbi.nlm.nih.gov/31167611/',
        },
        {
          authors: 'Jespersen et al.',
          year: 2022,
          label: 'Listening to music for insomnia in adults',
          url: 'https://pubmed.ncbi.nlm.nih.gov/36000763/',
        },
      ],
    },
    trainingRelation: 'anytime',
    preferredDayParts: ['evening', 'night'],
    timeRule: 'anytime',
    targetPeriod: 'daily',
    targetIconName: 'target',
    habitTargets: [{ trackingKey: 'calming_music', amount: 10, unit: 'minutes', inputMode: 'number' }],
    bodyParts: ['nervousSystem'],
  },
  {
    id: 'neuromuscular_training',
    level: 2,
    xp: 0,
    areas: [
      { id: 'strength', descriptionKey: 'neuromuscular_training.areas.strength' },
      { id: 'cardioFitness', descriptionKey: 'neuromuscular_training.areas.cardioFitness' },
      { id: 'nervousSystem', descriptionKey: 'neuromuscular_training.areas.nervousSystem' },
    ],
    title: 'neuromuscular_training.title',
    description: { descriptionKey: 'neuromuscular_training.description' },
    supplements: [],
    trainingRelation: 'anytime',
    preferredDayParts: ['morning', 'midday'],
    timeRule: 'anytime',
    planCategory: ['training'],
    targetPeriod: 'weekly',
    targetIconName: 'chart',
    activityTargets: [{ trackingKey: 'neuromuscular_sessions', amount: 2, unit: 'sessions', activityTypes: ['gym'] }],
    bodyParts: ['muscles', 'nervousSystem'],
  },
  {
    id: 'creatine_atp_strength',
    level: 4,
    xp: 500,
    areas: [
      { id: 'strength', descriptionKey: 'creatine_atp_strength.areas.strength' },
      { id: 'energy', descriptionKey: 'creatine_atp_strength.areas.energy' },
      { id: 'cardioFitness', descriptionKey: 'creatine_atp_strength.areas.cardioFitness' },
      { id: 'mind', descriptionKey: 'creatine_atp_strength.areas.mind' },
    ],
    title: 'creatine_atp_strength.title',
    description: { descriptionKey: 'creatine_atp_strength.description' },
    supplements: [{ id: 'creatine' }],
    trainingRelation: 'anytime',
    preferredDayParts: ['midday', 'afternoon'],
    timeRule: 'anytime',
    planCategory: ['supplement'],
    bodyParts: ['muscles', 'brain'],
  },
  {
    id: 'shilajit_performance',
    level: 8,
    xp: 900,
    areas: [
      { id: 'strength', descriptionKey: 'shilajit_performance.areas.strength' },
      { id: 'energy', descriptionKey: 'shilajit_performance.areas.energy' },
      { id: 'cardioFitness', descriptionKey: 'shilajit_performance.areas.cardioFitness' },
    ],
    title: 'shilajit_performance.title',
    description: { descriptionKey: 'shilajit_performance.description' },
    supplements: [{ id: 'shilajit' }],
    trainingRelation: 'anytime',
    preferredDayParts: ['morning'],
    timeRule: 'anytime',
    planCategory: ['supplement'],
    bodyParts: ['muscles'],
  },
  {
    id: 'lactobacillus_reuteri',
    level: 2,
    xp: 500,
    groupIds: ['probiotics_microbiota'],
    areas: [
      { id: 'digestiveHealth', descriptionKey: 'lactobacillus_reuteri.areas.digestiveHealth' },
      { id: 'immuneSupport', descriptionKey: 'lactobacillus_reuteri.areas.immuneSupport' },
    ],
    title: 'lactobacillus_reuteri.title',
    description: { descriptionKey: 'lactobacillus_reuteri.description' },
    supplements: [{ id: 'probiotics' }],
    trainingRelation: 'anytime',
    preferredDayParts: ['afternoon'],
    timeRule: 'anytime',
    planCategory: ['supplement'],
    bodyParts: ['digestiveSystem', 'immuneSystem', 'teeth'],
    microbiomeIds: ['Lactobacillus'],
  },
  {
    id: 'profile_macro_goals',
    targets: {
      descriptionKey: 'profile_macro_goals.targets.description',
      summaryKey: 'profile_macro_goals.targets.summary',
      references: [
        {
          authors: 'C. J. K. Henry',
          year: 2005,
          label: 'Basal metabolic rate studies in humans: measurement and development of new equations',
          url: 'https://pubmed.ncbi.nlm.nih.gov/16277825/',
        },
        {
          authors: 'Blomhoff et al.',
          year: 2023,
          label: 'Nordic Nutrition Recommendations 2023',
          url: 'https://pub.norden.org/nord2023-003/recommendations.html',
        },
      ],
    },
    minAge: 18,
    level: 1,
    xp: 300,
    areas: [
      { id: 'longevity', descriptionKey: 'profile_macro_goals.areas.longevity' },
      { id: 'energy', descriptionKey: 'profile_macro_goals.areas.energy' },
      { id: 'strength', descriptionKey: 'profile_macro_goals.areas.strength' },
    ],
    title: 'profile_macro_goals.title',
    description: {
      descriptionKey: 'profile_macro_goals.description',
      references: [
        {
          authors: 'Blomhoff et al.',
          year: 2023,
          label: 'Nordic Nutrition Recommendations 2023',
          url: 'https://pub.norden.org/nord2023-003/recommendations.html',
        },
      ],
    },
    requiresMacroSetup: true,
    requiresCalculatedMacros: true,
    trainingRelation: 'anytime',
    timeRule: 'anytime',
    planCategory: ['nutrition'],
    targetPeriod: 'daily',
    targetIconName: 'target',
    macroTargets: [
      { tag: 'protein', amount: 0, unit: 'g' },
      { tag: 'carbohydrates', amount: 0, unit: 'g' },
      { tag: 'fat', amount: 0, unit: 'g' },
    ],
    bodyParts: ['muscles'],
  },
  {
    id: 'protein_older_adults',
    targets: { descriptionKey: 'protein_older_adults.targets.description' },
    minAge: 65,
    level: 1,
    xp: 300,
    groupIds: ['amino_acids'],
    areas: [
      { id: 'longevity', descriptionKey: 'protein_older_adults.areas.longevity' },
      { id: 'strength', descriptionKey: 'protein_older_adults.areas.strength' },
    ],
    title: 'protein_older_adults.title',
    description: { descriptionKey: 'protein_older_adults.description' },
    requiresMacroSetup: true,
    trainingRelation: 'anytime',
    preferredDayParts: ['morning', 'midday', 'evening'],
    timeRule: 'anytime',
    planCategory: ['nutrition'],
    targetPeriod: 'daily',
    targetIconName: 'protein',
    proteinTargets: [{ tag: 'protein', amount: 0, fromUserProteinGoal: true, unit: 'g' }],
    nutritionFoods: [{ key: 'eggs' }, { key: 'salmon' }, { key: 'greekYogurt' }, { key: 'soybeans' }, { key: 'chickpeas' }],
    bodyParts: ['muscles', 'bones'],
  },
  {
    id: 'protein_rotation',
    targets: { descriptionKey: 'protein_rotation.targets.description' },
    groupIds: ['amino_acids'],
    level: 2,
    xp: 300,
    areas: [
      { id: 'strength', descriptionKey: 'protein_rotation.areas.strength' },
      { id: 'womenHealth', descriptionKey: 'protein_rotation.areas.womenHealth' },
      { id: 'menHealth', descriptionKey: 'protein_rotation.areas.menHealth' },
      { id: 'longevity', descriptionKey: 'protein_rotation.areas.longevity' },
    ],
    title: 'protein_rotation.title',
    description: { descriptionKey: 'protein_rotation.description' },
    veganInfo: 'protein_rotation.veganInfo',
    trainingRelation: 'anytime',
    preferredDayParts: ['morning', 'midday', 'evening'],
    timeRule: 'anytime',
    planCategory: ['nutrition'],
    targetPeriod: 'daily',
    targetIconName: 'protein',
    aminoAcidTargets: [...WHO_ADULT_AMINO_ACID_TARGETS],
    proteinTargets: [{ tag: 'protein', amount: 0, unit: 'g', fromUserProteinGoal: true }],
    nutritionFoods: [{ key: 'chickpeas' }, { key: 'soybeans' }, { key: 'oats' }, { key: 'eggs' }],
    bodyParts: ['muscles'],
  },
  {
    id: 'resistant_starch_barrier',
    targets: {
      summaryKey: 'resistant_starch_barrier.targets.summary',
      descriptionKey: 'resistant_starch_barrier.targets.description',
    },
    level: 1,
    xp: 300,
    groupIds: ['fiber_microbiome'],
    areas: [
      { id: 'digestiveHealth', descriptionKey: 'resistant_starch_barrier.areas.digestiveHealth' },
      { id: 'immuneSupport', descriptionKey: 'resistant_starch_barrier.areas.immuneSupport' },
    ],
    title: 'resistant_starch_barrier.title',
    description: {
      descriptionKey: 'resistant_starch_barrier.description',
      references: [
        {
          authors: 'Englyst and Cummings',
          year: 1986,
          label: 'Digestion of the carbohydrates of banana (Musa paradisiaca sapientum) in the human small intestine',
          url: 'https://pubmed.ncbi.nlm.nih.gov/3014853/',
        },
        {
          authors: 'Raatz et al.',
          year: 2016,
          label: 'Resistant starch analysis of commonly consumed potatoes: Content varies by cooking method and service temperature but not by variety',
          url: 'https://pubmed.ncbi.nlm.nih.gov/27132853/',
        },
        {
          authors: 'Sonia et al.',
          year: 2015,
          label: 'Effect of cooling of cooked white rice on resistant starch content and glycemic response',
          url: 'https://pubmed.ncbi.nlm.nih.gov/26693746/',
        },
        {
          authors: 'Robertson et al.',
          year: 2021,
          label: 'The cumulative effects of chilling and reheating a carbohydrate-based pasta meal on the postprandial glycaemic response: a pilot study',
          url: 'https://pubmed.ncbi.nlm.nih.gov/32879450/',
        },
        {
          authors: 'Rogowicz-Frontczak et al.',
          year: 2026,
          label: 'Does Resistant Starch Formed by Cooling Pasta Decrease the Postprandial Glycemic Response in Type 1 Diabetes? A Randomized Single-Blind Crossover Study',
          url: 'https://pubmed.ncbi.nlm.nih.gov/41978202/',
        },
        {
          authors: 'Venkataraman et al.',
          year: 2016,
          label: 'Variable responses of human microbiomes to dietary supplementation with resistant starch',
          url: 'https://pubmed.ncbi.nlm.nih.gov/27357127/',
        },
        {
          authors: 'Kelly et al.',
          year: 2015,
          label: 'Crosstalk between Microbiota-Derived Short-Chain Fatty Acids and Intestinal Epithelial HIF Augments Tissue Barrier Function',
          url: 'https://pubmed.ncbi.nlm.nih.gov/25865369/',
        },
        {
          authors: 'Livsmedelsverket',
          year: 2023,
          label: 'Nedkylning av ris, pasta och potatismos?',
          url: 'https://fragor.livsmedelsverket.se/org/livsmedelsverket/d/nedkylning-av-ris-pasta-och-potatismos/',
        },
      ],
    },
    trainingRelation: 'anytime',
    timeRule: 'anytime',
    planCategory: ['nutrition'],
    targetPeriod: 'weekly',
    targetIconName: 'target',
    trackingTargets: [
      {
        trackingKey: 'resistant_starch_meals',
        amount: 3,
        unit: 'count',
        aiInstruction:
          'Return a numeric count of 1 for this meal when the confirmed ingredients/description support an unripe green banana, or cooked pasta, potatoes or rice served cold/cooled, or reheated after earlier cooling/refrigeration. Return 0 otherwise. Do not infer cooling merely from cooked, hot, warm or heated food. Use the confirmed preparation field and user description: cold or cooled qualifies; previously cooled then reheated also qualifies; cooked alone does not. Reheated food qualifies when prior cooling is supported; heated or warmed alone does not establish this. No refrigeration duration is required. Count the meal once even if several qualifying foods are present. Keep this preparation-based count separate from nutrition: a small estimated resistant-starch amount alone must not qualify a freshly cooked meal, and a qualifying meal does not require a fixed resistant-starch gram threshold. Do not estimate grams in this tracking signal.',
      },
    ],
    nutritionFoods: [
      { key: 'greenBanana' },
      { key: 'cookedCooledPotato' },
      { key: 'cookedCooledPasta' },
      { key: 'cookedCooledJasmineRice' },
      { key: 'cookedCooledBasmatiRice' },
    ],
    bodyParts: ['digestiveSystem'],
  },
  {
    id: 'fiber_total_intake',
    level: 2,
    xp: 400,
    groupIds: ['fiber_microbiome'],
    areas: [{ id: 'digestiveHealth', descriptionKey: 'fiber_total_intake.areas.digestiveHealth' }],
    title: 'fiber_total_intake.title',
    description: { descriptionKey: 'fiber_total_intake.description' },
    trainingRelation: 'anytime',
    timeRule: 'anytime',
    planCategory: ['nutrition'],
    targetPeriod: 'daily',
    targetIconName: 'fiber',
    fiberTargets: [{ tag: 'fiber_total', amount: 30, unit: 'g', sourceBackedWeight: 1, inferredWeight: 0.7 }],
    nutritionFoods: [{ key: 'oats' }, { key: 'soybeans' }],
    bodyParts: ['digestiveSystem'],
  },
  {
    id: 'fiber_butyrate',
    level: 3,
    xp: 500,
    groupIds: ['fiber_microbiome'],
    areas: [
      { id: 'digestiveHealth', descriptionKey: 'fiber_butyrate.areas.digestiveHealth' },
      { id: 'immuneSupport', descriptionKey: 'fiber_butyrate.areas.immuneSupport' },
      { id: 'longevity', descriptionKey: 'fiber_butyrate.areas.longevity' },
    ],
    title: 'fiber_butyrate.title',
    description: { descriptionKey: 'fiber_butyrate.description' },
    trainingRelation: 'anytime',
    preferredDayParts: ['afternoon', 'evening'],
    timeRule: 'anytime',
    planCategory: ['nutrition'],
    targetPeriod: 'daily',
    targetIconName: 'fiber',
    fiberTargets: [{ tag: 'fiber_fermentable', amount: 15, unit: 'g', sourceBackedWeight: 1, inferredWeight: 0.7 }],
    nutritionFoods: [
      {
        key: 'oats',
        nutrientTags: ['fiber_fermentable'],
        fiberSubtypes: ['beta_glucans', 'resistant_starch'],
        sourceRefs: ['USDA FoodData Central'],
        defaultConfidence: 'high',
      },
      {
        key: 'soybeans',
        nutrientTags: ['fiber_fermentable'],
        fiberSubtypes: ['resistant_starch', 'galactooligosaccharides', 'inulin'],
        sourceRefs: ['USDA FoodData Central'],
        defaultConfidence: 'high',
      },
      {
        key: 'chicoryRoot',
        nutrientTags: ['fiber_fermentable'],
        fiberSubtypes: ['inulin', 'fructooligosaccharides'],
        sourceRefs: ['USDA FoodData Central'],
        defaultConfidence: 'high',
      },
    ],
    bodyParts: ['digestiveSystem'],
    microbiomeIds: ['Roseburia', 'Faecalibacterium', 'Ruminococcus'],
  },
  {
    id: 'blueberries_gut',
    level: 1,
    groupIds: ['fiber_microbiome'],
    areas: [
      { id: 'digestiveHealth', descriptionKey: 'blueberries_gut.areas.digestiveHealth' },
      { id: 'immuneSupport', descriptionKey: 'blueberries_gut.areas.immuneSupport' },
      { id: 'cardioFitness', descriptionKey: 'blueberries_gut.areas.cardioFitness' },
    ],
    title: 'blueberries_gut.title',
    description: {
      descriptionKey: 'blueberries_gut.description',
      references: [
        {
          authors: 'Stull et al.',
          year: 2024,
          label: 'The state of the science on the health benefits of blueberries: a perspective',
          url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11196611/',
        },
        blueberryDigestiveReference,
        {
          authors: 'McAnulty et al.',
          year: 2011,
          label: 'Effect of blueberry ingestion on natural killer cell counts, oxidative stress, and inflammation prior to and after 2.5 h of running',
          url: 'https://pubmed.ncbi.nlm.nih.gov/22111516/',
        },
        {
          authors: 'Sánchez-Rosales et al.',
          year: 2026,
          label: 'Effect of blueberry consumption on regulatory lymphocyte phenotypes and NK cell functional activity in middle-aged and older adults with overweight or obesity: a randomized controlled trial',
          url: 'https://pubmed.ncbi.nlm.nih.gov/42719273/',
        },
        ...blueberryVascularReferences,
      ],
    },
    planCategory: ['nutrition'],
    targets: {
      summaryKey: 'blueberries_gut.targets.summary',
      descriptionKey: 'blueberries_gut.targets.description',
      references: [bilberryPortionReference, blueberryVascularReferences[0], blueberryDigestiveReference],
    },
    targetPeriod: 'weekly',
    targetIconName: 'fiber',
    trackingTargets: [
      {
        trackingKey: 'blueberry_grams',
        amount: 3,
        unit: 'count',
        aiInstruction:
          'Return countIncrement as the sum of confirmed grams of fresh or frozen blueberries or bilberries, including thawed berries. For mixed dishes and smoothies use only the separately recorded berry weight. Exclude other berries, juice, jam, dried berries, powders and extracts. Never infer grams from the full dish weight. The app adds catalog-matched ingredients separately.',
      },
    ],
    nutritionFoods: [{ key: 'bilberries' }, { key: 'blueberries' }],
    bodyParts: ['digestiveSystem'],
  },
  {
    id: 'pectin_fruit_berries',
    targets: {
      summaryKey: 'pectin_fruit_berries.targets.summary',
      descriptionKey: 'pectin_fruit_berries.targets.description',
      references: [
        {
          authors: 'Livsmedelsverket',
          year: 2025,
          label: 'Livsmedelsverkets generella kostråd för den vuxna befolkningen',
          url: 'https://www.livsmedelsverket.se/globalassets/publikationsdatabas/rapporter/2025/l-2025-nr-04-livsmedelsverkets-generella-kostrad-for-den-vuxna-befolkningen.pdf#page=10',
        },
        {
          authors: 'Koutsos et al.',
          year: 2020,
          label: 'Two apples a day lower serum cholesterol and improve cardiometabolic biomarkers in mildly hypercholesterolemic adults: a randomized, controlled, crossover trial',
          url: 'https://pubmed.ncbi.nlm.nih.gov/31840162/',
        },
      ],
    },
    level: 1,
    xp: 300,
    groupIds: ['fiber_microbiome'],
    areas: [
      { id: 'digestiveHealth', descriptionKey: 'pectin_fruit_berries.areas.digestiveHealth' },
      { id: 'longevity', descriptionKey: 'pectin_fruit_berries.areas.longevity' },
    ],
    title: 'pectin_fruit_berries.title',
    description: {
      descriptionKey: 'pectin_fruit_berries.description',
      references: [
        {
          authors: 'Konrade et al.',
          year: 2023,
          label: "Pectin from Fruit- and Berry-Juice Production by-Products: Determination of Physicochemical, Antioxidant and Rheological Properties",
          url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10137805/',
        },
        {
          authors: 'Bang et al.',
          year: 2018,
          label: "The influence of in vitro pectin fermentation on the human fecal microbiome",
          url: 'https://pubmed.ncbi.nlm.nih.gov/29909506/',
        },
        {
          authors: 'Duncan et al.',
          year: 2004,
          label: "Contribution of acetate to butyrate formation by human faecal bacteria",
          url: 'https://pubmed.ncbi.nlm.nih.gov/15182395/',
        },
        {
          authors: 'Brouns et al.',
          year: 2012,
          label: 'Cholesterol-lowering properties of different pectin types in mildly hyper-cholesterolemic men and women',
          url: 'https://pubmed.ncbi.nlm.nih.gov/22190137/',
        },
        {
          authors: 'EFSA Panel on Dietetic Products, Nutrition and Allergies',
          year: 2010,
          label: "Scientific Opinion on the substantiation of health claims related to pectins and reduction of post-prandial glycaemic responses (ID 786), maintenance of normal blood cholesterol concentrations (ID 818) and increase in satiety leading to a reduction in energy intake (ID 4692) pursuant to Article 13(1) of Regulation (EC) No 1924/2006",
          url: 'https://doi.org/10.2903/j.efsa.2010.1747',
        },
        {
          authors: 'Liang et al.',
          year: 2026,
          label: 'Circulating imidazole propionate and coronary heart disease risk: interplay between histidine intake, fiber, and gut microbiome',
          url: 'https://doi.org/10.1186/s12916-026-05012-6',
        },
        {
          authors: 'Molinaro et al.',
          year: 2020,
          label: 'Imidazole propionate is increased in diabetes and associated with dietary patterns and altered microbial ecology',
          url: 'https://pubmed.ncbi.nlm.nih.gov/33208748/',
        },
      ],
    },
    planCategory: ['nutrition'],
    targetPeriod: 'daily',
    targetIconName: 'fiber',
    trackingTargets: [
      {
        trackingKey: 'pectin_rich_fruit_grams',
        amount: 150,
        unit: 'g',
        aiInstruction:
          'Return countIncrement equal to the sum of confirmed edible grams of pectin-rich whole fruit and berries in the confirmed ingredient list, including apples, pears, quinces, citrus flesh, plums, blackcurrants, gooseberries, raspberries and other confidently identified pectin-rich fruit. Use the recorded gram amounts and include fruit pieces served as part of a dish when their weight is listed separately. Exclude juice, jam, extracts and added pectin. Never infer the amount of a fruit inside a mixed item from its total weight. Report fruit weight in grams, never pectin weight, a serving count, or the target amount. Only count foods in the confirmed list. The app adds catalog-matched ingredients separately.',
      },
    ],
    bodyParts: ['digestiveSystem'],
    nutritionFoods: [
      { key: 'apples', fiberSubtypes: ['pectin'] },
      { key: 'blackCurrants', fiberSubtypes: ['pectin'] },
      { key: 'gooseberries', fiberSubtypes: ['pectin'], sourceRefs: ['https://pubmed.ncbi.nlm.nih.gov/37107409/'] },
      { key: 'orange', fiberSubtypes: ['pectin'] },
      { key: 'kiwi', fiberSubtypes: ['pectin'] },
      { key: 'raspberries', fiberSubtypes: ['pectin'] },
      { key: 'strawberries', fiberSubtypes: ['pectin'] },
    ],
  },
  {
    id: 'mushroom_beta_glucans',
    level: 3,
    xp: 300,
    groupIds: ['fiber_microbiome', 'medicinal_mushrooms'],
    areas: [
      { id: 'digestiveHealth', descriptionKey: 'mushroom_beta_glucans.areas.digestiveHealth' },
      { id: 'immuneSupport', descriptionKey: 'mushroom_beta_glucans.areas.immuneSupport' },
    ],
    title: 'mushroom_beta_glucans.title',
    description: { descriptionKey: 'mushroom_beta_glucans.description' },
    planCategory: ['nutrition'],
    noNutritionTarget: true,
    bodyParts: ['digestiveSystem', 'immuneSystem'],
    nutritionFoods: [
      { key: 'shiitakeMushrooms', fiberSubtypes: ['mushroom_beta_glucans'] },
      { key: 'kingOysterMushrooms', fiberSubtypes: ['mushroom_beta_glucans'] },
      { key: 'oysterMushrooms', fiberSubtypes: ['mushroom_beta_glucans'] },
      { key: 'chanterelles', fiberSubtypes: ['mushroom_beta_glucans'] },
    ],
  },
  {
    id: 'oat_barley_beta_glucans_ldl',
    targets: { descriptionKey: 'oat_barley_beta_glucans_ldl.targets.description' },
    minAge: 18,
    level: 3,
    xp: 500,
    groupIds: ['fiber_microbiome'],
    trainingRelation: 'anytime',
    preferredDayParts: ['morning', 'afternoon'],
    timeRule: 'anytime',
    planCategory: ['nutrition'],
    targetPeriod: 'daily',
    targetIconName: 'fiber',
    bodyParts: ['digestiveSystem'],
    areas: [
      { id: 'longevity', descriptionKey: 'oat_barley_beta_glucans_ldl.areas.longevity' },
      { id: 'digestiveHealth', descriptionKey: 'oat_barley_beta_glucans_ldl.areas.digestiveHealth' },
    ],
    title: 'oat_barley_beta_glucans_ldl.title',
    description: { descriptionKey: 'oat_barley_beta_glucans_ldl.description' },
    fiberTargets: [{ tag: 'beta_glucans', amount: 3, unit: 'g' }],
    nutritionFoods: [
      { key: 'oats', nutrientTags: ['fiber_gel_forming'], fiberSubtypes: ['beta_glucans'] },
      {
        key: 'oatBran',
        nutrientTags: ['fiber_gel_forming'],
        fiberSubtypes: ['beta_glucans'],
        sourceRefs: ['https://www.kungsornen.se/produkter/havrekli-300g/'],
        defaultConfidence: 'high',
      },
    ],
  },
  {
    id: 'psyllium_ldl',
    targets: { descriptionKey: 'psyllium_ldl.targets.description' },
    minAge: 18,
    level: 3,
    xp: 500,
    groupIds: ['fiber_microbiome'],
    trainingRelation: 'anytime',
    preferredDayParts: ['morning', 'afternoon'],
    timeRule: 'anytime',
    planCategory: ['nutrition'],
    targetPeriod: 'daily',
    targetIconName: 'fiber',
    bodyParts: ['digestiveSystem'],
    areas: [
      { id: 'longevity', descriptionKey: 'psyllium_ldl.areas.longevity' },
      { id: 'digestiveHealth', descriptionKey: 'psyllium_ldl.areas.digestiveHealth' },
    ],
    title: 'psyllium_ldl.title',
    description: { descriptionKey: 'psyllium_ldl.description' },
    fiberTargets: [{ tag: 'psyllium', amount: 5.2, unit: 'g' }],
    nutritionFoods: [{ key: 'psylliumHusk', fiberSubtypes: ['psyllium'] }],
  },
  {
    id: 'fiber_non_gel_forming_focus',
    level: 3,
    xp: 500,
    groupIds: ['fiber_microbiome'],
    areas: [
      { id: 'digestiveHealth', descriptionKey: 'fiber_non_gel_forming_focus.areas.digestiveHealth' },
      { id: 'immuneSupport', descriptionKey: 'fiber_non_gel_forming_focus.areas.immuneSupport' },
      { id: 'longevity', descriptionKey: 'fiber_non_gel_forming_focus.areas.longevity' },
    ],
    title: 'fiber_non_gel_forming_focus.title',
    description: { descriptionKey: 'fiber_non_gel_forming_focus.description' },
    trainingRelation: 'anytime',
    preferredDayParts: ['midday', 'evening'],
    timeRule: 'anytime',
    planCategory: ['nutrition'],
    targetPeriod: 'daily',
    targetIconName: 'fiber',
    fiberTargets: [
      { tag: 'fiber_total', amount: 30, unit: 'g', sourceBackedWeight: 1, inferredWeight: 0.7 },
      { tag: 'fiber_non_gel_forming', amount: 20, unit: 'g', sourceBackedWeight: 1, inferredWeight: 0.7 },
    ],
    nutritionFoods: [
      {
        key: 'almonds',
      },

      {
        key: 'kale',
        nutrientTags: ['fiber_total', 'fiber_non_gel_forming'],
        fiberSubtypes: ['cellulose', 'hemicellulose'],
        sourceRefs: ['USDA FoodData Central'],
        defaultConfidence: 'high',
      },
      {
        key: 'broccoli',
      },
    ],
    bodyParts: ['digestiveSystem'],
    microbiomeIds: ['Ruminococcus', 'Faecalibacterium', 'Roseburia'],
  },
  {
    id: 'plant_diversity_30_week',
    level: 2,
    xp: 450,
    groupIds: ['fiber_microbiome'],
    areas: [
      { id: 'digestiveHealth', descriptionKey: 'plant_diversity_30_week.areas.digestiveHealth' },
      { id: 'immuneSupport', descriptionKey: 'plant_diversity_30_week.areas.immuneSupport' },
      { id: 'longevity', descriptionKey: 'plant_diversity_30_week.areas.longevity' },
    ],
    title: 'plant_diversity_30_week.title',
    description: { descriptionKey: 'plant_diversity_30_week.description' },
    trainingRelation: 'anytime',
    preferredDayParts: ['morning', 'midday', 'evening'],
    timeRule: 'anytime',
    planCategory: ['nutrition'],
    targetPeriod: 'weekly',
    nutritionFoods: [
      {
        key: 'soybeans',
        nutrientTags: ['fiber_total', 'fiber_fermentable'],
        fiberSubtypes: ['resistant_starch', 'galactooligosaccharides'],
        sourceRefs: ['USDA FoodData Central'],
        defaultConfidence: 'high',
      },

      {
        key: 'kale',
        nutrientTags: ['fiber_total', 'fiber_non_gel_forming'],
        fiberSubtypes: ['cellulose', 'hemicellulose'],
        sourceRefs: ['USDA FoodData Central'],
        defaultConfidence: 'high',
      },
    ],
    bodyParts: ['digestiveSystem', 'immuneSystem'],
    microbiomeIds: ['Akkermansia', 'Roseburia', 'Faecalibacterium', 'Ruminococcus', 'Gordonibacter'],
    targetIconName: 'target',
    trackingTargets: [
      {
        trackingKey: 'unique_plants',
        amount: 30,
        unit: 'items',
        aiInstruction:
          'List distinct plant foods visible in the meal. For each, return an object with the English name as en and the translation in the user\'s language as local, e.g. { en: "kale", local: "grönkål" }. Do not include animal foods or sauces. If you see something containing wheat, only say "wheat" not for example "wheat (pasta)".',
      },
    ],
  },
  {
    id: 'fish_omega3_weekly',
    level: 2,
    xp: 400,
    areas: [
      { id: 'cardioFitness', descriptionKey: 'fish_omega3_weekly.areas.cardioFitness' },
      { id: 'mind', descriptionKey: 'fish_omega3_weekly.areas.mind' },
      { id: 'immuneSupport', descriptionKey: 'fish_omega3_weekly.areas.immuneSupport' },
    ],
    title: 'fish_omega3_weekly.title',
    description: { descriptionKey: 'fish_omega3_weekly.description' },
    trainingRelation: 'anytime',
    preferredDayParts: ['midday', 'evening'],
    timeRule: 'anytime',
    planCategory: ['nutrition'],
    targetPeriod: 'weekly',
    targetIconName: 'target',
    trackingTargets: [
      {
        trackingKey: 'fish_meals',
        amount: 3,
        unit: 'count',
        aiInstruction: 'Increment by 1 only when fish is clearly visible in the meal.',
      },
      {
        trackingKey: 'fatty_fish_meals',
        amount: 1,
        unit: 'count',
        aiInstruction: 'Increment by 1 only when fatty fish is clearly visible (e.g., salmon, mackerel, herring, sardine, trout).',
      },
    ],
    nutritionFoods: [
      {
        key: 'sardines',
        nutrientTags: ['fiber_total'],
        sourceRefs: ['USDA FoodData Central'],
        defaultConfidence: 'high',
      },
    ],
    bodyParts: ['circulatorySystem', 'brain'],
    microbiomeIds: ['Akkermansia', 'Roseburia', 'Faecalibacterium'],
  },
  {
    id: 'polyphenol_microbiome',
    level: 2,
    xp: 400,
    areas: [
      { id: 'digestiveHealth', descriptionKey: 'polyphenol_microbiome.areas.digestiveHealth' },
      { id: 'immuneSupport', descriptionKey: 'polyphenol_microbiome.areas.immuneSupport' },
      { id: 'longevity', descriptionKey: 'polyphenol_microbiome.areas.longevity' },
    ],
    title: 'polyphenol_microbiome.title',
    description: { descriptionKey: 'polyphenol_microbiome.description' },
    trainingRelation: 'anytime',
    preferredDayParts: ['morning', 'midday', 'afternoon'],
    timeRule: 'anytime',
    planCategory: ['nutrition'],
    targetPeriod: 'daily',
    targetIconName: 'polyphenol',
    polyphenolTargets: [
      { tag: 'polyphenols_total', amount: 500, unit: 'mg', sourceBackedWeight: 1, inferredWeight: 0.5 },
      { tag: 'flavonoids_total', amount: 200, unit: 'mg', sourceBackedWeight: 1, inferredWeight: 0.5 },
      { tag: 'anthocyanins', amount: 50, unit: 'mg', sourceBackedWeight: 1, inferredWeight: 0.6 },
    ],
    nutritionFoods: [
      {
        key: 'darkChocolate',
        nutrientTags: ['polyphenols_total', 'flavonoids_total', 'catechins', 'flavanols'],
        sourceRefs: ['Phenol-Explorer'],
        defaultConfidence: 'high',
      },
      {
        key: 'blackCurrants',
        nutrientTags: ['polyphenols_total', 'anthocyanins', 'flavonoids_total'],
        sourceRefs: ['Phenol-Explorer', 'USDA FoodData Central'],
        defaultConfidence: 'high',
      },
      {
        key: 'pomegranate',
        nutrientTags: ['polyphenols_total', 'ellagitannins', 'flavonoids_total'],
        sourceRefs: ['Phenol-Explorer', 'USDA FoodData Central'],
        defaultConfidence: 'high',
      },
      {
        key: 'extraVirginOliveOil',
        nutrientTags: ['polyphenols_total'],
        sourceRefs: ['Phenol-Explorer'],
        defaultConfidence: 'medium',
      },
    ],
    bodyParts: ['digestiveSystem'],
    microbiomeIds: ['Akkermansia', 'Gordonibacter', 'Lactobacillus'],
  },
  {
    id: 'milk_thistle_liver',
    level: 7,
    xp: 700,
    areas: [
      { id: 'digestiveHealth', descriptionKey: 'milk_thistle_liver.areas.digestiveHealth' },
      { id: 'immuneSupport', descriptionKey: 'milk_thistle_liver.areas.immuneSupport' },
    ],
    title: 'milk_thistle_liver.title',
    description: { descriptionKey: 'milk_thistle_liver.description' },
    supplements: [{ id: 'milkThistle' }],
    trainingRelation: 'anytime',
    preferredDayParts: ['afternoon'],
    timeRule: 'anytime',
    planCategory: ['supplement'],
    bodyParts: ['liver'],
  },
  {
    id: 'hiit_vo2max',
    level: 2,
    xp: 500,
    areas: [
      { id: 'cardioFitness', descriptionKey: 'hiit_vo2max.areas.cardioFitness' },
      { id: 'energy', descriptionKey: 'hiit_vo2max.areas.energy' },
      { id: 'longevity', descriptionKey: 'hiit_vo2max.areas.longevity' },
    ],
    title: 'hiit_vo2max.title',
    description: { descriptionKey: 'hiit_vo2max.description' },
    preferredDayParts: ['morning', 'midday'],
    timeRule: 'anytime',
    planCategory: ['training'],
    targetPeriod: 'weekly',
    targetIconName: 'chart',
    activityTargets: [{ trackingKey: 'hiit_sessions', amount: 1, unit: 'sessions', activityTypes: ['running'] }],
    bodyParts: ['heart', 'lungs', 'muscles'],
  },
  {
    id: 'running_volume_aerobic',
    level: 3,
    xp: 700,
    areas: [
      { id: 'cardioFitness', descriptionKey: 'running_volume_aerobic.areas.cardioFitness' },
      { id: 'energy', descriptionKey: 'running_volume_aerobic.areas.energy' },
    ],
    title: 'running_volume_aerobic.title',
    description: { descriptionKey: 'running_volume_aerobic.description' },
    preferredDayParts: ['morning', 'midday', 'afternoon'],
    timeRule: 'anytime',
    planCategory: ['training'],
    targetPeriod: 'weekly',
    targetIconName: 'chart',
    activityTargets: [{ trackingKey: 'running_minutes', amount: 150, unit: 'minutes', activityTypes: ['running'] }],
    bodyParts: ['heart', 'lungs', 'muscles', 'joints'],
  },
  {
    id: 'ashwagandha_adaptogen',
    level: 6,
    xp: 0,
    groupIds: ['adaptogenic_herbs'],
    areas: [
      { id: 'nervousSystem', descriptionKey: 'ashwagandha_adaptogen.areas.nervousSystem' },
      { id: 'energy', descriptionKey: 'ashwagandha_adaptogen.areas.energy' },
      { id: 'immuneSupport', descriptionKey: 'ashwagandha_adaptogen.areas.immuneSupport' },
    ],
    title: 'ashwagandha_adaptogen.title',
    description: { descriptionKey: 'ashwagandha_adaptogen.description' },
    noNutritionTarget: true,
    supplements: [{ id: 'ashwagandha' }],
    trainingRelation: 'anytime',
    preferredDayParts: ['evening'],
    timeRule: 'anytime',
    planCategory: ['supplement'],
    bodyParts: ['nervousSystem'],
  },
  {
    id: 'rhodiola_adaptogen',
    level: 7,
    xp: 0,
    groupIds: ['adaptogenic_herbs'],
    areas: [
      { id: 'nervousSystem', descriptionKey: 'rhodiola_adaptogen.areas.nervousSystem' },
      { id: 'energy', descriptionKey: 'rhodiola_adaptogen.areas.energy' },
      { id: 'mind', descriptionKey: 'rhodiola_adaptogen.areas.mind' },
    ],
    title: 'rhodiola_adaptogen.title',
    description: { descriptionKey: 'rhodiola_adaptogen.description' },
    noNutritionTarget: true,
    supplements: [{ id: 'rhodiolaRosea' }],
    trainingRelation: 'anytime',
    preferredDayParts: ['morning'],
    timeRule: 'anytime',
    planCategory: ['supplement'],
    bodyParts: ['nervousSystem'],
  },
  {
    id: 'holy_basil_adaptogen',
    level: 7,
    xp: 0,
    groupIds: ['adaptogenic_herbs'],
    areas: [
      { id: 'nervousSystem', descriptionKey: 'holy_basil_adaptogen.areas.nervousSystem' },
      { id: 'immuneSupport', descriptionKey: 'holy_basil_adaptogen.areas.immuneSupport' },
    ],
    title: 'holy_basil_adaptogen.title',
    description: { descriptionKey: 'holy_basil_adaptogen.description' },
    supplements: [{ id: 'holyBasil' }],
    trainingRelation: 'anytime',
    preferredDayParts: ['evening'],
    timeRule: 'anytime',
    planCategory: ['supplement'],
    bodyParts: ['nervousSystem'],
  },
  {
    id: 'reishi_mushroom',
    level: 7,
    xp: 0,
    groupIds: ['medicinal_mushrooms'],
    areas: [
      { id: 'immuneSupport', descriptionKey: 'reishi_mushroom.areas.immuneSupport' },
      { id: 'nervousSystem', descriptionKey: 'reishi_mushroom.areas.nervousSystem' },
    ],
    title: 'reishi_mushroom.title',
    description: { descriptionKey: 'reishi_mushroom.description' },
    noNutritionTarget: true,
    supplements: [{ id: 'reishi' }],
    trainingRelation: 'anytime',
    preferredDayParts: ['evening'],
    timeRule: 'anytime',
    planCategory: ['supplement'],
    bodyParts: ['immuneSystem', 'nervousSystem'],
  },
  {
    id: 'lions_mane_mushroom',
    level: 8,
    xp: 0,
    groupIds: ['medicinal_mushrooms'],
    areas: [
      { id: 'mind', descriptionKey: 'lions_mane_mushroom.areas.mind' },
      { id: 'nervousSystem', descriptionKey: 'lions_mane_mushroom.areas.nervousSystem' },
    ],
    title: 'lions_mane_mushroom.title',
    description: { descriptionKey: 'lions_mane_mushroom.description' },
    noNutritionTarget: true,
    supplements: [{ id: 'lionsMane' }],
    trainingRelation: 'anytime',
    preferredDayParts: ['morning'],
    timeRule: 'anytime',
    planCategory: ['supplement'],
    bodyParts: ['brain', 'nervousSystem'],
  },
  {
    id: 'chaga_mushroom',
    level: 8,
    xp: 0,
    groupIds: ['medicinal_mushrooms'],
    areas: [
      { id: 'immuneSupport', descriptionKey: 'chaga_mushroom.areas.immuneSupport' },
      { id: 'energy', descriptionKey: 'chaga_mushroom.areas.energy' },
    ],
    title: 'chaga_mushroom.title',
    description: { descriptionKey: 'chaga_mushroom.description' },
    noNutritionTarget: true,
    supplements: [{ id: 'chaga' }],
    trainingRelation: 'anytime',
    preferredDayParts: ['morning'],
    timeRule: 'anytime',
    planCategory: ['supplement'],
    bodyParts: ['immuneSystem'],
  },
  {
    id: 'cordyceps_adaptogen',
    level: 7,
    xp: 0,
    groupIds: ['medicinal_mushrooms'],
    areas: [
      { id: 'energy', descriptionKey: 'cordyceps_adaptogen.areas.energy' },
      { id: 'cardioFitness', descriptionKey: 'cordyceps_adaptogen.areas.cardioFitness' },
      { id: 'immuneSupport', descriptionKey: 'cordyceps_adaptogen.areas.immuneSupport' },
    ],
    title: 'cordyceps_adaptogen.title',
    description: { descriptionKey: 'cordyceps_adaptogen.description' },
    noNutritionTarget: true,
    supplements: [{ id: 'cordyceps' }],
    trainingRelation: 'anytime',
    preferredDayParts: ['morning'],
    timeRule: 'anytime',
    planCategory: ['supplement'],
    bodyParts: ['nervousSystem'],
  },

  // --- Running / performance tips (added) ---
  {
    id: 'zone2_slow_running',
    level: 1,
    xp: 300,
    areas: [
      { id: 'cardioFitness', descriptionKey: 'zone2_slow_running.areas.cardioFitness' },
      { id: 'energy', descriptionKey: 'zone2_slow_running.areas.energy' },
    ],
    title: 'zone2_slow_running.title',
    description: { descriptionKey: 'zone2_slow_running.description' },
    preferredDayParts: ['morning', 'midday', 'afternoon'],
    timeRule: 'anytime',
    planCategory: ['training'],
    targetPeriod: 'weekly',
    targetIconName: 'chart',
    activityTargets: [{ trackingKey: 'zone2_sessions', amount: 2, unit: 'sessions', activityTypes: ['running'] }],
    bodyParts: ['heart', 'lungs', 'muscles'],
  },
  {
    id: 'zone2_mitochondrial_base',
    level: 3,
    xp: 500,
    areas: [
      { id: 'cardioFitness', descriptionKey: 'zone2_mitochondrial_base.areas.cardioFitness' },
      { id: 'energy', descriptionKey: 'zone2_mitochondrial_base.areas.energy' },
      { id: 'longevity', descriptionKey: 'zone2_mitochondrial_base.areas.longevity' },
    ],
    title: 'zone2_mitochondrial_base.title',
    description: { descriptionKey: 'zone2_mitochondrial_base.description' },
    preferredDayParts: ['morning', 'midday', 'afternoon'],
    timeRule: 'anytime',
    planCategory: ['training'],
    targetPeriod: 'weekly',
    targetIconName: 'chart',
    activityTargets: [{ trackingKey: 'zone2_minutes', amount: 120, unit: 'minutes', activityTypes: ['running'] }],
    bodyParts: ['heart', 'lungs', 'muscles'],
  },
  {
    id: 'fascia_strength_whole_body_variation',
    level: 2,
    xp: 600,
    areas: [
      { id: 'longevity', descriptionKey: 'fascia_strength_whole_body_variation.areas.longevity' },
      { id: 'strength', descriptionKey: 'fascia_strength_whole_body_variation.areas.strength' },
      { id: 'nervousSystem', descriptionKey: 'fascia_strength_whole_body_variation.areas.nervousSystem' },
    ],
    title: 'fascia_strength_whole_body_variation.title',
    description: { descriptionKey: 'fascia_strength_whole_body_variation.description' },
    preferredDayParts: ['morning', 'midday', 'afternoon', 'evening'],
    timeRule: 'anytime',
    planCategory: ['training'],
    targetPeriod: 'weekly',
    targetIconName: 'chart',
    activityTargets: [{ trackingKey: 'strength_mobility_sessions', amount: 2, unit: 'sessions', activityTypes: ['gym'] }],
    bodyParts: ['muscles', 'joints', 'bones', 'nervousSystem'],
  },
  {
    id: 'fasted_aerobic_training',
    level: 6,
    xp: 700,
    areas: [
      { id: 'energy', descriptionKey: 'fasted_aerobic_training.areas.energy' },
      { id: 'cardioFitness', descriptionKey: 'fasted_aerobic_training.areas.cardioFitness' },
    ],
    title: 'fasted_aerobic_training.title',
    description: { descriptionKey: 'fasted_aerobic_training.description' },
    preferredDayParts: ['morning'],
    timeRule: 'anytime',
    planCategory: ['training'],
    bodyParts: ['heart', 'lungs', 'muscles'],
  },
  {
    id: 'vigorous_exercise_lactate',
    level: 5,
    xp: 700,
    areas: [
      {
        id: 'cardioFitness',
        descriptionKey: 'vigorous_exercise_lactate.areas.cardioFitness',
      },
      {
        id: 'energy',
        descriptionKey: 'vigorous_exercise_lactate.areas.energy',
      },
      {
        id: 'mind',
        descriptionKey: 'vigorous_exercise_lactate.areas.mind',
      },
    ],
    title: 'vigorous_exercise_lactate.title',
    description: { descriptionKey: 'vigorous_exercise_lactate.description' },
    preferredDayParts: ['morning', 'midday'],
    timeRule: 'anytime',
    planCategory: ['training'],
    targetPeriod: 'daily',
    activityTargets: [
      {
        trackingKey: 'vigorous_activity_minutes',
        amount: 2,
        unit: 'minutes',
        activityTypes: ['running'],
      },
    ],
    bodyParts: ['heart', 'brain', 'muscles'],
  },
  {
    id: 'coffee_polyphenols_longevity',
    level: 4,
    xp: 500,
    areas: [
      {
        id: 'cardioFitness',
        descriptionKey: 'coffee_polyphenols_longevity.areas.cardioFitness',
      },
      {
        id: 'energy',
        descriptionKey: 'coffee_polyphenols_longevity.areas.energy',
      },
      {
        id: 'mind',
        descriptionKey: 'coffee_polyphenols_longevity.areas.mind',
      },
    ],
    title: 'coffee_polyphenols_longevity.title',
    description: { descriptionKey: 'coffee_polyphenols_longevity.description' },
    preferredDayParts: ['morning', 'midday'],
    timeRule: 'avoidLateEvening',
    planCategory: ['nutrition'],
    targetPeriod: 'daily',
    polyphenolTargets: [
      {
        tag: 'chlorogenic_acids',
        amount: 200,
        unit: 'mg',
        sourceBackedWeight: 1,
        inferredWeight: 0.5,
      },
    ],
    nutrientTargets: [
      {
        tag: 'caffeine',
        amount: 270,
        unit: 'mg',
      },
    ],
    bodyParts: ['heart', 'brain'],
  },
  {
    id: 'nitrate_no_efficiency',
    groupIds: ['nitric_oxide'],
    level: 5,
    xp: 700,
    areas: [
      { id: 'cardioFitness', descriptionKey: 'nitrate_no_efficiency.areas.cardioFitness' },
      { id: 'energy', descriptionKey: 'nitrate_no_efficiency.areas.energy' },
    ],
    title: 'nitrate_no_efficiency.title',
    description: { descriptionKey: 'nitrate_no_efficiency.description' },
    supplements: [{ id: 'beetrootExtract' }],
    nutritionFoods: [{ key: 'beets' }, { key: 'arugula' }, { key: 'spinach' }],
    trainingRelation: 'preWorkout',
    preferredDayParts: ['morning', 'midday'],
    timeRule: 'anytime',
    planCategory: ['supplement'],
    bodyParts: ['heart', 'muscles'],
  },
  {
    id: 'l_carnitine_fat_transport',
    level: 8,
    xp: 700,
    areas: [
      { id: 'energy', descriptionKey: 'l_carnitine_fat_transport.areas.energy' },
      { id: 'cardioFitness', descriptionKey: 'l_carnitine_fat_transport.areas.cardioFitness' },
    ],
    title: 'l_carnitine_fat_transport.title',
    description: { descriptionKey: 'l_carnitine_fat_transport.description' },
    supplements: [{ id: 'lCarnitine' }],
    trainingRelation: 'anytime',
    preferredDayParts: ['morning', 'midday', 'afternoon'],
    timeRule: 'anytime',
    planCategory: ['supplement'],
    bodyParts: ['heart', 'muscles'],
  },
  {
    id: 'astaxanthin_recovery_antioxidant',
    level: 9,
    xp: 700,
    areas: [
      { id: 'energy', descriptionKey: 'astaxanthin_recovery_antioxidant.areas.energy' },
      { id: 'strength', descriptionKey: 'astaxanthin_recovery_antioxidant.areas.strength' },
      { id: 'cardioFitness', descriptionKey: 'astaxanthin_recovery_antioxidant.areas.cardioFitness' },
    ],
    title: 'astaxanthin_recovery_antioxidant.title',
    description: { descriptionKey: 'astaxanthin_recovery_antioxidant.description' },
    noNutritionTarget: true,
    supplements: [{ id: 'astaxanthin' }, { id: 'vitaminETocotrienols' }, { id: 'vitaminEMixedTocopherols' }, { id: 'vitaminE' }],
    trainingRelation: 'anytime',
    timeRule: 'anytime',
    planCategory: ['supplement'],
    bodyParts: ['skin', 'muscles', 'eye'],
  },
  {
    id: 'brown_fat_cool_home',
    level: 9,
    xp: 300,
    areas: [{ id: 'energy', descriptionKey: 'brown_fat_cool_home.areas.energy' }],
    title: 'brown_fat_cool_home.title',
    description: { descriptionKey: 'brown_fat_cool_home.description' },
    trainingRelation: 'anytime',
    preferredDayParts: ['morning', 'evening'],
    timeRule: 'anytime',
    bodyParts: ['fattyTissue'],
  },
  {
    id: 'foot_balance_training',
    minAge: 65,
    level: 1,
    xp: 200,
    areas: [
      { id: 'strength', descriptionKey: 'foot_balance_training.areas.strength' },
      { id: 'nervousSystem', descriptionKey: 'foot_balance_training.areas.nervousSystem' },
    ],
    title: 'foot_balance_training.title',
    description: { descriptionKey: 'foot_balance_training.description' },
    trainingRelation: 'anytime',
    timeRule: 'anytime',
    targetPeriod: 'daily',
    targetIconName: 'target',
    habitTargets: [{ trackingKey: 'balance_training', amount: 5, unit: 'minutes', inputMode: 'number' }],
    planCategory: ['other'],
    bodyParts: ['feet', 'nervousSystem', 'joints', 'bones'],
  },
  {
    id: 'eat_colorful_veggies',
    level: 1,
    xp: 300,
    areas: [
      { id: 'digestiveHealth', descriptionKey: 'eat_colorful_veggies.areas.digestiveHealth' },
      { id: 'immuneSupport', descriptionKey: 'eat_colorful_veggies.areas.immuneSupport' },
    ],
    title: 'eat_colorful_veggies.title',
    description: {
      descriptionKey: 'eat_colorful_veggies.description',
      references: [
        {
          authors: 'Blumfield et al.',
          year: 2022,
          label: "Should We ‘Eat a Rainbow’? An Umbrella Review of the Health Effects of Colorful Bioactive Pigments in Fruits and Vegetables",
          url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9268388/',
        },
        {
          authors: 'Nishi et al.',
          year: 2023,
          label: "Vegetable and Fruit Intake Variety and Cardiovascular Health and Mortality: A Systematic Review and Meta-Analysis of Observational Studies",
          url: 'https://pubmed.ncbi.nlm.nih.gov/38068771/',
        },
      ],
    },
    targets: { descriptionKey: 'eat_colorful_veggies.targets.description' },
    trainingRelation: 'anytime',
    preferredDayParts: ['midday', 'evening'],
    timeRule: 'anytime',
    planCategory: ['nutrition'],
    nutritionFoods: [{ key: 'orange' }, { key: 'strawberries' }, { key: 'blackCurrants' }, { key: 'kale' }, { key: 'broccoli' }],
    bodyParts: ['digestiveSystem'],
    targetPeriod: 'weekly',
    targetIconName: 'target',
    trackingTargets: [
      {
        trackingKey: 'vegetable_colors',
        amount: 6,
        unit: 'items',
        aiInstruction:
          'Track only colors represented by visible fruits, berries and vegetables. For each, return an object with the English color as en and the translation in the user\'s language as local, e.g. { en: "red", local: "röd" }. Never infer color from egg, pasta, dairy, meat, or dressing.',
      },
    ],
  },
  {
    id: 'near_infrared_red_light',
    groupIds: ['light_infrared', 'nitric_oxide'],
    level: 10,
    xp: 500,
    areas: [
      { id: 'energy', descriptionKey: 'near_infrared_red_light.areas.energy' },
      { id: 'strength', descriptionKey: 'near_infrared_red_light.areas.strength' },
    ],
    title: 'near_infrared_red_light.title',
    description: { descriptionKey: 'near_infrared_red_light.description' },
    trainingRelation: 'anytime',
    preferredDayParts: ['morning', 'evening'],
    timeRule: 'anytime',
    bodyParts: ['skin', 'eye'],
  },
  {
    id: 'far_infrared_light',
    groupIds: ['light_infrared'],
    level: 10,
    xp: 500,
    areas: [
      { id: 'energy', descriptionKey: 'far_infrared_light.areas.energy' },
      { id: 'strength', descriptionKey: 'far_infrared_light.areas.strength' },
    ],
    title: 'far_infrared_light.title',
    description: {
      descriptionKey: 'far_infrared_light.description',
      references: [
        {
          authors: 'Atencio et al.',
          year: 2025,
          label: "Comparison of thermoregulatory, cardiovascular, and immune responses to different passive heat therapy modalities",
          url: 'https://pubmed.ncbi.nlm.nih.gov/40332494/',
        },
        {
          authors: 'Jenkins et al.',
          year: 2026,
          label: "Far-infrared sauna exposure at 65°C elevates core temperature",
          url: 'https://pubmed.ncbi.nlm.nih.gov/42533687/',
        },
        {
          authors: 'Tei et al.',
          year: 2016,
          label: "Waon Therapy for Managing Chronic Heart Failure - Results From a Multicenter Prospective Randomized WAON-CHF Study",
          url: 'https://pubmed.ncbi.nlm.nih.gov/27001189/',
        },
        {
          authors: 'Ahokas et al.',
          year: 2023,
          label: "A post-exercise infrared sauna session improves recovery of neuromuscular performance and muscle soreness after resistance exercise training",
          url: 'https://pubmed.ncbi.nlm.nih.gov/37398966/',
        },
      ],
    },
    trainingRelation: 'anytime',
    preferredDayParts: ['morning', 'evening'],
    timeRule: 'anytime',
    bodyParts: ['skin', 'muscles'],
  },
  {
    id: 'nasal_breathing_nitric_oxide',
    groupIds: ['nitric_oxide'],
    level: 1,
    xp: 300,
    areas: [
      { id: 'energy', descriptionKey: 'nasal_breathing_nitric_oxide.areas.energy' },
      { id: 'cardioFitness', descriptionKey: 'nasal_breathing_nitric_oxide.areas.cardioFitness' },
    ],
    title: 'nasal_breathing_nitric_oxide.title',
    description: {
      descriptionKey: 'nasal_breathing_nitric_oxide.description',
      references: [
        {
          authors: 'Lundberg et al.',
          year: 1995,
          label: 'High nitric oxide production in human paranasal sinuses',
          url: 'https://pubmed.ncbi.nlm.nih.gov/7585069/',
        },
        {
          authors: 'Lundberg et al.',
          year: 1996,
          label: 'Inhalation of nasally derived nitric oxide modulates pulmonary function in humans',
          url: 'https://pubmed.ncbi.nlm.nih.gov/8971255/',
        },
        {
          authors: 'Yasuda et al.',
          year: 1997,
          label: 'Comparison of exhaled nitric oxide and cardiorespiratory indices between nasal and oral breathing during submaximal exercise in humans',
          url: 'https://pubmed.ncbi.nlm.nih.gov/9504133/',
        },
        {
          authors: 'Weitzberg and Lundberg',
          year: 2002,
          label: 'Humming greatly increases nasal nitric oxide',
          url: 'https://pubmed.ncbi.nlm.nih.gov/12119224/',
        },
        {
          authors: 'Watso et al.',
          year: 2023,
          label: 'Acute nasal breathing lowers diastolic blood pressure and increases parasympathetic contributions to heart rate variability in young adults',
          url: 'https://pubmed.ncbi.nlm.nih.gov/37867476/',
        },
      ],
    },
    targets: {
      summaryKey: 'nasal_breathing_nitric_oxide.targets.summary',
      descriptionKey: 'nasal_breathing_nitric_oxide.targets.description',
      references: [
        {
          authors: 'Weitzberg and Lundberg',
          year: 2002,
          label: 'Humming greatly increases nasal nitric oxide',
          url: 'https://pubmed.ncbi.nlm.nih.gov/12119224/',
        },
        {
          authors: 'Kalyani et al.',
          year: 2011,
          label: "Neurohemodynamic correlates of 'OM' chanting: A pilot functional magnetic resonance imaging study",
          url: 'https://pubmed.ncbi.nlm.nih.gov/21654968/',
        },
      ],
    },
    trainingRelation: 'anytime',
    timeRule: 'anytime',
    targetPeriod: 'daily',
    targetIconName: 'target',
    habitTargets: [{ trackingKey: 'nasal_breathing', amount: 5, unit: 'minutes', inputMode: 'number' }],
    planCategory: ['other'],
    bodyParts: ['bloodVessels'],
  },
  {
    id: 'lycopene',
    level: 2,
    xp: 300,
    areas: [{ id: 'longevity', descriptionKey: 'lycopene.areas.longevity' }],
    title: 'lycopene.title',
    description: {
      descriptionKey: 'lycopene.description',
      references: [
        {
          authors: 'Agarwal & Rao',
          year: 2000,
          label: 'Tomato lycopene and its role in human health and chronic diseases',
          url: 'https://pubmed.ncbi.nlm.nih.gov/11022591/',
        },
        {
          authors: 'Cheng et al.',
          year: 2019,
          label: 'Lycopene and tomato and risk of cardiovascular diseases: A systematic review and meta-analysis of epidemiological evidence',
          url: 'https://pubmed.ncbi.nlm.nih.gov/28799780/',
        },
      ],
    },
    targetIconName: 'target',
    targetPeriod: 'daily',
    nutrientTargets: [{ tag: 'lycopene', amount: 5, unit: 'mg' }],
    targets: {
      summaryKey: 'lycopene.targets.summary',
      descriptionKey: 'lycopene.targets.description',
      references: [
        {
          authors: 'Fielding et al.',
          year: 2005,
          label: 'Increases in plasma lycopene concentration after consumption of tomatoes cooked with olive oil',
          url: 'https://pubmed.ncbi.nlm.nih.gov/15927929/',
        },
        {
          authors: 'Gärtner et al.',
          year: 1997,
          label: 'Lycopene is more bioavailable from tomato paste than from fresh tomatoes',
          url: 'https://pubmed.ncbi.nlm.nih.gov/9209178/',
        },
      ],
    },
    nutritionFoods: [{ key: 'tomato' }, { key: 'cookedTomato' }, { key: 'watermelon' }],
    trainingRelation: 'anytime',
    timeRule: 'anytime',
    planCategory: ['nutrition'],
  },
  {
    id: 'lutein_zeaxanthin_eye_health',
    level: 8,
    xp: 500,
    areas: [
      { id: 'energy', descriptionKey: 'lutein_zeaxanthin_eye_health.areas.energy' },
      { id: 'longevity', descriptionKey: 'lutein_zeaxanthin_eye_health.areas.longevity' },
    ],
    targetIconName: 'target',
    targetPeriod: 'daily',
    nutrientTargets: [{ tag: 'lutein_zeaxanthin', amount: 6, unit: 'mg', supplementIds: ['lutein', 'zeaxanthin'] }],
    targets: {
      summaryKey: 'lutein_zeaxanthin_eye_health.targets.summary',
      descriptionKey: 'lutein_zeaxanthin_eye_health.targets.description',
      references: [
        {
          authors: 'Eisenhauer et al.',
          year: 2017,
          label: 'Lutein and Zeaxanthin—Food Sources, Bioavailability and Dietary Variety in Age-Related Macular Degeneration Protection',
          url: 'https://www.mdpi.com/2072-6643/9/2/120',
        },
        {
          authors: 'Wilson et al.',
          year: 2021,
          label: 'The Effect of Lutein/Zeaxanthin Intake on Human Macular Pigment Optical Density: A Systematic Review and Meta-Analysis',
          url: 'https://pubmed.ncbi.nlm.nih.gov/34157098/',
        },
      ],
    },
    title: 'lutein_zeaxanthin_eye_health.title',
    description: { descriptionKey: 'lutein_zeaxanthin_eye_health.description' },
    supplements: [{ id: 'lutein' }, { id: 'zeaxanthin' }],
    nutritionFoods: [
      { key: 'spinach' },
      { key: 'boiledSpinach' },
      { key: 'chard' },
      { key: 'kale' },
      { key: 'leeks' },
      { key: 'brusselsSprouts' },
      { key: 'broccoli' },
      { key: 'boiledBroccoli' },
      { key: 'cannedCorn' },
      { key: 'corn' },
      { key: 'eggs' },
    ],
    trainingRelation: 'anytime',
    timeRule: 'anytime',
    planCategory: ['nutrition', 'supplement'],
    bodyParts: ['eye'],
  },
  {
    id: 'msm_joint_health',
    level: 6,
    xp: 500,
    areas: [
      { id: 'strength', descriptionKey: 'msm_joint_health.areas.strength' },
      { id: 'immuneSupport', descriptionKey: 'msm_joint_health.areas.recovery' },
    ],
    title: 'msm_joint_health.title',
    groupIds: ['sulfate'],
    description: { descriptionKey: 'msm_joint_health.description' },
    supplements: [{ id: 'msm' }],
    trainingRelation: 'anytime',
    timeRule: 'anytime',
    planCategory: ['supplement'],
    bodyParts: ['joints', 'digestiveSystem', 'hair', 'bones'],
  },
  {
    id: 'lighting_hygiene',
    groupIds: ['light_sleep'],
    level: 1,
    xp: 200,
    areas: [
      { id: 'sleepQuality', descriptionKey: 'lighting_hygiene.areas.sleepQuality' },
      { id: 'nervousSystem', descriptionKey: 'lighting_hygiene.areas.nervousSystem' },
    ],
    title: 'lighting_hygiene.title',
    description: {
      descriptionKey: 'lighting_hygiene.description',
      references: [
        {
          authors: 'Brown et al.',
          year: 2022,
          label: 'Recommendations for daytime, evening, and nighttime indoor light exposure to best support physiology, sleep, and wakefulness in healthy adults',
          url: 'https://pubmed.ncbi.nlm.nih.gov/35298459/',
        },
        {
          authors: 'Chang et al.',
          year: 2015,
          label: 'Evening use of light-emitting eReaders negatively affects sleep, circadian timing, and next-morning alertness',
          url: 'https://pubmed.ncbi.nlm.nih.gov/25535358/',
        },
        {
          authors: 'International Commission on Illumination',
          year: 2016,
          label: 'Visual Aspects of Time-Modulated Lighting Systems – Definitions and Measurement Models',
          url: 'https://www.cie.co.at/publications/visual-aspects-time-modulated-lighting-systems-definitions-and-measurement-models',
        },
        {
          authors: 'Brian Michael Deegan',
          year: 2020,
          label: 'LED flicker measurement: Challenges, considerations, and updates from IEEE P2020 working group',
          url: 'https://library.imaging.org/ei/articles/32/16/art00001',
        },
        {
          authors: 'International Commission on Illumination',
          year: 2021,
          label: 'Guidance on the Measurement of Temporal Light Modulation of Light Sources and Lighting Systems',
          url: 'https://doi.org/10.25039/tn.012.2021',
        },
        {
          authors: 'U.S. Department of Energy',
          year: 2008,
          label: 'Lighting Designer Roundtable on Solid-State Lighting',
          url: 'https://www.energy.gov/sites/default/files/2014/04/f14/designer_roundtable_report_final_apr08.pdf#page=23',
        },
      ],
    },
    trainingRelation: 'anytime',
    preferredDayParts: ['morning', 'midday', 'afternoon', 'evening', 'night'],
    timeRule: 'anytime',
    planCategory: ['other'],
    bodyParts: ['nervousSystem'],
  },
];

export const tips: Tip[] = rawTips.map(tip => {
  // Om planCategory saknas, default till ['other']
  let planCategory: PlanCategory[] = tip.planCategory ?? ['other'];

  // Om tip har supplements och saknar 'supplement' i planCategory, lägg till det
  if (tip.supplements && tip.supplements.length > 0 && !planCategory.includes('supplement')) {
    planCategory = [...planCategory, 'supplement'];
  }

  return {
    ...tip,
    planCategory,
  };
});

const tipById = new Map(tips.map(tip => [tip.id, tip]));

export const getTipTargetIconName = (tipId?: string): TipTargetIconName | undefined => (tipId ? tipById.get(tipId)?.targetIconName : undefined);
