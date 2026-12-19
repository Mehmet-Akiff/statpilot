export type Language = 'tr' | 'en';

export type ColumnType = 'numeric' | 'likert' | 'binaryGroup' | 'multiGroup' | 'categorical' | 'id';

export interface ColumnProfile {
  name: string;
  type: ColumnType;
  validCount: number;
  missingCount: number;
  uniqueCount: number;
  sampleValues: string[];
}

export interface DescriptiveResult {
  column: string;
  n: number;
  missing: number;
  mean: number;
  sd: number;
  median: number;
  iqr: number;
  min: number;
  max: number;
  skewness: number;
  kurtosis: number;
  jarqueBera: number;
  normalityP: number;
  isNormal: boolean;
}

export interface ReliabilityItemStat {
  name: string;
  mean: number;
  sd: number;
  correctedItemTotalR: number;
  alphaIfDeleted: number;
}

export interface ReliabilityResult {
  k: number;
  n: number;
  alpha: number;
  interpretation: 'excellent' | 'good' | 'acceptable' | 'questionable' | 'poor';
  itemStats: ReliabilityItemStat[];
}

export interface GroupSummary {
  name: string;
  n: number;
  mean: number;
  sd: number;
  median: number;
  iqr: number;
  meanRank: number;
}

export interface TwoGroupComparison {
  dependentVar: string;
  groupVar: string;
  groupA: GroupSummary;
  groupB: GroupSummary;
  welchT: {
    t: number;
    df: number;
    p: number;
    cohensD: number;
    significant: boolean;
  };
  mannWhitney: {
    u: number;
    z: number;
    p: number;
    rankBiserialR: number;
    significant: boolean;
  };
  recommendedTest: 'welchT' | 'mannWhitney';
}

export interface MultiGroupComparison {
  dependentVar: string;
  groupVar: string;
  groups: GroupSummary[];
  anova: {
    f: number;
    dfBetween: number;
    dfWithin: number;
    p: number;
    etaSquared: number;
    significant: boolean;
  };
  kruskalWallis: {
    h: number;
    df: number;
    p: number;
    significant: boolean;
  };
  recommendedTest: 'anova' | 'kruskalWallis';
}

export interface CorrelationPair {
  varX: string;
  varY: string;
  n: number;
  pearsonR: number;
  pearsonT: number;
  pearsonDf: number;
  pearsonP: number;
  spearmanRho: number;
  spearmanP: number;
  recommendedTest: 'pearson' | 'spearman';
  significant: boolean;
}

export interface ChiSquareResult {
  varA: string;
  varB: string;
  n: number;
  rowLabels: string[];
  colLabels: string[];
  matrix: number[][];
  chi2: number;
  df: number;
  p: number;
  cramersV: number;
  significant: boolean;
}

export interface SimpleRegressionResult {
  predictor: string;
  outcome: string;
  n: number;
  intercept: number;
  slope: number;
  seSlope: number;
  t: number;
  df: number;
  p: number;
  rSquared: number;
  adjRSquared: number;
  fStat: number;
  significant: boolean;
}

export interface FullAnalysisResult {
  datasetName: string;
  rowCount: number;
  columnCount: number;
  profiles: ColumnProfile[];
  descriptives: DescriptiveResult[];
  reliability: ReliabilityResult | null;
  twoGroupTests: TwoGroupComparison[];
  multiGroupTests: MultiGroupComparison[];
  correlations: CorrelationPair[];
  chiSquares: ChiSquareResult[];
  regressions: SimpleRegressionResult[];
}

export interface ApaSection {
  id: string;
  title: string;
  paragraphs: string[];
  isFreePreview: boolean;
}

export interface PaymentConfig {
  productName: string;
  trPriceLabel: string;
  globalPriceLabel: string;
  trExpertPriceLabel: string;
  globalExpertPriceLabel: string;
  whatsappPhone: string;
  contactEmail: string;
  /** Live Shopier / PayTR / iyzico URL injected via tools/set-checkout.mjs */
  trCheckoutUrl: string;
  /** Live Lemon Squeezy / Gumroad URL injected via tools/set-checkout.mjs */
  globalCheckoutUrl: string;
  /** Base64url Ed25519 public key X coordinate (43 chars) */
  ed25519PublicKeyX: string;
  enableLemonSqueezy: boolean;
}

export interface LicenseState {
  isPro: boolean;
  licenseKey: string | null;
  email?: string;
  activatedAt: string | null;
  source: 'ed25519' | 'lemonsqueezy' | null;
}
