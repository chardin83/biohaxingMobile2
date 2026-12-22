import type { FoodNutrientProfile } from './foodCatalogTypes';

// GI references are independent of USDA. Preparation proxies are marked as estimates.
// Only nutrients absent from the matched USDA record, app metadata and estimates belong here.
// For foods with no reliable matching USDA preparation/product, the original profile is retained.
// Such legacy amounts are unverified; this file does not establish nutritional provenance.
// Independent fructan/RS assays can exceed legacy total-fibre values; do not add them.
// RS estimates below are g/100 g edible food, not dry weight. Fermentable values
// include only the assigned RS fraction, not all fermentable fibre. Preparation varies.
export const FOOD_SUPPLEMENTARY_PROFILES = {
  cauliflower: {
    plantName: 'cauliflower',
    vegetableColor: 'white',
    sulfurRichVegetable: true,
    fiberByType: { fiber_fermentable: 0.09 },
    // Fructans, fresh-weight mean: https://doi.org/10.3389/fnut.2024.1446771, Table 1.
    // This is the quantified fermentable fructan fraction, not all fermentable fibre.
    fiberSubtypeTotals: { inulin_type_fructans: 0.09 },
    defaultServings: [{ grams: 50 }, { grams: 100 }, { grams: 200 }]
  },
  cabbage: {
    plantName: 'cabbage',
    vegetableColor: 'white',
    sulfurRichVegetable: true,
    fiberByType: { fiber_fermentable: 0.03 },
    // Fructans, fresh-weight mean: https://doi.org/10.3389/fnut.2024.1446771, Table 1.
    // This is the quantified fermentable fructan fraction, not all fermentable fibre.
    fiberSubtypeTotals: { inulin_type_fructans: 0.03 },
    defaultServings: [{ grams: 50 }, { grams: 100 }, { grams: 200 }]
  },
  garlic: {
    microbiomeSupport: [
      {
        microbe: 'Faecalibacterium',
        supportLevel: 'low',
        linkedNutrients: [],
        likelyFoods: ['garlic'],
        rationale: 'In vitro fermentation of cooked garlic. https://pubmed.ncbi.nlm.nih.gov/38380654/',
      },
    ],
    plantName: 'garlic',
    vegetableColor: 'white',
    sulfurRichVegetable: true,
    fiberByType: { fiber_fermentable: 12.5 },
    // Moshfegh et al. 1999, Table 1: raw garlic inulin-type fructans midpoint 9–16 g/100 g. FOS overlaps this amount; do not add it again. https://doi.org/10.1093/jn/129.7.1407S
    // This is the quantified fermentable fructan fraction, not all fermentable fibre.
    fiberSubtypeTotals: { inulin_type_fructans: 12.5 },
    defaultServings: [{ grams: 3 }, { grams: 6 }, { grams: 9 }]
  },
  onions: {
    microbiomeSupport: [
      {
        microbe: 'Bifidobacterium',
        supportLevel: 'low',
        linkedNutrients: [],
        likelyFoods: ['onions'],
        rationale: 'In vitro fermentation of cooked onions. https://pubmed.ncbi.nlm.nih.gov/38380654/',
      },
    ],
    plantName: 'onion',
    vegetableColor: 'white',
    sulfurRichVegetable: true,
    fiberByType: { fiber_fermentable: 1.97 },
    // Fructans, fresh-weight mean: https://doi.org/10.3389/fnut.2024.1446771, Table 1.
    // This is the quantified fermentable fructan fraction, not all fermentable fibre.
    fiberSubtypeTotals: { inulin_type_fructans: 1.97 },
    defaultServings: [{ grams: 25 }, { grams: 50 }, { grams: 100 }]
  },
  leeks: {
    plantName: 'leek',
    sulfurRichVegetable: true,
    fiberByType: { fiber_fermentable: 0.24 },
    // Fructans, fresh-weight mean: https://doi.org/10.3389/fnut.2024.1446771, Table 1.
    // This is the quantified fermentable fructan fraction, not all fermentable fibre.
    fiberSubtypeTotals: { inulin_type_fructans: 0.24 },
    defaultServings: [{ grams: 25 }, { grams: 50 }, { grams: 100 }]
  },
  brusselsSprouts: {
    plantName: 'brussels sprouts',
    vegetableColor: 'green',
    sulfurRichVegetable: true,
    fiberByType: { fiber_fermentable: 0.14 },
    // Kalala et al. 2017, Tables 1–2: 0.9 g/100 g dry matter × 15.2% DM = 0.1368 g/100 g fresh. https://doi.org/10.1080/09637486.2017.1412404
    // This is the quantified fermentable fructan fraction, not all fermentable fibre.
    fiberSubtypeTotals: { inulin_type_fructans: 0.14 },
    defaultServings: [{ grams: 50 }, { grams: 100 }, { grams: 200 }]
  },
  kale: {
    plantName: 'kale',
    vegetableColor: 'green',
    sulfurRichVegetable: true,
    fiberByType: { fiber_non_gel_forming: 2.5, fiber_fermentable: 0.9, fiber_gel_forming: 0.2 },
    fiberSubtypeTotals: {
      cellulose: 1.2,
      hemicellulose: 0.8,
      lignin: 0.5,
      pectin: 0.2,
      arabinoxylan: 0.2,
      beta_glucans: 0.05,
      resistant_starch: 0.03,
      fructooligosaccharides: 0.04,
      galactooligosaccharides: 0.02,
      pectic_oligosaccharides: 0.03,
      mucilage: 0.01,
      inulin: 0.05,
    },
    vitaminsByType: { vitamin_b7: 0.00002 },
    aminoAcidsByType: { glutamine: 330 },
    polyphenolByType: {
      polyphenols_total: 520,
      phenolic_acids: 120,
      chlorogenic_acids: 25,
      flavonoids_total: 330,
      flavonols: 130,
      quercetin: 25,
      catechins: 8,
      anthocyanins: 4,
      lignans: 2.3,
    },
    defaultServings: [{"grams":90,"labelKey":"halfCup"},{"grams":180,"labelKey":"oneCup"},{"grams":360,"labelKey":"twoCups"}]
  },
  chard: {
    plantName: 'chard',
    vegetableColor: 'green',
    fiberByType: { fiber_non_gel_forming: 1.1, fiber_fermentable: 0.4 },
    defaultServings: [{"grams":90,"labelKey":"halfCup"},{"grams":180,"labelKey":"oneCup"},{"grams":360,"labelKey":"twoCups"}]
  },
  pumpkinSeeds: {
    plantName: 'pumpkin',
    fiberByType: { fiber_non_gel_forming: 4.2, fiber_fermentable: 1.3 },
    defaultServings: [{"grams":30},{"grams":60},{"grams":90}]
  },
  almonds: {
    microbiomeSupport: [
      {
        microbe: 'Roseburia',
        supportLevel: 'medium',
        linkedNutrients: [],
        likelyFoods: ['almonds'],
        rationale: 'Human trial. Response varied by processing and was seen with chopped almonds. https://pubmed.ncbi.nlm.nih.gov/29373513/',
      },
    ],
    plantName: 'almond',
    fiberByType: { fiber_non_gel_forming: 8.7, fiber_fermentable: 2.9 },
    defaultServings: [{"grams":30},{"grams":60},{"grams":90}]
  },
  darkChocolate: {
    microbiomeSupport: [
      {
        microbe: 'Bifidobacterium',
        supportLevel: 'low',
        linkedNutrients: [],
        likelyFoods: ['darkChocolate'],
        rationale: 'Human study of a high-flavanol cocoa drink. Flavanol levels vary in chocolate. https://pubmed.ncbi.nlm.nih.gov/21068351/',
      },
      {
        microbe: 'Lactobacillus',
        supportLevel: 'low',
        linkedNutrients: [],
        likelyFoods: ['darkChocolate'],
        rationale: 'Human study of a high-flavanol cocoa drink. Flavanol levels vary in chocolate. https://pubmed.ncbi.nlm.nih.gov/21068351/',
      },
    ],
    plantName: 'cocoa',
    fiberByType: { fiber_non_gel_forming: 7.9, fiber_fermentable: 2.2 },
    polyphenolByType: { polyphenols_total: 1700, flavonoids_total: 1100, flavanols: 500 },
    defaultServings: [{"grams":30},{"grams":60},{"grams":90}]
  },
  blackBeans: {
    plantName: 'black bean',
    fiberByType: { fiber_fermentable: 4.8, fiber_non_gel_forming: 3 },
    defaultServings: [{"grams":85,"labelKey":"halfCup"},{"grams":170,"labelKey":"oneCup"},{"grams":340,"labelKey":"twoCups"}]
  },
  oysters: {
    defaultServings: [{"grams":50},{"grams":100},{"grams":200}]
  },
  beef: {
    // CoQ10 estimates come from the portions in the CoQ10 tip.
    vitaminLikeByType: { coq10: 3 * 100 / 120 },
    defaultServings: [{"grams":50},{"grams":100},{"grams":200}]
  },
  tomato: {
    plantName: 'tomato',
    vegetableColor: 'red',
    defaultServings: [{ grams: 50 }, { grams: 100 }, { grams: 200 }],
  },
  cookedTomato: {
    // USDA reports cooked tomato without specifying the cooking method.
    preparationAliases: ['boiled'],
    plantName: 'tomato',
    vegetableColor: 'red',
    defaultServings: [{ grams: 50 }, { grams: 100 }, { grams: 200 }],
  },
  corn: { defaultServings: [{ grams: 50 }, { grams: 100 }, { grams: 150 }] },
  cannedCorn: { defaultServings: [{ grams: 50 }, { grams: 100 }, { grams: 150 }] },
  chickpeas: {
    microbiomeSupport: [
      {
        microbe: 'Faecalibacterium',
        supportLevel: 'medium',
        linkedNutrients: [],
        likelyFoods: ['chickpeas'],
        rationale: 'Human chickpea feeding study found more F. prausnitzii than in controls. https://pubmed.ncbi.nlm.nih.gov/21831757/',
      },
    ],
    plantName: 'chickpea',
    // GI (glucose = 100): Cooked chickpeas; pooled mean, Table 1.
    // https://doi.org/10.2337/dc08-1239
    glycemicIndex: 28,
    fiberByType: { fiber_fermentable: 3.5 },
    defaultServings: [{"grams":82,"labelKey":"halfCup"},{"grams":164,"labelKey":"oneCup"},{"grams":328,"labelKey":"twoCups"}]
  },
  cashews: {
    plantName: 'cashew',
    fiberByType: { fiber_non_gel_forming: 2.2 },
    defaultServings: [{"grams":30},{"grams":60},{"grams":90}]
  },
  oatBran: {
    microbiomeSupport: [
      {
        microbe: 'Bifidobacterium',
        supportLevel: 'low',
        linkedNutrients: [],
        likelyFoods: ['oatBran'],
        rationale: 'In vitro fermentation of oat bran. Isolated beta-glucan did not reproduce the effect. https://pubmed.ncbi.nlm.nih.gov/30688188/',
      },
    ],
    plantName: 'oat',
    // Dry oat-bran reference: Kungsörnen product declaration, per 100 g.
    // https://www.kungsornen.se/produkter/havrekli-300g/
    // Product-specific baseline; prefer the actual package for other brands.
    calories: 350,
    protein: 18,
    carbohydrates: 41,
    fat: 8.5,
    fiber: 18,
    fiberByType: { fiber_total: 18, fiber_gel_forming: 6.5, fiber_fermentable: 6.5 },
    fiberSubtypeTotals: { beta_glucans: 6.5 },
    mineralsByType: { phosphorus: 720, magnesium: 240, iron: 7.5, zinc: 3.4 },
    vitaminsByType: { vitamin_b1: 0.84, vitamin_b3: 5.4 },
    defaultServings: [{ grams: 15 }, { grams: 30 }, { grams: 50 }],
  },
  oats: {
    microbiomeSupport: [
      {
        microbe: 'Akkermansia',
        supportLevel: 'medium',
        linkedNutrients: [],
        likelyFoods: ['oats'],
        rationale: 'Human trial of oats versus rice in adults with mildly elevated cholesterol. https://pubmed.ncbi.nlm.nih.gov/34956218/',
      },
      {
        microbe: 'Roseburia',
        supportLevel: 'medium',
        linkedNutrients: [],
        likelyFoods: ['oats'],
        rationale: 'Human trial of oats versus rice in adults with mildly elevated cholesterol. https://pubmed.ncbi.nlm.nih.gov/34956218/',
      },
    ],
    plantName: 'oat',
    // Estimated raw-oat beta-glucans: mean 4.40 g/100 g; varies by cultivar/product.
    // https://pmc.ncbi.nlm.nih.gov/articles/PMC8063794/
    fiberSubtypeTotals: { beta_glucans: 4.4 },
    fiberByType: { fiber_fermentable: 5.2, fiber_gel_forming: 4.2 },
    defaultServings: [{"grams":40,"labelKey":"halfCup"},{"grams":80,"labelKey":"oneCup"},{"grams":160,"labelKey":"twoCups"}]
  },
  soybeans: {
    microbiomeSupport: [
      {
        microbe: 'Bifidobacterium',
        supportLevel: 'low',
        linkedNutrients: [],
        likelyFoods: ['soybeans'],
        rationale: 'Human trial of isolated soybean oligosaccharides. Whole beans were not tested. https://pubmed.ncbi.nlm.nih.gov/15585783/',
      },
    ],
    plantName: 'soybean',
    // Cooked soybeans, 9.7 mg per 190 g. https://pmc.ncbi.nlm.nih.gov/articles/PMC3022763/#T0002
    spermidineMg: 5.1,
    // GI (glucose = 100): Cooked soya beans; pooled mean, Table 1.
    // https://doi.org/10.2337/dc08-1239
    glycemicIndex: 16,
    fiberByType: { fiber_fermentable: 2.4, fiber_non_gel_forming: 2.6, fiber_gel_forming: 1 },
    defaultServings: [{"grams":85,"labelKey":"halfCup"},{"grams":170,"labelKey":"oneCup"},{"grams":340,"labelKey":"twoCups"}]
  },
  chiaSeeds: {
    plantName: 'chia',
    fiberByType: { fiber_fermentable: 9.5, fiber_gel_forming: 14.5 },
    aminoAcidsByType: { glutamine: 3.5 },
    vitaminsByType: { vitamin_b5: 0.9, vitamin_b6: 0.47, vitamin_b7: 0.000007, vitamin_k: 0.0002 },
    polyphenolByType: {
      polyphenols_total: 1100,
      flavonoids_total: 220,
      flavonols: 42,
      flavanols: 31,
      phenolic_acids: 420,
      lignans: 150,
      catechins: 14,
    },
    defaultServings: [{"grams":12,"labelKey":"oneTablespoon"},{"grams":24,"labelKey":"twoTablespoons"},{"grams":48,"labelKey":"fourTablespoons"}]
  },
  greenBanana: {
    microbiomeSupport: [
      {
        microbe: 'Faecalibacterium',
        supportLevel: 'low',
        linkedNutrients: [],
        likelyFoods: ['greenBanana'],
        rationale: 'Green banana fibre powder produced transient changes. Whole bananas may differ. https://pubmed.ncbi.nlm.nih.gov/39246394/',
      },
      {
        microbe: 'Bifidobacterium',
        supportLevel: 'low',
        linkedNutrients: [],
        likelyFoods: ['greenBanana'],
        rationale: 'Green banana fibre powder produced transient changes. Whole bananas may differ. https://pubmed.ncbi.nlm.nih.gov/39246394/',
      },
      {
        microbe: 'Roseburia',
        supportLevel: 'low',
        linkedNutrients: [],
        likelyFoods: ['greenBanana'],
        rationale: 'Green banana fibre powder produced transient changes. Whole bananas may differ. https://pubmed.ncbi.nlm.nih.gov/39246394/',
      },
    ],
    preparation: 'raw',
    catalogTrackingCounts: { resistant_starch_meals: 1 },
    plantName: 'banana',
    calories: 90,
    protein: 1.1,
    carbohydrates: 23,
    fat: 0.3,
    fiber: 2.6,
    fiberByType: { fiber_total: 2.6, fiber_fermentable: 2.8 },
    mineralsByType: { potassium: 358, magnesium: 27 },
    // Estimated resistant starch: Unripe cooking-banana proxy; variety/ripeness varies.
    // Patterson et al. 2020: https://doi.org/10.1016/j.jand.2019.10.019
    fiberSubtypeTotals: { resistant_starch: 2.8 },
    defaultServings: [{"grams":50},{"grams":100},{"grams":200}],
  },
  chicoryRoot: {
    microbiomeSupport: [
      {
        microbe: 'Bifidobacterium',
        supportLevel: 'medium',
        linkedNutrients: [],
        likelyFoods: ['chicoryRoot'],
        rationale: 'Human intervention with dried chicory root. https://pubmed.ncbi.nlm.nih.gov/39295776/',
      },
    ],
    plantName: 'chicory',
    fiberByType: { fiber_fermentable: 3.1 },
    polyphenolByType: {
      polyphenols_total: 180,
      phenolic_acids: 130,
      chlorogenic_acids: 100,
    },
    defaultServings: [{"grams":50},{"grams":100},{"grams":200}]
  },
  cookedCooledPasta: {
    preparation: 'cooked_cooled',
    catalogTrackingCounts: { resistant_starch_meals: 1 },
    plantName: 'wheat',
    // GI (glucose = 100): Cooked white spaghetti proxy, Table 1; no numerical cooling reduction assumed. Not a chilled-pasta assay.
    // https://doi.org/10.2337/dc08-1239
    glycemicIndex: 49,
    glycemicIndexIsEstimate: true,
    // Approximate plain cooked-pasta composition per 100 g, used as a baseline.
    calories: 158,
    protein: 5.8,
    carbohydrates: 30.9,
    fat: 0.9,
    fiber: 1.8,
    fiberByType: { fiber_total: 1.8, fiber_fermentable: 1.0 },
    // Estimated resistant starch: Cooked/chilled pasta weighted mean.
    // Patterson et al. 2020: https://doi.org/10.1016/j.jand.2019.10.019
    fiberSubtypeTotals: { resistant_starch: 1.0 },
    defaultServings: [{ grams: 50 }, { grams: 100 }, { grams: 200 }],
  },
  cookedCooledJasmineRice: {
    preparation: 'cooked_cooled',
    catalogTrackingCounts: { resistant_starch_meals: 1 },
    plantName: 'rice',
    // GI (glucose = 100): Cooked SunRice Jasmine reference, Sydney GI service (2006); proxy for this chilled catalog entry. No cooling reduction assumed.
    // https://glycemicindex.com/gi-search/
    glycemicIndex: 89,
    glycemicIndexIsEstimate: true,
    // Matvaretabellen food 05.338, cooked jasmine rice, per 100 g:
    // https://www.matvaretabellen.no/en/rice-jasmin-cooked/
    // Cooked baseline, not a measured chilled profile. Sugar: 0.1 g/100 g.
    calories: 115,
    protein: 2.4,
    carbohydrates: 25.7,
    fat: 0.2,
    fiber: 0,
    fiberByType: { fiber_total: 0, fiber_fermentable: 0.74 },
    mineralsByType: { potassium: 10, magnesium: 3, phosphorus: 22, zinc: 0.5, copper: 0.04 },
    vitaminsByType: { vitamin_b1: 0.01, vitamin_b2: 0.01, vitamin_b3: 0.2, vitamin_b6: 0.13, vitamin_b9: 0.003 },
    // Estimated resistant starch: Chiu & Stewart 2013, Table 1: refrigerated rice-cooker jasmine.
    // https://doi.org/10.6133/apjcn.2013.22.3.08
    fiberSubtypeTotals: { resistant_starch: 0.74 },
    defaultServings: [{ grams: 50 }, { grams: 100 }, { grams: 200 }],
  },
  cookedCooledBasmatiRice: {
    preparation: 'cooked_cooled',
    catalogTrackingCounts: { resistant_starch_meals: 1 },
    plantName: 'rice',
    // GI (glucose = 100): Cooked SunRice basmati reference, Kataoka et al. (2013); proxy for this chilled catalog entry. No cooling reduction assumed.
    // https://glycemicindex.com/gi-search/
    glycemicIndex: 67,
    glycemicIndexIsEstimate: true,
    // Matvaretabellen food 05.337, cooked basmati rice, per 100 g:
    // https://www.matvaretabellen.no/en/rice-basmati-cooked/
    // Cooked baseline, not a measured chilled profile. Sugar: 0.1 g/100 g.
    calories: 115,
    protein: 3,
    carbohydrates: 25,
    fat: 0.3,
    fiber: 0.2,
    fiberByType: { fiber_total: 0.2, fiber_fermentable: 0.9 },
    mineralsByType: { calcium: 6, potassium: 14, magnesium: 9, phosphorus: 33, iron: 0.1, zinc: 0.5, selenium: 0.005, copper: 0.09 },
    vitaminsByType: { vitamin_b1: 0.02, vitamin_b2: 0.01, vitamin_b3: 0.3, vitamin_b6: 0.07, vitamin_b9: 0.002 },
    // Estimated resistant starch: Chilled white long-grain rice proxy, not a basmati-specific assay.
    // Patterson et al. 2020: https://doi.org/10.1016/j.jand.2019.10.019
    fiberSubtypeTotals: { resistant_starch: 0.9 },
    defaultServings: [{ grams: 50 }, { grams: 100 }, { grams: 200 }],
  },
  cookedCooledPotato: {
    microbiomeSupport: [
      {
        microbe: 'Ruminococcus',
        supportLevel: 'low',
        linkedNutrients: [],
        likelyFoods: ['cookedCooledPotato'],
        rationale: 'Indirect evidence from a resistant starch diet. The effect of cooled potatoes alone is uncertain. https://pubmed.ncbi.nlm.nih.gov/20686513/',
      },
    ],
    preparation: 'cooked_cooled',
    catalogTrackingCounts: { resistant_starch_meals: 1 },
    plantName: 'potato',
    vegetableColor: 'white',
    // GI (glucose = 100): Boiled-potato proxy, Table 1; no numerical cooling reduction assumed. Not a chilled-potato assay.
    // https://doi.org/10.2337/dc08-1239
    glycemicIndex: 78,
    glycemicIndexIsEstimate: true,
    // Boiled potato flesh baseline per 100 g (USDA SR Legacy NDB 11365), not rice.
    // Total fibre: https://www.nal.usda.gov/sites/default/files/page-files/Total_Dietary_Fiber.pdf
    // Cooling study: https://doi.org/10.1016/j.foodchem.2016.03.120
    calories: 87,
    protein: 1.9,
    carbohydrates: 20.1,
    fat: 0.1,
    fiber: 1.8,
    fiberByType: { fiber_total: 1.8, fiber_fermentable: 1.3 },
    mineralsByType: { potassium: 379, magnesium: 22 },
    // Estimated resistant starch: Cooked/chilled potato, unspecified variety weighted mean.
    // Patterson et al. 2020: https://doi.org/10.1016/j.jand.2019.10.019
    fiberSubtypeTotals: { resistant_starch: 1.3 },
    defaultServings: [{"grams":85,"labelKey":"halfCup"},{"grams":170,"labelKey":"oneCup"},{"grams":340,"labelKey":"twoCups"}],
  },
  psylliumHusk: {
    microbiomeSupport: [
      {
        microbe: 'Roseburia',
        supportLevel: 'medium',
        linkedNutrients: [],
        likelyFoods: ['psylliumHusk'],
        rationale: 'Increases were seen in participants with constipation. Healthy controls responded differently. https://pubmed.ncbi.nlm.nih.gov/30669509/',
      },
      {
        microbe: 'Faecalibacterium',
        supportLevel: 'medium',
        linkedNutrients: [],
        likelyFoods: ['psylliumHusk'],
        rationale: 'Increases were seen in participants with constipation. Healthy controls responded differently. https://pubmed.ncbi.nlm.nih.gov/30669509/',
      },
    ],
    plantName: 'psyllium',
    calories: 200,
    protein: 2,
    carbohydrates: 88,
    fat: 0.5,
    fiber: 80,
    fiberByType: { fiber_total: 80, fiber_fermentable: 24, fiber_gel_forming: 52 },
    // Estimated gel-forming psyllium fraction from the existing category estimate.
    // Not a separate assay or dry husk mass; do not add it to total fibre again.
    fiberSubtypeTotals: { psyllium: 52 },
    mineralsByType: { calcium: 80, iron: 4 },
    defaultServings: [{ grams: 2.5 }, { grams: 5 }, { grams: 10 }],
  },
  apples: {
    microbiomeSupport: [
      {
        microbe: 'Bifidobacterium',
        supportLevel: 'medium',
        linkedNutrients: [],
        likelyFoods: ['apples'],
        rationale: 'Small uncontrolled study of eight adults eating apples. https://pubmed.ncbi.nlm.nih.gov/20304079/',
      },
    ],
    catalogTrackingGrams: ['pectin_rich_fruit_grams'],
    plantName: 'apple',
    // GI (glucose = 100): Raw apple; pooled mean, Table 1.
    // https://doi.org/10.2337/dc08-1239
    glycemicIndex: 36,
    // Mean pectin per 100 g fresh fruit across 22 apple cultivars (Table 1).
    // https://doi.org/10.1007/s00217-017-2989-9
    fiberSubtypeTotals: { pectin: 1.19 },
    fiberByType: { fiber_fermentable: 1.19, fiber_gel_forming: 1.19 },
    polyphenolByType: {
      polyphenols_total: 170,
      phenolic_acids: 50,
      chlorogenic_acids: 40,
      flavonoids_total: 65,
      flavonols: 20,
      quercetin: 4,
    },
    defaultServings: [{"grams":50},{"grams":100},{"grams":200}]
  },
  okra: {
    plantName: 'okra',
    vegetableColor: 'green',
    fiberByType: { fiber_fermentable: 1.3, fiber_gel_forming: 1.2 },
    defaultServings: [{"grams":80,"labelKey":"halfCup"},{"grams":160,"labelKey":"oneCup"},{"grams":320,"labelKey":"twoCups"}]
  },
  beets: {
    plantName: 'beet',
    vegetableColor: 'purple',
    polyphenolByType: { polyphenols_total: 120, flavonoids_total: 40 },
    defaultServings: [{"grams":50},{"grams":100},{"grams":200}]
  },
  spinach: {
    plantName: 'spinach',
    vegetableColor: 'green',
    polyphenolByType: {
      polyphenols_total: 120,
      phenolic_acids: 30,
      chlorogenic_acids: 8,
      flavonoids_total: 60,
      flavonols: 35,
      quercetin: 2,
    },
    defaultServings: [{"grams":90,"labelKey":"halfCup"},{"grams":180,"labelKey":"oneCup"},{"grams":360,"labelKey":"twoCups"}]
  },
  boiledSpinach: {
    plantName: 'spinach',
    vegetableColor: 'green',
    vitaminLikeByType: { coq10: 2 * 100 / 180 },
    defaultServings: [{ grams: 90, labelKey: 'halfCup' }, { grams: 180, labelKey: 'oneCup' }, { grams: 360, labelKey: 'twoCups' }],
  },
  eggs: {
    aminoAcidsByType: { glutamine: 1800 },
    vitaminsByType: { vitamin_b7: 0.00002 },
    mineralsByType: { iodine: 0.024 },
    defaultServings: [
      { grams: 50, labelKey: 'oneEgg' },
      { grams: 100, labelKey: 'twoEggs' },
      { grams: 150, labelKey: 'threeEggs' },
    ]
  },
  broccoli: {
    microbiomeSupport: [
      {
        microbe: 'Bifidobacterium',
        supportLevel: 'low',
        linkedNutrients: [],
        likelyFoods: ['broccoli'],
        rationale: 'Simulated gut fermentation with broccoli extract at high concentration. https://pubmed.ncbi.nlm.nih.gov/36530270/',
      },
    ],
    plantName: 'broccoli',
    vegetableColor: 'green',
    sulfurRichVegetable: true,
    fiberByType: { fiber_non_gel_forming: 1.5, fiber_fermentable: 0.8, fiber_gel_forming: 0.3 },
    fiberSubtypeTotals: {
      cellulose: 0.8,
      hemicellulose: 0.45,
      lignin: 0.2,
      arabinoxylan: 0.05,
      pectin: 0.2,
      beta_glucans: 0.05,
      resistant_starch: 0.08,
      fructooligosaccharides: 0.04,
      galactooligosaccharides: 0.03,
      pectic_oligosaccharides: 0.02,
      mucilage: 0.03,
      inulin: 0.05,
    },
    vitaminsByType: { vitamin_b7: 0.000004 },
    aminoAcidsByType: { glutamine: 450 },
    polyphenolByType: {
      polyphenols_total: 180,
      phenolic_acids: 45,
      chlorogenic_acids: 6,
      flavonoids_total: 90,
      flavonols: 45,
      quercetin: 3,
      catechins: 6,
      flavanols: 8,
      anthocyanins: 1,
      lignans: 0.8,
    },
    defaultServings: [{"grams":78,"labelKey":"halfCup"},{"grams":156,"labelKey":"oneCup"},{"grams":312,"labelKey":"twoCups"}]
  },
  boiledBroccoli: {
    // The tip's steamed-broccoli estimate is used for cooked broccoli.
    vitaminLikeByType: { coq10: 1 * 100 / 150 },
    plantName: 'broccoli',
    vegetableColor: 'green',
    sulfurRichVegetable: true,
    defaultServings: [{ grams: 50 }, { grams: 100 }, { grams: 200 }],
  },
  salmon: {
    catalogTrackingCounts: { fish_meals: 1, fatty_fish_meals: 1 },
    aminoAcidsByType: { glutamine: 2800 },
    mineralsByType: { iodine: 0.03 },
    vitaminsByType: { vitamin_b7: 0.000005 },
    polyphenolByType: {
      polyphenols_total: 0,
      flavonoids_total: 0,
    },
    defaultServings: [{"grams":50},{"grams":100},{"grams":200}]
  },
  avocado: {
    microbiomeSupport: [
      {
        microbe: 'Faecalibacterium',
        supportLevel: 'medium',
        linkedNutrients: [],
        likelyFoods: ['avocado'],
        rationale: 'Human avocado trial in adults with overweight or obesity. https://pubmed.ncbi.nlm.nih.gov/32805028/',
      },
    ],
    plantName: 'avocado',
    vegetableColor: 'green',
    fiberByType: { fiber_non_gel_forming: 4.2, fiber_fermentable: 1.6 },
    defaultServings: [
      { grams: 75, labelKey: 'halfAvocado' },
      { grams: 150, labelKey: 'oneAvocado' },
      { grams: 300, labelKey: 'twoAvocados' },
    ]
  },
  redBellPepper: {
    plantName: 'bell pepper',
    vegetableColor: 'red',
    fiberByType: { fiber_non_gel_forming: 1.3, fiber_fermentable: 0.6 },
    fiberSubtypeTotals: {
      cellulose: 0.7,
      hemicellulose: 0.4,
      lignin: 0.15,
      arabinoxylan: 0.05,
      pectin: 0.3,
      beta_glucans: 0.02,
      resistant_starch: 0.03,
      fructooligosaccharides: 0.02,
      galactooligosaccharides: 0.01,
      pectic_oligosaccharides: 0.03,
      mucilage: 0.02,
      inulin: 0.02,
    },
    vitaminsByType: { vitamin_b7: 0.000002 },
    aminoAcidsByType: { glutamine: 100 },
    polyphenolByType: {
      polyphenols_total: 180,
      flavonoids_total: 85,
      flavonols: 24,
      quercetin: 2,
      flavanols: 12,
      catechins: 6,
      anthocyanins: 2,
    },
    defaultServings: [{"grams":60,"labelKey":"halfBellPepper"},{"grams":120,"labelKey":"oneBellPepper"},{"grams":240,"labelKey":"twoBellPeppers"}]
  },
  greenBellPepper: {
    plantName: 'bell pepper',
    vegetableColor: 'green',
    defaultServings: [{ grams: 50 }, { grams: 100 }, { grams: 150 }],
  },
  yellowBellPepper: {
    plantName: 'bell pepper',
    vegetableColor: 'yellow',
    defaultServings: [{ grams: 50 }, { grams: 100 }, { grams: 150 }],
  },
  gooseberries: {
    catalogTrackingGrams: ['pectin_rich_fruit_grams'],
    plantName: 'gooseberry',
    // Conservative estimate at the lower end of the reported 1–3% range by weight.
    // https://www.apni.net/wp-content/uploads/2020/05/IPNI-FOPS-2017-Proceedings.pdf#page=399
    fiberSubtypeTotals: { pectin: 1 },
    fiberByType: { fiber_fermentable: 1, fiber_gel_forming: 1 },
    defaultServings: [{ grams: 50 }, { grams: 100 }, { grams: 150 }],
  },
  blackCurrants: {
    microbiomeSupport: [
      {
        microbe: 'Bifidobacterium',
        supportLevel: 'low',
        linkedNutrients: [],
        likelyFoods: ['blackCurrants'],
        rationale: 'Human study of blackcurrant products containing extracts. Whole berries may differ. https://pubmed.ncbi.nlm.nih.gov/23674271/',
      },
      {
        microbe: 'Lactobacillus',
        supportLevel: 'low',
        linkedNutrients: [],
        likelyFoods: ['blackCurrants'],
        rationale: 'Human study of blackcurrant products containing extracts. Whole berries may differ. https://pubmed.ncbi.nlm.nih.gov/23674271/',
      },
    ],
    catalogTrackingGrams: ['pectin_rich_fruit_grams'],
    plantName: 'black currant',
    vegetableColor: 'purple',
    fiber: 4.3,
    fiberByType: { fiber_total: 4.3, fiber_fermentable: 2.1, fiber_gel_forming: 1.5 },
    fiberSubtypeTotals: {
      pectin: 1.5,
      cellulose: 1.2,
      hemicellulose: 0.8,
      resistant_starch: 0.4,
      inulin: 0.4,
    },
    vitaminsByType: { vitamin_k: 19, vitamin_b9: 0.022 },
    aminoAcidsByType: { leucine: 90, valine: 80, lysine: 80 },
    polyphenolByType: {
      polyphenols_total: 680,
      anthocyanins: 350,
      flavonoids_total: 280,
      flavonols: 60,
      catechins: 25,
    },
    defaultServings: [{"grams":85,"labelKey":"halfCup"},{"grams":170,"labelKey":"oneCup"},{"grams":340,"labelKey":"twoCups"}]
  },
  brazilNuts: {
    plantName: 'brazil nut',
    fiberByType: { fiber_non_gel_forming: 5.4, fiber_fermentable: 1.5 },
    fiberSubtypeTotals: {
      cellulose: 2.8,
      hemicellulose: 1.6,
      lignin: 1,
      arabinoxylan: 0.35,
      pectin: 0.4,
      beta_glucans: 0.05,
      resistant_starch: 0.2,
      fructooligosaccharides: 0.08,
      galactooligosaccharides: 0.07,
      pectic_oligosaccharides: 0.12,
      mucilage: 0.05,
      inulin: 0.09,
    },
    vitaminsByType: { vitamin_b7: 0.000004 },
    polyphenolByType: {
      polyphenols_total: 420,
      flavonoids_total: 105,
      flavonols: 22,
      quercetin: 1,
      flavanols: 18,
      catechins: 9,
      ellagitannins: 12,
    },
    defaultServings: [
      { grams: 5, labelKey: 'oneBrazilNut' },
      { grams: 10, labelKey: 'twoBrazilNuts' },
    ]
  },
  canTuna: {
    catalogTrackingCounts: { fish_meals: 1 },
    aminoAcidsByType: { glutamine: 3800 },
    mineralsByType: { iodine: 0.02 },
    defaultServings: [{"grams":50},{"grams":100},{"grams":200}]
  },
  chickenBreast: {
    aminoAcidsByType: { glutamine: 4700 },
    mineralsByType: { iodine: 0.004 },
    vitaminsByType: { vitamin_b7: 0.000004 },
    defaultServings: [{"grams":50},{"grams":100},{"grams":200}]
  },
  orange: {
    microbiomeSupport: [
      {
        microbe: 'Bifidobacterium',
        supportLevel: 'low',
        linkedNutrients: [],
        likelyFoods: ['orange'],
        rationale: 'Human trial using orange juice. Whole oranges were not tested. https://pubmed.ncbi.nlm.nih.gov/30638420/',
      },
      {
        microbe: 'Lactobacillus',
        supportLevel: 'low',
        linkedNutrients: [],
        likelyFoods: ['orange'],
        rationale: 'Human trial using orange juice. Whole oranges were not tested. https://pubmed.ncbi.nlm.nih.gov/30638420/',
      },
    ],
    catalogTrackingGrams: ['pectin_rich_fruit_grams'],
    plantName: 'orange',
    vegetableColor: 'orange',
    // GI (glucose = 100): Raw orange; pooled mean, Table 1.
    // https://doi.org/10.2337/dc08-1239
    glycemicIndex: 43,
    fiberByType: { fiber_fermentable: 1.2, fiber_gel_forming: 0.8 },
    fiberSubtypeTotals: {
      pectin: 0.9,
      cellulose: 0.8,
      hemicellulose: 0.4,
      resistant_starch: 0.1,
      mucilage: 0.2,
    },
    polyphenolByType: { polyphenols_total: 140, flavonoids_total: 90, flavanols: 35 },
    defaultServings: [
      { grams: 65, labelKey: 'halfOrange' },
      { grams: 130, labelKey: 'oneOrange' },
      { grams: 260, labelKey: 'twoOranges' },
    ]
  },
  coconutOil: {
    microbiomeSupport: [
      {
        microbe: 'Lactobacillus',
        supportLevel: 'low',
        linkedNutrients: [],
        likelyFoods: ['coconutOil'],
        rationale: 'Rat study of virgin coconut oil. Human effects are uncertain. https://pubmed.ncbi.nlm.nih.gov/30168039/',
      },
      {
        microbe: 'Bifidobacterium',
        supportLevel: 'low',
        linkedNutrients: [],
        likelyFoods: ['coconutOil'],
        rationale: 'Rat study of virgin coconut oil. Human effects are uncertain. https://pubmed.ncbi.nlm.nih.gov/30168039/',
      },
    ],
    defaultServings: [{"grams":30},{"grams":60},{"grams":90}]
  },
  coconutWater: {
    plantName: 'coconut',
    fiberByType: { fiber_gel_forming: 0.1, fiber_non_gel_forming: 0.5, fiber_fermentable: 0.4 },
    fiberSubtypeTotals: {
      beta_glucans: 0.01,
      pectin: 0.04,
      psyllium: 0,
      mucilage: 0.05,
      cellulose: 0.25,
      hemicellulose: 0.15,
      lignin: 0.05,
      arabinoxylan: 0.05,
      resistant_starch: 0.03,
      inulin: 0.07,
      fructooligosaccharides: 0.03,
      galactooligosaccharides: 0.02,
      pectic_oligosaccharides: 0.05,
    },
    vitaminsByType: { vitamin_b7: 0.000001 },
    aminoAcidsByType: { glutamine: 9 },
    polyphenolByType: {
      polyphenols_total: 28,
      flavonoids_total: 10,
      flavonols: 3,
      quercetin: 0.2,
      flavanols: 2,
      catechins: 1,
    },
    defaultServings: [{"grams":120,"labelKey":"halfCup"},{"grams":240,"labelKey":"oneCup"},{"grams":480,"labelKey":"twoCups"}]
  },
  cod: {
    catalogTrackingCounts: { fish_meals: 1 },
    aminoAcidsByType: { glutamine: 2600 },
    mineralsByType: { iodine: 0.11 },
    defaultServings: [{"grams":50},{"grams":100},{"grams":200}]
  },
  beefShank: {
    aminoAcidsByType: { glutamine: 2400 },
    defaultServings: [{"grams":50},{"grams":100},{"grams":200}]
  },
  cottageCheese: {
    aminoAcidsByType: { glutamine: 2100 },
    mineralsByType: { iodine: 0.011 },
    defaultServings: [{"grams":50},{"grams":100},{"grams":200}]
  },
  cucumber: {
    plantName: 'cucumber',
    vegetableColor: 'green',
    fiberByType: { fiber_non_gel_forming: 0.3, fiber_fermentable: 0.2 },
    aminoAcidsByType: { citrulline: 25 },
    defaultServings: [{ grams: 50 }, { grams: 100 }, { grams: 200 }]
  },
  extraVirginOliveOil: {
    calories: 884,
    protein: 0,
    carbohydrates: 0,
    fat: 100,
    fiber: 0,
    polyphenolByType: {
      polyphenols_total: 150,
      phenolic_acids: 40,
      flavonoids_total: 10,
      flavonols: 5,
    },
    vitaminsByType: {
      vitamin_e: 14,
      vitamin_k: 0.0601,
    },
    defaultServings: [{ grams: 7 }, { grams: 14 }, { grams: 28 }],
  },
  greekYogurt: {
    preparation: 'fermented',
    aminoAcidsByType: {
      leucine: 950,
      isoleucine: 530,
      valine: 620,
      lysine: 800,
      methionine: 210,
      threonine: 400,
      tryptophan: 100,
      histidine: 260,
      phenylalanine: 490,
      tyrosine: 500,
      glutamine: 1700,
      proline: 850,
      glycine: 200,
    },
    mineralsByType: { iodine: 0.02 },
    defaultServings: [{"grams":50},{"grams":100},{"grams":200}]
  },
  iodizedSeaSalt: {
    calories: 0,
    protein: 0,
    carbohydrates: 0,
    fat: 0,
    fiber: 0,
    mineralsByType: {
      iodine: 0.077,
      sodium: 38758,
      magnesium: 1,
      calcium: 24,
      potassium: 8,
    },
    defaultServings: [{ grams: 3 }, { grams: 6 }, { grams: 12 }],
  },
  kefir: {
    microbiomeSupport: [
      {
        microbe: 'Bifidobacterium',
        supportLevel: 'medium',
        linkedNutrients: [],
        likelyFoods: ['kefir'],
        rationale: 'Three of four human studies in this review reported an increase. https://pubmed.ncbi.nlm.nih.gov/42036973/',
      },
      {
        microbe: 'Lactobacillus',
        supportLevel: 'medium',
        linkedNutrients: [],
        likelyFoods: ['kefir'],
        rationale: 'Changes in faecal lactobacilli in a kefir trial in patients with inflammatory bowel disease. https://pubmed.ncbi.nlm.nih.gov/30662004/',
      },
    ],
    preparation: 'fermented',
    calories: 61,
    protein: 3.5,
    carbohydrates: 4.5,
    fat: 3.3,
    fiber: 0,
    aminoAcidsByType: {
      leucine: 340,
      isoleucine: 190,
      valine: 220,
      lysine: 270,
      methionine: 80,
      threonine: 160,
      phenylalanine: 180,
      tryptophan: 50,
      histidine: 100,
      arginine: 120,
      tyrosine: 170,
      glutamine: 850,
      proline: 400,
      glycine: 80,
    },
    mineralsByType: {
      calcium: 120,
      phosphorus: 95,
      potassium: 150,
      sodium: 55,
      magnesium: 12,
      zinc: 0.45,
      selenium: 0.003,
      iodine: 0.014,
    },
    vitaminsByType: {
      vitamin_a: 0.027,
      vitamin_d: 0.000001,
      vitamin_b1: 0.04,
      vitamin_b2: 0.17,
      vitamin_b3: 0.1,
      vitamin_b5: 0.35,
      vitamin_b6: 0.05,
      vitamin_b9: 0.013,
      vitamin_b12: 0.0004,
    },
    polyphenolByType: {
      polyphenols_total: 9,
      flavonoids_total: 2,
    },
    defaultServings: [{"grams":120,"labelKey":"halfCup"},{"grams":240,"labelKey":"oneCup"},{"grams":480,"labelKey":"twoCups"}],
  },
  kimchi: {
    microbiomeSupport: [
      {
        microbe: 'Bifidobacterium',
        supportLevel: 'low',
        linkedNutrients: [],
        likelyFoods: ['kimchi'],
        rationale: 'B. adolescentis increased in the functional kimchi group only. Results may differ for standard kimchi. https://pubmed.ncbi.nlm.nih.gov/35721806/',
      },
    ],
    preparation: 'fermented',
    fiberByType: { fiber_fermentable: 0.8, fiber_non_gel_forming: 0.6 },
    fiberSubtypeTotals: {
      cellulose: 0.35,
      hemicellulose: 0.25,
      lignin: 0.1,
      pectin: 0.45,
      arabinoxylan: 0.08,
      beta_glucans: 0.03,
      resistant_starch: 0.02,
      inulin: 0.08,
      fructooligosaccharides: 0.05,
      galactooligosaccharides: 0.04,
      pectic_oligosaccharides: 0.06,
      mucilage: 0.03,
    },
    vitaminsByType: { vitamin_b5: 0.1, vitamin_b7: 0.000001 },
    mineralsByType: { manganese: 0.08, iodine: 0.001 },
    aminoAcidsByType: {
      leucine: 80,
      isoleucine: 50,
      valine: 60,
      lysine: 70,
      methionine: 10,
      threonine: 40,
      phenylalanine: 40,
      tryptophan: 10,
      histidine: 20,
      arginine: 80,
      cysteine: 10,
      glutamine: 180,
      glycine: 40,
      proline: 40,
      tyrosine: 30,
    },
    polyphenolByType: {
      polyphenols_total: 85,
      flavonoids_total: 35,
      flavonols: 12,
      quercetin: 2,
      flavanols: 6,
      catechins: 3,
      phenolic_acids: 28,
    },
    defaultServings: [{"grams":50},{"grams":100},{"grams":200}]
  },
  kiwi: {
    microbiomeSupport: [
      {
        microbe: 'Bifidobacterium',
        supportLevel: 'medium',
        linkedNutrients: [],
        likelyFoods: ['kiwi'],
        rationale: 'Small kiwifruit intervention with substantial individual variation. https://pubmed.ncbi.nlm.nih.gov/23990838/',
      },
      {
        microbe: 'Lactobacillus',
        supportLevel: 'medium',
        linkedNutrients: [],
        likelyFoods: ['kiwi'],
        rationale: 'Small kiwifruit intervention with substantial individual variation. https://pubmed.ncbi.nlm.nih.gov/23990838/',
      },
    ],
    catalogTrackingGrams: ['pectin_rich_fruit_grams'],
    plantName: 'kiwi',
    vegetableColor: 'green',
    // GI (glucose = 100): Green kiwifruit reference (Zespri Green); other varieties may differ.
    // https://www.nzkgi.org.nz/wp-content/uploads/2016/12/2017-Kiwifruit-Book-Web-version.pdf
    glycemicIndex: 39,
    fiberByType: { fiber_fermentable: 1.4, fiber_gel_forming: 0.9, fiber_non_gel_forming: 0.5 },
    fiberSubtypeTotals: {
      pectin: 0.95,
      cellulose: 0.8,
      hemicellulose: 0.45,
      resistant_starch: 0.2,
      inulin: 0.18,
      fructooligosaccharides: 0.05,
      galactooligosaccharides: 0.03,
      pectic_oligosaccharides: 0.06,
      mucilage: 0.04,
      arabinoxylan: 0.08,
      beta_glucans: 0.02,
      lignin: 0.14,
    },
    vitaminsByType: { vitamin_b7: 0.000002 },
    aminoAcidsByType: { glutamine: 130 },
    polyphenolByType: {
      polyphenols_total: 120,
      flavonoids_total: 38,
      flavonols: 12,
      quercetin: 1,
      flavanols: 8,
      catechins: 4,
      phenolic_acids: 24,
    },
    defaultServings: [{"grams":38,"labelKey":"halfKiwi"},{"grams":76,"labelKey":"oneKiwi"},{"grams":152,"labelKey":"twoKiwis"}]
  },
  chanterelles: {
    // Fresh chanterelles, 74.5 mg/kg. https://doi.org/10.1007/s00217-009-1148-3
    spermidineMg: 7.45,
    // Fresh chanterelles, 0.06 mg/kg (Ey et al.). https://doi.org/10.1021/jf071328f
    ergothioneineMg: 0.006,
    fiberByType: { fiber_non_gel_forming: 2.2, fiber_fermentable: 1.2 },
    fiberSubtypeTotals: {
      // Sari et al. (2017), Table 1, cap: 23.586 g/100 g dry weight; 91.491% water.
      // https://prod-media.megazyme.com/media/pdf/25/07/d6/screening-of-beta-glucan-contents-in-commercially-cultivated-and-wild-sari-et-al-2017.pdf
      mushroom_beta_glucans: 2.01,
      cellulose: 1,
      hemicellulose: 0.8,
    },
    vitaminsByType: { vitamin_c: 0.001 },
    polyphenolByType: {
      phenolic_acids: 12,
      flavonoids_total: 4,
    },
    defaultServings: [{"grams":50},{"grams":100},{"grams":200}]
  },
  liver: {
    // Midpoint of the tip's 10–15 mg per 85 g.
    vitaminLikeByType: { coq10: 12.5 * 100 / 85 },
    aminoAcidsByType: { glutamine: 2700 },
    defaultServings: [{"grams":50},{"grams":100},{"grams":200}]
  },
  pomegranate: {
    plantName: 'pomegranate',
    vegetableColor: 'red',
    fiberByType: { fiber_fermentable: 1.4, fiber_non_gel_forming: 2.2 },
    polyphenolByType: {
      polyphenols_total: 500,
      ellagitannins: 236,
      flavonoids_total: 150,
      phenolic_acids: 50,
    },
    microbiomeSupport: [
      {
        microbe: 'Roseburia',
        supportLevel: 'low',
        linkedNutrients: ['polyphenols_total'],
        likelyFoods: ['pomegranate'],
        rationale: 'Relative abundance of R. faecis and R. inulinivorans increased in a human trial of pomegranate extract. Effects of whole arils are uncertain. https://pubmed.ncbi.nlm.nih.gov/38201042/',
      },
      {
        microbe: 'Coprococcus',
        supportLevel: 'low',
        linkedNutrients: ['polyphenols_total'],
        likelyFoods: ['pomegranate'],
        rationale: 'Relative abundance of C. eutectus increased in a human trial of pomegranate extract. Effects of whole arils are uncertain. https://pubmed.ncbi.nlm.nih.gov/38201042/',
      },
      {
        microbe: 'Gordonibacter',
        supportLevel: 'low',
        linkedNutrients: ['ellagitannins'],
        likelyFoods: ['pomegranate'],
        rationale: 'Gordonibacter increased in a human trial using pomegranate extract. The effect of whole arils is uncertain. https://pubmed.ncbi.nlm.nih.gov/27879044/',
      },
      {
        microbe: 'Akkermansia',
        supportLevel: 'low',
        linkedNutrients: ['ellagitannins'],
        likelyFoods: ['pomegranate'],
        rationale: 'Preclinical evidence for pomegranate ellagitannins. https://pubmed.ncbi.nlm.nih.gov/27940244/',
      },
      {
        microbe: 'Bifidobacterium',
        supportLevel: 'low',
        linkedNutrients: ['polyphenols_total'],
        likelyFoods: ['pomegranate'],
        rationale: 'In vitro evidence from pomegranate juice and extract. https://pubmed.ncbi.nlm.nih.gov/26051169/',
      },
      {
        microbe: 'Lactobacillus',
        supportLevel: 'low',
        linkedNutrients: ['polyphenols_total'],
        likelyFoods: ['pomegranate'],
        rationale: 'In vitro evidence from pomegranate juice and extract. https://pubmed.ncbi.nlm.nih.gov/26051169/',
      },
    ],
    defaultServings: [{"grams":50},{"grams":100},{"grams":200}]
  },
  potatoes: {
    microbiomeSupport: [
      {
        microbe: 'Roseburia',
        supportLevel: 'medium',
        linkedNutrients: [],
        likelyFoods: ['potatoes'],
        rationale: 'A daily potato side dish increased the relative abundance of R. faecis. https://pubmed.ncbi.nlm.nih.gov/35277080/',
      },
    ],
    plantName: 'potato',
    vegetableColor: 'white',
    fiberByType: { fiber_fermentable: 0.8, fiber_non_gel_forming: 1.1, fiber_gel_forming: 0.3 },
    fiberSubtypeTotals: {
      resistant_starch: 0.35,
      pectin: 0.25,
      cellulose: 0.55,
      hemicellulose: 0.4,
      lignin: 0.15,
      arabinoxylan: 0.08,
      fructooligosaccharides: 0.05,
      galactooligosaccharides: 0.03,
      pectic_oligosaccharides: 0.04,
      mucilage: 0.03,
      inulin: 0.02,
      beta_glucans: 0.01,
    },
    vitaminsByType: { vitamin_b7: 0.000001 },
    aminoAcidsByType: { glutamine: 350 },
    polyphenolByType: {
      polyphenols_total: 65,
      flavonoids_total: 18,
      flavonols: 5,
      phenolic_acids: 22,
      chlorogenic_acids: 15,
      catechins: 2,
    },
    defaultServings: [{"grams":150},{"grams":300},{"grams":450}]
  },
  blueberries: {
    plantName: 'blueberry',
    catalogTrackingGrams: ['blueberry_grams'],
    // Total pectin ~2.2 g/kg fresh fruit in three highbush cultivars.
    // https://checks.eurekamag.com/research/030/663/030663699.php
    // Both functional categories estimate the same pectin, not additional fiber.
    fiberSubtypeTotals: { pectin: 0.22 },
    fiberByType: { fiber_gel_forming: 0.22, fiber_fermentable: 0.22 },
    // Highbush blueberries (Vaccinium corymbosum), estimates per 100 g fresh fruit.
    // Overlapping groups from different samples and assays; do not sum them.
    polyphenolByType: {
      // Rounded midpoint of 226–381 mg GAE/100 g, Fig. 2.
      // https://llufb.llu.lv/conference/agrvestis/content/n12/Latvia-Agronomijas-Vestis-12-2009-53-59.pdf
      polyphenols_total: 300,
      // Mean of 26 cultivars. https://pmc.ncbi.nlm.nih.gov/articles/PMC12469497/
      anthocyanins: 144.25,
      // Approximate blueberry bar, Fig. 5. https://www.arktisetaromit.fi/binary/file/-/id/19/fid/2755/
      flavonols: 12.5,
      quercetin: 10,
      // Moze et al. (2011), V. corymbosum. https://pubmed.ncbi.nlm.nih.gov/21574578/
      chlorogenic_acids: 70,
    },
    // Human pilot, mixed V. corymbosum and V. virgatum powder. Association only.
    // https://pmc.ncbi.nlm.nih.gov/articles/PMC7551244/ (Figure 3, discussion)
    microbiomeSupport: [
      {
        microbe: 'Faecalibacterium',
        supportLevel: 'medium',
        linkedNutrients: [],
        likelyFoods: ['blueberries'],
        rationale: 'Enriched in a small human pilot using a blueberry blend. The contribution of highbush blueberries alone is uncertain. https://pmc.ncbi.nlm.nih.gov/articles/PMC7551244/',
      },
      {
        microbe: 'Bifidobacterium',
        supportLevel: 'low',
        linkedNutrients: [],
        likelyFoods: ['blueberries'],
        rationale: 'Human trial with wild lowbush V. angustifolium, not the highbush species in this entry. https://pubmed.ncbi.nlm.nih.gov/22060186/',
      },
      {
        microbe: 'Akkermansia',
        supportLevel: 'low',
        linkedNutrients: [],
        likelyFoods: ['blueberries'],
        rationale: 'In vitro blueberry fermentation studies, not an established human dietary effect. https://pmc.ncbi.nlm.nih.gov/articles/PMC12046616/',
      },
    ],
    defaultServings: [{ grams: 75 }, { grams: 100 }, { grams: 150 }],
  },
  bilberries: {
    microbiomeSupport: [
      {
        microbe: 'Akkermansia',
        supportLevel: 'low',
        linkedNutrients: [],
        likelyFoods: ['bilberries'],
        rationale: 'Mouse study of bilberry anthocyanins. Effects of whole V. myrtillus in humans are uncertain. https://pubmed.ncbi.nlm.nih.gov/33114130/',
      },
    ],
    // Vaccinium myrtillus, raw. Livsmedelsverket #555, per 100 g edible berries.
    // https://matdata.se/sv/livsmedel/blabar-555/
    preparation: 'raw',
    plantName: 'bilberry',
    catalogTrackingGrams: ['blueberry_grams'],
    calories: 53,
    protein: 0.7,
    fat: 0.8,
    carbohydrates: 9.1,
    sugarsGrams: 6.4,
    fiber: 3.1,
    // Table 1, g/100 g fresh bilberry. Pectic acid and protopectin reported separately.
    // https://doiserbia.nb.rs/ft.aspx?id=1450-71881243093S
    // Category estimates cover only the listed subtypes; pectin belongs to both.
    fiberSubtypeTotals: { pectin: 0.1, cellulose: 0.91 },
    fiberByType: { fiber_total: 3.1, fiber_gel_forming: 0.1, fiber_fermentable: 0.1, fiber_non_gel_forming: 0.91 },
    // Livsmedelsverket #555 as above. All values in mg, including A, folate and iodine.
    addedSugarGrams: 0,
    vitaminsByType: {
      vitamin_a: 0.0085,
      vitamin_c: 8.1,
      vitamin_d: 0,
      vitamin_e: 0.1,
      vitamin_b1: 0.04,
      vitamin_b2: 0.07,
      vitamin_b3: 0.3,
      vitamin_b6: 0.06,
      vitamin_b9: 0.0102,
      vitamin_b12: 0,
    },
    mineralsByType: {
      calcium: 23,
      phosphorus: 20,
      potassium: 86,
      magnesium: 9,
      sodium: 3,
      iron: 0.6,
      zinc: 0.2,
      selenium: 0,
      iodine: 0.002,
      // Raw V. myrtillus, Norwegian food composition table.
      // https://www.matvaretabellen.no/blabaer-ra/
      copper: 0.11,
    },
    // Approximate mg/100 g fresh bilberries, Arctic Flavours figures 4–5.
    // https://www.arktisetaromit.fi/binary/file/-/id/19/fid/2755/
    // Groups overlap. Flavonoids estimated as total minus phenolic acids.
    polyphenolByType: {
      polyphenols_total: 765,
      flavonoids_total: 720,
      anthocyanins: 565,
      flavonols: 11.5,
      quercetin: 8,
      phenolic_acids: 45,
      // Chlorogenic acid, Slovenian V. myrtillus (Moze et al., 2011).
      // https://pubmed.ncbi.nlm.nih.gov/21574578/
      chlorogenic_acids: 23.1,
    },
    defaultServings: [{ grams: 75 }, { grams: 100 }, { grams: 150 }],
  },
  raspberries: {
    microbiomeSupport: [
      {
        microbe: 'Akkermansia',
        supportLevel: 'low',
        linkedNutrients: [],
        likelyFoods: ['raspberries'],
        rationale: 'Preliminary human findings reported in a conference abstract. https://doi.org/10.1096/fasebj.31.1_supplement.965.29',
      },
    ],
    catalogTrackingGrams: ['pectin_rich_fruit_grams'],
    plantName: 'raspberry',
    vegetableColor: 'red',
    fiberByType: { fiber_fermentable: 2.3, fiber_gel_forming: 1.7 },
    fiberSubtypeTotals: {
      pectin: 1.7,
      cellulose: 1.2,
      hemicellulose: 0.9,
      resistant_starch: 0.3,
      arabinoxylan: 0.2,
      fructooligosaccharides: 0.1,
      galactooligosaccharides: 0.1,
      pectic_oligosaccharides: 0.2,
      lignin: 0.2,
    },
    vitaminsByType: { vitamin_b7: 0.000002 },
    aminoAcidsByType: { leucine: 80, isoleucine: 50, valine: 60, lysine: 60, threonine: 50, phenylalanine: 50, tryptophan: 10, histidine: 20, arginine: 70, glutamine: 110, glycine: 40, proline: 40, tyrosine: 30 },
    polyphenolByType: {
      polyphenols_total: 650,
      ellagitannins: 280,
      flavonoids_total: 190,
      anthocyanins: 85,
      flavonols: 32,
      catechins: 14,
      quercetin: 3,
      lignans: 0.4,
    },
    defaultServings: [{"grams":75,"labelKey":"halfCup"},{"grams":150,"labelKey":"oneCup"},{"grams":300,"labelKey":"twoCups"}]
  },
  sardines: {
    vitaminLikeByType: { coq10: 6 * 100 / 120 },
    catalogTrackingCounts: { fish_meals: 1, fatty_fish_meals: 1 },
    aminoAcidsByType: { glutamine: 3100 },
    mineralsByType: { iodine: 0.035 },
    defaultServings: [{"grams":50},{"grams":100},{"grams":200}]
  },
  mackerel: {
    catalogTrackingCounts: { fish_meals: 1, fatty_fish_meals: 1 },
    vitaminLikeByType: { coq10: 6 * 100 / 120 },
    defaultServings: [{ grams: 60 }, { grams: 120 }, { grams: 240 }],
  },
  sauerkraut: {
    microbiomeSupport: [
      {
        microbe: 'Lactobacillus',
        supportLevel: 'medium',
        linkedNutrients: [],
        likelyFoods: ['sauerkraut'],
        rationale: 'Sauerkraut bacteria were detected more often after unpasteurised sauerkraut. Detection may be transient. https://pubmed.ncbi.nlm.nih.gov/30256365/',
      },
    ],
    plantName: 'cabbage',
    fiberByType: { fiber_fermentable: 1.4, fiber_non_gel_forming: 1.2 },
    fiberSubtypeTotals: {
      cellulose: 0.5,
      hemicellulose: 0.35,
      lignin: 0.12,
      pectin: 0.6,
      arabinoxylan: 0.1,
      beta_glucans: 0.04,
      resistant_starch: 0.03,
      inulin: 0.12,
      fructooligosaccharides: 0.07,
      galactooligosaccharides: 0.05,
      pectic_oligosaccharides: 0.08,
      mucilage: 0.04,
    },
    vitaminsByType: { vitamin_b7: 0.000002 },
    mineralsByType: { iodine: 0.0008 },
    aminoAcidsByType: { glutamine: 150 },
    polyphenolByType: {
      polyphenols_total: 95,
      flavonoids_total: 42,
      flavonols: 14,
      quercetin: 2,
      flavanols: 7,
      catechins: 4,
      phenolic_acids: 32,
    },
    defaultServings: [{"grams":50},{"grams":100},{"grams":200}]
  },
  sesameSeeds: {
    microbiomeSupport: [
      {
        microbe: 'Bifidobacterium',
        supportLevel: 'low',
        linkedNutrients: [],
        likelyFoods: ['sesameSeeds'],
        rationale: 'In vitro fermentation of a purified sesame lignan. Effects of whole seeds are uncertain. https://pubmed.ncbi.nlm.nih.gov/23387872/',
      },
    ],
    plantName: 'sesame',
    fiberByType: { fiber_non_gel_forming: 8.5, fiber_fermentable: 2.2 },
    aminoAcidsByType: { glutamine: 3800 },
    vitaminsByType: { vitamin_b7: 0.00001 },
    polyphenolByType: {
      polyphenols_total: 950,
      flavonoids_total: 180,
      flavonols: 38,
      flavanols: 42,
      lignans: 320,
      catechins: 12,
    },
    defaultServings: [{"grams":30},{"grams":60},{"grams":90}]
  },
  parmesan: {
    // Upper measured value in hard-ripened cheese, 73.1 mg/kg.
    // https://www.sciencedirect.com/science/article/abs/pii/S0889157512001615
    spermidineMg: 7.31,
    // Sari et al. (2017), Table 1: 24.231 g/100 g dry weight; 94.280% water.
    fiberSubtypeTotals: { mushroom_beta_glucans: 1.39 },
    defaultServings: [{ grams: 10 }, { grams: 20 }, { grams: 30 }],
  },
  // Mushroom beta-glucans below use the moisture measured in the same study.
  // https://prod-media.megazyme.com/media/pdf/25/07/d6/screening-of-beta-glucan-contents-in-commercially-cultivated-and-wild-sari-et-al-2017.pdf
  kingOysterMushrooms: {
    preparation: 'raw',
    // Raw composition and 90.2% water: https://fooddb.mext.go.jp/details/details.pl?ITEM_NO=8_08025_7
    calories: 31,
    protein: 2.8,
    fat: 0.4,
    carbohydrates: 6,
    fiber: 3.4,
    // Estimated fresh-weight equivalent of 1.72 mg/g dry weight.
    // https://patents.google.com/patent/US20070244175A1/en
    ergothioneineMg: 16.9,
    // Fresh weight, Table 21: https://repositorio.ufmg.br/bitstreams/b70fd8a7-4a21-4680-a390-13ed6a672fc9/download
    spermidineMg: 7.87,
    // Sari et al. (2017), Table 1: 15.321 g/100 g dry weight; 85.420% water.
    fiberSubtypeTotals: { mushroom_beta_glucans: 2.23 },
    defaultServings: [{ grams: 50 }, { grams: 100 }, { grams: 150 }],
  },
  oysterMushrooms: {
    preparation: 'raw',
    // Raw composition: https://fooddb.mext.go.jp/details/details.pl?ITEM_NO=8_08026_7
    calories: 34,
    protein: 3.3,
    fat: 0.3,
    carbohydrates: 6.2,
    fiber: 2.6,
    // Gray oyster mushrooms, 0.103 mg/g wet weight (Kalaras et al., Table 1).
    // https://pubmed.ncbi.nlm.nih.gov/28530594/
    ergothioneineMg: 10.3,
    // 0.69 mg/g dry weight, converted using 89.4% water from the raw profile.
    // https://www.mdpi.com/2304-8158/14/16/2833 (Table 3)
    spermidineMg: 7.31,
    defaultServings: [{ grams: 50 }, { grams: 100 }, { grams: 150 }],
  },
  shiitakeMushrooms: {
    microbiomeSupport: [
      {
        microbe: 'Bifidobacterium',
        supportLevel: 'low',
        linkedNutrients: [],
        likelyFoods: ['shiitakeMushrooms'],
        rationale: 'Review of experimental studies of shiitake polysaccharides. Effects of whole mushrooms in humans are uncertain. https://pubmed.ncbi.nlm.nih.gov/42316508/',
      },
      {
        microbe: 'Faecalibacterium',
        supportLevel: 'low',
        linkedNutrients: [],
        likelyFoods: ['shiitakeMushrooms'],
        rationale: 'Review of experimental studies of shiitake polysaccharides. Effects of whole mushrooms in humans are uncertain. https://pubmed.ncbi.nlm.nih.gov/42316508/',
      },
      {
        microbe: 'Roseburia',
        supportLevel: 'low',
        linkedNutrients: [],
        likelyFoods: ['shiitakeMushrooms'],
        rationale: 'Review of experimental studies of shiitake polysaccharides. Effects of whole mushrooms in humans are uncertain. https://pubmed.ncbi.nlm.nih.gov/42316508/',
      },
      {
        microbe: 'Akkermansia',
        supportLevel: 'low',
        linkedNutrients: [],
        likelyFoods: ['shiitakeMushrooms'],
        rationale: 'Review of experimental studies of shiitake polysaccharides. Effects of whole mushrooms in humans are uncertain. https://pubmed.ncbi.nlm.nih.gov/42316508/',
      },
    ],
    // Fresh shiitake, 0.112 mg/g wet weight. https://pubmed.ncbi.nlm.nih.gov/28530594/ (Table 1)
    ergothioneineMg: 11.2,
    // Fresh shiitake, 56.4 mg/kg. https://pmc.ncbi.nlm.nih.gov/articles/PMC5807879/
    spermidineMg: 5.64,
    fiberByType: { fiber_fermentable: 1, fiber_non_gel_forming: 1.2 },
    fiberSubtypeTotals: {
      // Sari et al. (2017), Table 1, cap: 19.779 g/100 g dry weight; 93.457% water.
      mushroom_beta_glucans: 1.29,
      cellulose: 0.4,
      hemicellulose: 0.3,
      pectin: 0.1,
      lignin: 0.1,
    },
    aminoAcidsByType: { glutamine: 180 },
    polyphenolByType: {
      polyphenols_total: 35,
      phenolic_acids: 20,
      chlorogenic_acids: 10,
      flavonoids_total: 8,
    },
    defaultServings: [{"grams":30},{"grams":60},{"grams":90}]
  },
  chickenWings: {
    defaultServings: [{"grams":50},{"grams":100},{"grams":200}]
  },
  strawberries: {
    microbiomeSupport: [
      {
        microbe: 'Faecalibacterium',
        supportLevel: 'medium',
        linkedNutrients: [],
        likelyFoods: ['strawberries'],
        rationale: 'Strawberry dietary intervention in healthy adults. https://pubmed.ncbi.nlm.nih.gov/39772703/',
      },
      {
        microbe: 'Prevotella',
        supportLevel: 'medium',
        linkedNutrients: [],
        likelyFoods: ['strawberries'],
        rationale: 'Strawberry dietary intervention in healthy adults. https://pubmed.ncbi.nlm.nih.gov/39772703/',
      },
    ],
    catalogTrackingGrams: ['pectin_rich_fruit_grams'],
    plantName: 'strawberry',
    vegetableColor: 'red',
    fiberByType: { fiber_fermentable: 0.9, fiber_gel_forming: 0.6 },
    fiberSubtypeTotals: {
      pectin: 0.5,
      cellulose: 0.6,
      hemicellulose: 0.3,
      lignin: 0.1,
      resistant_starch: 0.2,
      inulin: 0.12,
      fructooligosaccharides: 0.05,
      galactooligosaccharides: 0.04,
      pectic_oligosaccharides: 0.06,
      mucilage: 0.04,
      beta_glucans: 0.01,
      arabinoxylan: 0.03,
    },
    vitaminsByType: { vitamin_b7: 0.000004 },
    aminoAcidsByType: { glutamine: 50 },
    polyphenolByType: {
      polyphenols_total: 230,
      ellagitannins: 65,
      flavonoids_total: 115,
      anthocyanins: 75,
      flavonols: 25,
      flavanols: 18,
      catechins: 12,
      quercetin: 2,
      lignans: 0.3,
    },
    defaultServings: [{"grams":75,"labelKey":"halfCup"},{"grams":150,"labelKey":"oneCup"},{"grams":300,"labelKey":"twoCups"}]
  },
  sunflowerSeeds: {
    plantName: 'sunflower',
    fiberByType: { fiber_non_gel_forming: 6.1, fiber_fermentable: 1.8 },
    aminoAcidsByType: { glutamine: 5300 },
    vitaminsByType: { vitamin_b7: 0.000066 },
    polyphenolByType: {
      polyphenols_total: 600,
      flavonoids_total: 130,
      flavonols: 28,
      flavanols: 26,
      lignans: 85,
      phenolic_acids: 190,
      chlorogenic_acids: 120,
    },
    defaultServings: [{"grams":30},{"grams":60},{"grams":90}]
  },
  walnuts: {
    microbiomeSupport: [
      {
        microbe: 'Roseburia',
        supportLevel: 'medium',
        linkedNutrients: [],
        likelyFoods: ['walnuts'],
        rationale: 'Higher relative abundance in a controlled human walnut feeding trial. https://pubmed.ncbi.nlm.nih.gov/29726951/',
      },
      {
        microbe: 'Faecalibacterium',
        supportLevel: 'medium',
        linkedNutrients: [],
        likelyFoods: ['walnuts'],
        rationale: 'Higher relative abundance in a controlled human walnut feeding trial. https://pubmed.ncbi.nlm.nih.gov/29726951/',
      },
    ],
    plantName: 'walnut',
    fiberByType: { fiber_non_gel_forming: 4.8, fiber_fermentable: 1.4 },
    aminoAcidsByType: { glutamine: 290 },
    vitaminsByType: { vitamin_b7: 0.000019 },
    polyphenolByType: {
      polyphenols_total: 1300,
      ellagitannins: 400,
      flavonoids_total: 120,
      flavonols: 32,
      flavanols: 28,
      catechins: 10,
      phenolic_acids: 220,
    },
    defaultServings: [{"grams":30,"labelKey":"quarterCup"},{"grams":60,"labelKey":"halfCup"},{"grams":120,"labelKey":"oneCup"}]
  },
  watermelon: {
    plantName: 'watermelon',
    vegetableColor: 'red',
    // GI (glucose = 100): Raw watermelon; pooled mean, Table 1.
    // https://doi.org/10.2337/dc08-1239
    glycemicIndex: 76,
    fiberByType: { fiber_fermentable: 0.15, fiber_gel_forming: 0.08, fiber_non_gel_forming: 0.17 },
    fiberSubtypeTotals: {
      pectin: 0.1,
      cellulose: 0.12,
      hemicellulose: 0.08,
      resistant_starch: 0.02,
      mucilage: 0.02,
      arabinoxylan: 0.02,
      pectic_oligosaccharides: 0.02,
      fructooligosaccharides: 0.01,
      galactooligosaccharides: 0.01,
      lignin: 0.02,
    },
    aminoAcidsByType: { citrulline: 300, glutamine: 90 },
    vitaminsByType: { vitamin_b7: 0.000001 },
    polyphenolByType: {
      polyphenols_total: 35,
      flavonoids_total: 10,
      flavonols: 3,
      flavanols: 2,
      phenolic_acids: 8,
    },
    defaultServings: [{"grams":150},{"grams":300},{"grams":450}]
  },
  wheyProtein: {
    calories: 400,
    protein: 80,
    carbohydrates: 8,
    fat: 6,
    fiber: 0,
    aminoAcidsByType: {
      leucine: 8600,
      isoleucine: 5100,
      valine: 4800,
      lysine: 8000,
      methionine: 1800,
      threonine: 5700,
      phenylalanine: 2500,
      tryptophan: 1500,
      histidine: 1400,
      arginine: 1900,
      cysteine: 2000,
      glutamine: 13500,
      glycine: 1300,
      proline: 4800,
      tyrosine: 2300,
    },
    mineralsByType: {
      calcium: 450,
      phosphorus: 300,
      potassium: 500,
      sodium: 250,
      magnesium: 60,
      zinc: 1.3,
      selenium: 0.015,
      iodine: 0.01,
    },
    vitaminsByType: {
      vitamin_b1: 0.2,
      vitamin_b2: 0.9,
      vitamin_b3: 1.1,
      vitamin_b5: 1.6,
      vitamin_b6: 0.25,
      vitamin_b9: 0.05,
      vitamin_b12: 0.0015,
    },
    defaultServings: [{"grams":30},{"grams":60},{"grams":90}],
  },
} satisfies Record<string, Partial<FoodNutrientProfile>>;
