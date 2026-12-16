import type { Reference } from '@/types/reference';

export type MicrobiomeArea = {
  id: string;
  descriptionKey: string;
};

export type MicrobiomeBacteria = {
  id: string;
  titleKey: string;
  descriptionKey: string;
  references: readonly Reference[];
  areas: MicrobiomeArea[];
};

const sources = {
  Belenguer: {
    authors: "Belenguer et al.",
    year: 2006,
    label: "Two routes of metabolic cross-feeding between Bifidobacterium adolescentis and butyrate-producing anaerobes from the human gut",
    url: "https://pubmed.ncbi.nlm.nih.gov/16672507/",
  },
  Duar: {
    authors: "Duar et al.",
    year: 2017,
    label: "Lifestyles in transition: evolution and natural history of the genus Lactobacillus",
    url: "https://pubmed.ncbi.nlm.nih.gov/28673043/",
  },
  Marco: {
    authors: "Marco et al.",
    year: 2021,
    label: "The International Scientific Association for Probiotics and Prebiotics (ISAPP) consensus statement on fermented foods",
    url: "https://pubmed.ncbi.nlm.nih.gov/33398112/",
  },
  Derrien: {
    authors: "Derrien et al.",
    year: 2004,
    label: "Akkermansia muciniphila gen. nov., sp. nov., a human intestinal mucin-degrading bacterium",
    url: "https://pubmed.ncbi.nlm.nih.gov/15388697/",
  },
  Depommier: {
    authors: "Depommier et al.",
    year: 2019,
    label: "Supplementation with Akkermansia muciniphila in overweight and obese human volunteers: a proof-of-concept exploratory study",
    url: "https://pubmed.ncbi.nlm.nih.gov/31263284/",
  },
  Selma: {
    authors: "Selma et al.",
    year: 2014,
    label: "Description of urolithin production capacity from ellagic acid of two human intestinal Gordonibacter species",
    url: "https://pubmed.ncbi.nlm.nih.gov/24909569/",
  },
  Leth: {
    authors: "Leth et al.",
    year: 2018,
    label: "Differential bacterial capture and transport preferences facilitate co-growth on dietary xylan in the human gut",
    url: "https://pubmed.ncbi.nlm.nih.gov/29610517/",
  },
  Fagundes: {
    authors: "Fagundes et al.",
    year: 2024,
    label: "Beyond butyrate: microbial fiber metabolism supporting colonic epithelial homeostasis",
    url: "https://pubmed.ncbi.nlm.nih.gov/37596118/",
  },
  Notting: {
    authors: "Notting et al.",
    year: 2023,
    label: "The butyrate-producing and spore-forming bacterial genus Coprococcus as a potential biomarker for neurological disorders",
    url: "https://pubmed.ncbi.nlm.nih.gov/39295905/",
  },
  Sivamani: {
    authors: "Sivamani et al.",
    year: 2023,
    label: "Prospective Randomized, Double-Blind, Placebo-Controlled Study of a Standardized Oral Pomegranate Extract on the Gut Microbiome and Short-Chain Fatty Acids",
    url: "https://pubmed.ncbi.nlm.nih.gov/38201042/",
  },
  Ze: {
    authors: "Ze et al.",
    year: 2012,
    label: "Ruminococcus bromii is a keystone species for the degradation of resistant starch in the human colon",
    url: "https://pubmed.ncbi.nlm.nih.gov/22343308/",
  },
  FehlnerPeach: {
    authors: "Fehlner-Peach et al.",
    year: 2019,
    label: "Distinct Polysaccharide Utilization Profiles of Human Intestinal Prevotella copri Isolates",
    url: "https://pubmed.ncbi.nlm.nih.gov/31726030/",
  },
  Tett: {
    authors: "Tett et al.",
    year: 2019,
    label: "The Prevotella copri Complex Comprises Four Distinct Clades Underrepresented in Westernized Populations",
    url: "https://pubmed.ncbi.nlm.nih.gov/31607556/",
  },
  Sakamoto: {
    authors: "Sakamoto et al.",
    year: 2018,
    label: "Lawsonibacter asaccharolyticus gen. nov., sp. nov., a butyrate-producing bacterium isolated from human faeces",
    url: "https://pubmed.ncbi.nlm.nih.gov/29745868/",
  },
  Manghi: {
    authors: "Manghi et al.",
    year: 2024,
    label: "Coffee consumption is associated with intestinal Lawsonibacter asaccharolyticus abundance and prevalence across multiple cohorts",
    url: "https://pubmed.ncbi.nlm.nih.gov/39558133/",
  },
  Duncan: {
    authors: "Duncan et al.",
    year: 2004,
    label: "Contribution of acetate to butyrate formation by human faecal bacteria",
    url: "https://pubmed.ncbi.nlm.nih.gov/15182395/",
  },
  Scheiman: {
    authors: "Scheiman et al.",
    year: 2019,
    label: "Meta-omics analysis of elite athletes identifies a performance-enhancing microbe that functions via lactate metabolism",
    url: "https://pubmed.ncbi.nlm.nih.gov/31235964/",
  },
} satisfies Record<string, Reference>;

export const microbiome: MicrobiomeBacteria[] = [
  {
    id: "Bifidobacterium",
    titleKey: "Bifidobacterium.title",
    descriptionKey: "Bifidobacterium.description",
    references: [sources.Belenguer],
    areas: [
      { id: "digestiveHealth", descriptionKey: "Bifidobacterium.areas.digestiveHealth" },
      { id: "immune", descriptionKey: "Bifidobacterium.areas.immune" }
    ]
  },
  {
    id: "Lactobacillus",
    titleKey: "Lactobacillus.title",
    descriptionKey: "Lactobacillus.description",
    references: [sources.Duar, sources.Marco],
    areas: [
      { id: "digestiveHealth", descriptionKey: "Lactobacillus.areas.digestiveHealth" },
      { id: "immune", descriptionKey: "Lactobacillus.areas.immune" }
    ]
  },
  {
    id: "Akkermansia",
    titleKey: "Akkermansia.title",
    descriptionKey: "Akkermansia.description",
    references: [sources.Derrien, sources.Depommier],
    areas: [
      { id: "digestiveHealth", descriptionKey: "Akkermansia.areas.digestiveHealth" },
      { id: "longevity", descriptionKey: "Akkermansia.areas.longevity" }
    ]
  },
  {
    id: "Gordonibacter",
    titleKey: "Gordonibacter.title",
    descriptionKey: "Gordonibacter.description",
    references: [sources.Selma, sources.Sivamani],
    areas: [
      { id: "digestiveHealth", descriptionKey: "Gordonibacter.areas.digestiveHealth" },
      { id: "energy", descriptionKey: "Gordonibacter.areas.energy" }
    ]
  },
  {
    id: "Roseburia",
    titleKey: "Roseburia.title",
    descriptionKey: "Roseburia.description",
    references: [sources.Leth, sources.Fagundes],
    areas: [
      { id: "digestiveHealth", descriptionKey: "Roseburia.areas.digestiveHealth" },
      { id: "strength", descriptionKey: "Roseburia.areas.strength" },
      { id: "cardioFitness", descriptionKey: "Roseburia.areas.cardioFitness" }
    ]
  },
  {
    id: "Coprococcus",
    titleKey: "Coprococcus.title",
    descriptionKey: "Coprococcus.description",
    references: [sources.Notting, sources.Sivamani],
    areas: [
      { id: "digestiveHealth", descriptionKey: "Coprococcus.areas.digestiveHealth" }
    ]
  },
  {
    id: "Ruminococcus",
    titleKey: "Ruminococcus.title",
    descriptionKey: "Ruminococcus.description",
    references: [sources.Ze],
    areas: [
      { id: "digestiveHealth", descriptionKey: "Ruminococcus.areas.digestiveHealth" }
    ]
  },
  {
    id: "Prevotella",
    titleKey: "Prevotella.title",
    descriptionKey: "Prevotella.description",
    references: [sources.FehlnerPeach, sources.Tett],
    areas: [
      { id: "digestiveHealth", descriptionKey: "Prevotella.areas.digestiveHealth" }
    ]
  },
  {
    id: "Lawsonibacter asaccharolyticus",
    titleKey: "Lawsonibacter_asaccharolyticus.title",
    descriptionKey: "Lawsonibacter_asaccharolyticus.description",
    references: [sources.Sakamoto, sources.Manghi],
    areas: [
      { id: "digestiveHealth", descriptionKey: "Lawsonibacter_asaccharolyticus.areas.digestiveHealth" }
    ]
  },
  {
    id: "Faecalibacterium",
    titleKey: "Faecalibacterium.title",
    descriptionKey: "Faecalibacterium.description",
    references: [sources.Duncan, sources.Fagundes],
    areas: [
      { id: "digestiveHealth", descriptionKey: "Faecalibacterium.areas.digestiveHealth" }
    ]
  },
  {
    id: "Veillonella atypica",
    titleKey: "Veillonella_atypica.title",
    descriptionKey: "Veillonella_atypica.description",
    references: [sources.Scheiman],
    areas: [
      { id: "cardioFitness", descriptionKey: "Veillonella_atypica.areas.cardioFitness" }
    ]
  },
];
