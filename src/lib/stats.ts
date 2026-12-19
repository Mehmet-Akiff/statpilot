import {
  chiSquareRightTailP,
  fDistRightTailP,
  normalTwoTailedP,
  studentTTwoTailedP,
} from './distributions.ts';
import type {
  ChiSquareResult,
  ColumnProfile,
  ColumnType,
  CorrelationPair,
  DescriptiveResult,
  FullAnalysisResult,
  GroupSummary,
  MultiGroupComparison,
  ReliabilityItemStat,
  ReliabilityResult,
  SimpleRegressionResult,
  TwoGroupComparison,
} from '../types.ts';

function parseNumericValue(v: unknown): number | null {
  if (typeof v === 'number') {
    return Number.isFinite(v) ? v : null;
  }
  if (typeof v === 'string') {
    const trimmed = v.trim();
    if (!trimmed) return null;
    // Handle Turkish/European decimal comma ("3,45" -> "3.45") safely when no dot is present
    const normalized =
      trimmed.includes(',') && !trimmed.includes('.')
        ? trimmed.replace(',', '.')
        : trimmed.replace(/,/g, '');
    const num = Number(normalized);
    return Number.isFinite(num) ? num : null;
  }
  return null;
}

function mean(arr: number[]): number {
  if (arr.length === 0) return 0;
  let sum = 0;
  for (let i = 0; i < arr.length; i++) sum += arr[i];
  return sum / arr.length;
}

function varianceSample(arr: number[], m = mean(arr)): number {
  if (arr.length < 2) return 0;
  let sum = 0;
  for (let i = 0; i < arr.length; i++) {
    const d = arr[i] - m;
    sum += d * d;
  }
  return sum / (arr.length - 1);
}

function quantileSorted(sorted: number[], q: number): number {
  if (sorted.length === 0) return 0;
  if (sorted.length === 1) return sorted[0];
  const pos = (sorted.length - 1) * q;
  const base = Math.floor(pos);
  const rest = pos - base;
  const next = sorted[base + 1] !== undefined ? sorted[base + 1] : sorted[base];
  return sorted[base] + rest * (next - sorted[base]);
}

function rankWithTies(values: number[]): { ranks: number[]; tieCorrectionSum: number } {
  const indexed = values.map((value, idx) => ({ value, idx }));
  indexed.sort((a, b) => a.value - b.value);
  const ranks = new Array<number>(values.length);
  let tieCorrectionSum = 0;

  let i = 0;
  while (i < indexed.length) {
    let j = i;
    while (j + 1 < indexed.length && indexed[j + 1].value === indexed[i].value) {
      j++;
    }
    const avgRank = (i + j) / 2 + 1;
    const tieCount = j - i + 1;
    if (tieCount > 1) {
      tieCorrectionSum += tieCount * tieCount * tieCount - tieCount;
    }
    for (let k = i; k <= j; k++) {
      ranks[indexed[k].idx] = avgRank;
    }
    i = j + 1;
  }
  return { ranks, tieCorrectionSum };
}

function pearsonCore(x: number[], y: number[]): number {
  const n = x.length;
  if (n < 2) return 0;
  const mx = mean(x);
  const my = mean(y);
  let num = 0;
  let dx2 = 0;
  let dy2 = 0;
  for (let i = 0; i < n; i++) {
    const dx = x[i] - mx;
    const dy = y[i] - my;
    num += dx * dy;
    dx2 += dx * dx;
    dy2 += dy * dy;
  }
  const denom = Math.sqrt(dx2 * dy2);
  if (denom === 0) return 0;
  return Math.max(-1, Math.min(1, num / denom));
}

export function profileDataset(rows: Record<string, unknown>[]): ColumnProfile[] {
  if (rows.length === 0) return [];
  const headers = Object.keys(rows[0]);
  return headers.map((name) => {
    const nonEmpty: unknown[] = [];
    let numericCount = 0;
    const uniqueStr = new Set<string>();
    const uniqueNum = new Set<number>();
    let allIntegersInLikert = true;

    for (const row of rows) {
      const val = row[name];
      if (val === null || val === undefined || String(val).trim() === '') continue;
      nonEmpty.push(val);
      const s = String(val).trim();
      uniqueStr.add(s);
      const num = parseNumericValue(val);
      if (num !== null) {
        numericCount++;
        uniqueNum.add(num);
        if (!Number.isInteger(num) || num < 1 || num > 7) {
          allIntegersInLikert = false;
        }
      }
    }

    const validCount = nonEmpty.length;
    const missingCount = rows.length - validCount;
    const uniqueCount = uniqueStr.size;
    const numericRatio = validCount > 0 ? numericCount / validCount : 0;
    const lowerName = name.toLowerCase();

    let type: ColumnType;
    if (
      /^(id|participant|katilimci|katılımcı|no|index|sıra|sira|timestamp|tarih)$/i.test(lowerName) ||
      (uniqueCount === validCount && validCount > 15 && numericRatio < 0.9)
    ) {
      type = 'id';
    } else if (numericRatio >= 0.85) {
      if (allIntegersInLikert && uniqueNum.size >= 3 && uniqueNum.size <= 7 && Math.max(...uniqueNum) <= 7) {
        type = 'likert';
      } else if (uniqueNum.size === 2 && !/score|puan|gpa|not|yas|age/i.test(lowerName)) {
        type = 'binaryGroup';
      } else {
        type = 'numeric';
      }
    } else if (uniqueCount === 2) {
      type = 'binaryGroup';
    } else if (uniqueCount >= 3 && uniqueCount <= 6) {
      type = 'multiGroup';
    } else {
      type = 'categorical';
    }

    return {
      name,
      type,
      validCount,
      missingCount,
      uniqueCount,
      sampleValues: Array.from(uniqueStr).slice(0, 4),
    };
  });
}

export function computeDescriptive(
  values: number[],
  column: string,
  missing = 0
): DescriptiveResult {
  const n = values.length;
  if (n === 0) {
    return {
      column,
      n: 0,
      missing,
      mean: 0,
      sd: 0,
      median: 0,
      iqr: 0,
      min: 0,
      max: 0,
      skewness: 0,
      kurtosis: 0,
      jarqueBera: 0,
      normalityP: 1,
      isNormal: true,
    };
  }

  const sorted = [...values].sort((a, b) => a - b);
  const m = mean(values);
  const v = varianceSample(values, m);
  const sd = Math.sqrt(v);
  const median = quantileSorted(sorted, 0.5);
  const q1 = quantileSorted(sorted, 0.25);
  const q3 = quantileSorted(sorted, 0.75);

  let m2 = 0;
  let m3 = 0;
  let m4 = 0;
  for (let i = 0; i < n; i++) {
    const d = values[i] - m;
    const d2 = d * d;
    m2 += d2;
    m3 += d2 * d;
    m4 += d2 * d2;
  }
  m2 /= n;
  m3 /= n;
  m4 /= n;

  const popSkew = m2 > 0 ? m3 / Math.pow(m2, 1.5) : 0;
  const popKurtExcess = m2 > 0 ? m4 / (m2 * m2) - 3 : 0;

  // Adjusted Fisher-Pearson sample skewness & excess kurtosis (matches SPSS)
  const skewness =
    n >= 3 ? (Math.sqrt(n * (n - 1)) / (n - 2)) * popSkew : popSkew;
  const kurtosis =
    n >= 4
      ? ((n - 1) / ((n - 2) * (n - 3))) * ((n + 1) * popKurtExcess + 6)
      : popKurtExcess;

  const jarqueBera = (n / 6) * (popSkew * popSkew + (popKurtExcess * popKurtExcess) / 4);
  const normalityP = chiSquareRightTailP(jarqueBera, 2);
  // Tabachnick & Fidell (2013) widely cited ±1.5 skewness/kurtosis criterion
  const isNormal = Math.abs(skewness) <= 1.5 && Math.abs(kurtosis) <= 1.5;

  return {
    column,
    n,
    missing,
    mean: m,
    sd,
    median,
    iqr: q3 - q1,
    min: sorted[0],
    max: sorted[sorted.length - 1],
    skewness,
    kurtosis,
    jarqueBera,
    normalityP,
    isNormal,
  };
}

function alphaFromMatrix(matrix: number[][]): number {
  const n = matrix.length;
  if (n < 2) return 0;
  const k = matrix[0].length;
  if (k < 2) return 0;

  let sumItemVars = 0;
  for (let j = 0; j < k; j++) {
    const col = matrix.map((row) => row[j]);
    sumItemVars += varianceSample(col);
  }
  const totals = matrix.map((row) => row.reduce((acc, v) => acc + v, 0));
  const totalVar = varianceSample(totals);
  if (totalVar === 0) return 0;
  return (k / (k - 1)) * (1 - sumItemVars / totalVar);
}

export function computeCronbachAlpha(
  matrix: number[][],
  itemNames: string[]
): ReliabilityResult {
  const k = itemNames.length;
  const n = matrix.length;
  if (k < 2 || n < 3) {
    return {
      k,
      n,
      alpha: 0,
      interpretation: 'poor',
      itemStats: [],
    };
  }

  const alpha = alphaFromMatrix(matrix);
  const totals = matrix.map((row) => row.reduce((acc, v) => acc + v, 0));

  const itemStats: ReliabilityItemStat[] = itemNames.map((name, j) => {
    const col = matrix.map((row) => row[j]);
    const restTotals = matrix.map((row, idx) => totals[idx] - row[j]);
    const correctedItemTotalR = pearsonCore(col, restTotals);
    const subMatrix = matrix.map((row) => row.filter((_, idx) => idx !== j));
    const alphaIfDeleted = k > 2 ? alphaFromMatrix(subMatrix) : 0;
    return {
      name,
      mean: mean(col),
      sd: Math.sqrt(varianceSample(col)),
      correctedItemTotalR,
      alphaIfDeleted,
    };
  });

  const interpretation: ReliabilityResult['interpretation'] =
    alpha >= 0.9
      ? 'excellent'
      : alpha >= 0.8
        ? 'good'
        : alpha >= 0.7
          ? 'acceptable'
          : alpha >= 0.6
            ? 'questionable'
            : 'poor';

  return { k, n, alpha, interpretation, itemStats };
}

function summarizeGroup(name: string, values: number[], meanRank = 0): GroupSummary {
  const sorted = [...values].sort((a, b) => a - b);
  const m = mean(values);
  return {
    name,
    n: values.length,
    mean: m,
    sd: Math.sqrt(varianceSample(values, m)),
    median: quantileSorted(sorted, 0.5),
    iqr: quantileSorted(sorted, 0.75) - quantileSorted(sorted, 0.25),
    meanRank,
  };
}

export function computeTwoGroupComparison(
  valuesA: number[],
  valuesB: number[],
  nameA: string,
  nameB: string,
  dependentVar: string,
  groupVar: string
): TwoGroupComparison {
  const n1 = valuesA.length;
  const n2 = valuesB.length;
  const m1 = mean(valuesA);
  const m2 = mean(valuesB);
  const v1 = varianceSample(valuesA, m1);
  const v2 = varianceSample(valuesB, m2);

  const se = Math.sqrt(v1 / n1 + v2 / n2);
  const t = se > 0 ? (m1 - m2) / se : 0;

  const numDf = Math.pow(v1 / n1 + v2 / n2, 2);
  const denDf =
    (n1 > 1 ? Math.pow(v1 / n1, 2) / (n1 - 1) : 0) +
    (n2 > 1 ? Math.pow(v2 / n2, 2) / (n2 - 1) : 0);
  const df = denDf > 0 ? numDf / denDf : Math.max(1, n1 + n2 - 2);
  const tP = studentTTwoTailedP(t, df);

  const pooledVar =
    n1 + n2 > 2 ? (((n1 - 1) * v1 + (n2 - 1) * v2) / (n1 + n2 - 2)) : (v1 + v2) / 2;
  const cohensD = pooledVar > 0 ? (m1 - m2) / Math.sqrt(pooledVar) : 0;

  // Mann-Whitney U with tie correction
  const combined = [...valuesA, ...valuesB];
  const { ranks, tieCorrectionSum } = rankWithTies(combined);
  const ranksA = ranks.slice(0, n1);
  const ranksB = ranks.slice(n1);
  const r1 = ranksA.reduce((acc, v) => acc + v, 0);
  const meanRankA = n1 > 0 ? r1 / n1 : 0;
  const meanRankB = n2 > 0 ? ranksB.reduce((acc, v) => acc + v, 0) / n2 : 0;
  const u1 = r1 - (n1 * (n1 + 1)) / 2;
  const u2 = n1 * n2 - u1;
  const u = Math.min(u1, u2);
  const totalN = n1 + n2;
  const muU = (n1 * n2) / 2;
  const varU =
    totalN > 1
      ? ((n1 * n2) / 12) * (totalN + 1 - tieCorrectionSum / (totalN * (totalN - 1)))
      : 0;
  const z = varU > 0 ? (u1 - muU) / Math.sqrt(varU) : 0;
  const uP = normalTwoTailedP(z);
  const rankBiserialR = totalN > 0 ? Math.abs(z) / Math.sqrt(totalN) : 0;

  const descA = computeDescriptive(valuesA, nameA);
  const descB = computeDescriptive(valuesB, nameB);
  const recommendedTest: 'welchT' | 'mannWhitney' =
    descA.isNormal && descB.isNormal && n1 >= 10 && n2 >= 10 ? 'welchT' : 'mannWhitney';

  return {
    dependentVar,
    groupVar,
    groupA: summarizeGroup(nameA, valuesA, meanRankA),
    groupB: summarizeGroup(nameB, valuesB, meanRankB),
    welchT: {
      t,
      df,
      p: tP,
      cohensD,
      significant: tP < 0.05,
    },
    mannWhitney: {
      u,
      z,
      p: uP,
      rankBiserialR,
      significant: uP < 0.05,
    },
    recommendedTest,
  };
}

export function computeAnovaAndKruskal(
  rawGroups: Array<{ name: string; values: number[] }>,
  dependentVar: string,
  groupVar: string
): MultiGroupComparison {
  const validGroups = rawGroups.filter((g) => g.values.length >= 2);
  const k = validGroups.length;
  const combined = validGroups.flatMap((g) => g.values);
  const totalN = combined.length;
  const grandMean = mean(combined);

  let ssBetween = 0;
  let ssWithin = 0;
  for (const g of validGroups) {
    const gm = mean(g.values);
    ssBetween += g.values.length * Math.pow(gm - grandMean, 2);
    for (const v of g.values) {
      ssWithin += Math.pow(v - gm, 2);
    }
  }
  const dfBetween = Math.max(1, k - 1);
  const dfWithin = Math.max(1, totalN - k);
  const msBetween = ssBetween / dfBetween;
  const msWithin = ssWithin / dfWithin;
  const f = msWithin > 0 ? msBetween / msWithin : 0;
  const anovaP = fDistRightTailP(f, dfBetween, dfWithin);
  const ssTotal = ssBetween + ssWithin;
  const etaSquared = ssTotal > 0 ? ssBetween / ssTotal : 0;

  // Kruskal-Wallis H with tie correction
  const { ranks, tieCorrectionSum } = rankWithTies(combined);
  let cursor = 0;
  let kwSum = 0;
  const groups: GroupSummary[] = validGroups.map((g) => {
    const gRanks = ranks.slice(cursor, cursor + g.values.length);
    cursor += g.values.length;
    const sumR = gRanks.reduce((acc, v) => acc + v, 0);
    const meanRank = sumR / g.values.length;
    kwSum += (sumR * sumR) / g.values.length;
    return summarizeGroup(g.name, g.values, meanRank);
  });

  const hRaw = totalN > 1 ? (12 / (totalN * (totalN + 1))) * kwSum - 3 * (totalN + 1) : 0;
  const tieDenom = totalN > 1 ? 1 - tieCorrectionSum / (totalN * totalN * totalN - totalN) : 1;
  const h = tieDenom > 0 ? Math.max(0, hRaw / tieDenom) : hRaw;
  const kwP = chiSquareRightTailP(h, dfBetween);

  const allNormal = validGroups.every((g) => computeDescriptive(g.values, g.name).isNormal && g.values.length >= 10);
  const recommendedTest: 'anova' | 'kruskalWallis' = allNormal ? 'anova' : 'kruskalWallis';

  return {
    dependentVar,
    groupVar,
    groups,
    anova: {
      f,
      dfBetween,
      dfWithin,
      p: anovaP,
      etaSquared,
      significant: anovaP < 0.05,
    },
    kruskalWallis: {
      h,
      df: dfBetween,
      p: kwP,
      significant: kwP < 0.05,
    },
    recommendedTest,
  };
}

export function computeCorrelation(
  x: number[],
  y: number[],
  varX: string,
  varY: string
): CorrelationPair {
  const n = Math.min(x.length, y.length);
  const xs = x.slice(0, n);
  const ys = y.slice(0, n);
  const r = pearsonCore(xs, ys);
  const df = Math.max(1, n - 2);
  const pearsonT = Math.abs(r) >= 0.999999999 ? (r > 0 ? 1e6 : -1e6) : r * Math.sqrt(df / (1 - r * r));
  const pearsonP = Math.abs(r) >= 0.999999999 ? 0 : studentTTwoTailedP(pearsonT, df);

  const rx = rankWithTies(xs).ranks;
  const ry = rankWithTies(ys).ranks;
  const rho = pearsonCore(rx, ry);
  const sT = Math.abs(rho) >= 0.999999999 ? (rho > 0 ? 1e6 : -1e6) : rho * Math.sqrt(df / (1 - rho * rho));
  const spearmanP = Math.abs(rho) >= 0.999999999 ? 0 : studentTTwoTailedP(sT, df);

  const normX = computeDescriptive(xs, varX).isNormal;
  const normY = computeDescriptive(ys, varY).isNormal;
  const recommendedTest: 'pearson' | 'spearman' = normX && normY ? 'pearson' : 'spearman';
  const activeP = recommendedTest === 'pearson' ? pearsonP : spearmanP;

  return {
    varX,
    varY,
    n,
    pearsonR: r,
    pearsonT,
    pearsonDf: df,
    pearsonP,
    spearmanRho: rho,
    spearmanP,
    recommendedTest,
    significant: activeP < 0.05,
  };
}

export function computeChiSquare(
  colA: string[],
  colB: string[],
  varA: string,
  varB: string
): ChiSquareResult {
  const rowLabels = Array.from(new Set(colA));
  const colLabels = Array.from(new Set(colB));
  const rIdx = new Map(rowLabels.map((l, i) => [l, i]));
  const cIdx = new Map(colLabels.map((l, i) => [l, i]));

  const matrix = rowLabels.map(() => colLabels.map(() => 0));
  const rowSums = new Array<number>(rowLabels.length).fill(0);
  const colSums = new Array<number>(colLabels.length).fill(0);
  let n = 0;

  for (let i = 0; i < colA.length; i++) {
    const ri = rIdx.get(colA[i]);
    const ci = cIdx.get(colB[i]);
    if (ri === undefined || ci === undefined) continue;
    matrix[ri][ci]++;
    rowSums[ri]++;
    colSums[ci]++;
    n++;
  }

  let chi2 = 0;
  for (let r = 0; r < rowLabels.length; r++) {
    for (let c = 0; c < colLabels.length; c++) {
      const expected = (rowSums[r] * colSums[c]) / (n || 1);
      if (expected > 0) {
        const diff = matrix[r][c] - expected;
        chi2 += (diff * diff) / expected;
      }
    }
  }

  const df = Math.max(1, (rowLabels.length - 1) * (colLabels.length - 1));
  const p = chiSquareRightTailP(chi2, df);
  const minDim = Math.max(1, Math.min(rowLabels.length - 1, colLabels.length - 1));
  const cramersV = n > 0 ? Math.sqrt(chi2 / (n * minDim)) : 0;

  return {
    varA,
    varB,
    n,
    rowLabels,
    colLabels,
    matrix,
    chi2,
    df,
    p,
    cramersV,
    significant: p < 0.05,
  };
}

export function computeSimpleRegression(
  x: number[],
  y: number[],
  predictor: string,
  outcome: string
): SimpleRegressionResult {
  const n = Math.min(x.length, y.length);
  const xs = x.slice(0, n);
  const ys = y.slice(0, n);
  const mx = mean(xs);
  const my = mean(ys);

  let sxx = 0;
  let sxy = 0;
  let syy = 0;
  for (let i = 0; i < n; i++) {
    const dx = xs[i] - mx;
    const dy = ys[i] - my;
    sxx += dx * dx;
    sxy += dx * dy;
    syy += dy * dy;
  }

  const slope = sxx > 0 ? sxy / sxx : 0;
  const intercept = my - slope * mx;
  let sse = 0;
  for (let i = 0; i < n; i++) {
    const err = ys[i] - (intercept + slope * xs[i]);
    sse += err * err;
  }

  const df = Math.max(1, n - 2);
  const mse = sse / df;
  const seSlope = sxx > 0 ? Math.sqrt(mse / sxx) : 0;
  const t = seSlope > 0 ? slope / seSlope : 0;
  const p = mse === 0 && sxx > 0 ? 0 : studentTTwoTailedP(t, df);
  const rSquared = syy > 0 ? Math.max(0, Math.min(1, 1 - sse / syy)) : 0;
  const adjRSquared = n > 2 ? 1 - ((1 - rSquared) * (n - 1)) / (n - 2) : rSquared;
  const ssr = Math.max(0, syy - sse);
  const fStat = mse > 0 ? ssr / mse : ssr > 0 ? 1e6 : 0;

  return {
    predictor,
    outcome,
    n,
    intercept,
    slope,
    seSlope,
    t,
    df,
    p,
    rSquared,
    adjRSquared,
    fStat,
    significant: p < 0.05,
  };
}

export function runFullAutoAnalysis(
  rows: Record<string, unknown>[],
  datasetName: string
): FullAnalysisResult {
  const profiles = profileDataset(rows);
  const numericCols = profiles.filter((p) => p.type === 'numeric' || p.type === 'likert').map((p) => p.name);
  const likertCols = profiles.filter((p) => p.type === 'likert').map((p) => p.name);
  const binaryCols = profiles.filter((p) => p.type === 'binaryGroup').map((p) => p.name);
  const multiCols = profiles.filter((p) => p.type === 'multiGroup').map((p) => p.name);

  // Build composite scale mean if >= 3 Likert items exist
  const workingRows = rows.map((r) => ({ ...r }));
  const scaleMeanName = likertCols.length >= 3 ? 'Scale_Mean_Composite' : null;
  if (scaleMeanName) {
    for (const r of workingRows) {
      const vals = likertCols
        .map((c) => parseNumericValue(r[c]))
        .filter((v): v is number => v !== null);
      if (vals.length === likertCols.length) {
        r[scaleMeanName] = Number(mean(vals).toFixed(4));
      } else {
        r[scaleMeanName] = null;
      }
    }
  }

  // Primary continuous variables (prefer continuous numeric + composite scale score)
  const continuousCols = profiles.filter((p) => p.type === 'numeric').map((p) => p.name);
  const dependentVars = [
    ...(scaleMeanName ? [scaleMeanName] : []),
    ...continuousCols,
  ];
  const descriptiveVars = [...dependentVars, ...likertCols.slice(0, 12)].filter(
    (v, i, arr) => arr.indexOf(v) === i
  );

  const descriptives: DescriptiveResult[] = descriptiveVars.map((col) => {
    const vals: number[] = [];
    let missing = 0;
    for (const r of workingRows) {
      const num = parseNumericValue(r[col]);
      if (num === null) missing++;
      else vals.push(num);
    }
    return computeDescriptive(vals, col, missing);
  });

  // Cronbach's Alpha for Likert items (listwise deletion)
  let reliability: ReliabilityResult | null = null;
  if (likertCols.length >= 2) {
    const matrix: number[][] = [];
    for (const r of workingRows) {
      const nums = likertCols.map((c) => parseNumericValue(r[c]));
      if (nums.every((v): v is number => v !== null)) {
        matrix.push(nums);
      }
    }
    if (matrix.length >= 5) {
      reliability = computeCronbachAlpha(matrix, likertCols);
    }
  }

  // Target dependent variables for group tests (up to 4 clean variables)
  const testTargets = (dependentVars.length > 0 ? dependentVars : numericCols).slice(0, 4);

  // Two-group tests (Welch t + Mann-Whitney U)
  const twoGroupTests: TwoGroupComparison[] = [];
  for (const gCol of binaryCols.slice(0, 2)) {
    for (const dCol of testTargets) {
      const map = new Map<string, number[]>();
      for (const r of workingRows) {
        const gRaw = r[gCol];
        const dVal = parseNumericValue(r[dCol]);
        if (gRaw === null || gRaw === undefined || String(gRaw).trim() === '' || dVal === null) continue;
        const key = String(gRaw).trim();
        if (!map.has(key)) map.set(key, []);
        map.get(key)!.push(dVal);
      }
      const entries = Array.from(map.entries()).filter(([, vals]) => vals.length >= 3);
      if (entries.length === 2) {
        twoGroupTests.push(
          computeTwoGroupComparison(entries[0][1], entries[1][1], entries[0][0], entries[1][0], dCol, gCol)
        );
      }
    }
  }

  // Multi-group tests (ANOVA + Kruskal-Wallis)
  const multiGroupTests: MultiGroupComparison[] = [];
  for (const gCol of multiCols.slice(0, 2)) {
    for (const dCol of testTargets) {
      const map = new Map<string, number[]>();
      for (const r of workingRows) {
        const gRaw = r[gCol];
        const dVal = parseNumericValue(r[dCol]);
        if (gRaw === null || gRaw === undefined || String(gRaw).trim() === '' || dVal === null) continue;
        const key = String(gRaw).trim();
        if (!map.has(key)) map.set(key, []);
        map.get(key)!.push(dVal);
      }
      const groups = Array.from(map.entries())
        .filter(([, vals]) => vals.length >= 3)
        .map(([name, values]) => ({ name, values }));
      if (groups.length >= 3) {
        multiGroupTests.push(computeAnovaAndKruskal(groups, dCol, gCol));
      }
    }
  }

  // Pairwise Correlations (up to 6 vars -> up to 15 pairs)
  const corrVars = (dependentVars.length >= 2 ? dependentVars : [...dependentVars, ...likertCols]).slice(0, 6);
  const correlations: CorrelationPair[] = [];
  for (let i = 0; i < corrVars.length; i++) {
    for (let j = i + 1; j < corrVars.length; j++) {
      const xs: number[] = [];
      const ys: number[] = [];
      for (const r of workingRows) {
        const vx = parseNumericValue(r[corrVars[i]]);
        const vy = parseNumericValue(r[corrVars[j]]);
        if (vx !== null && vy !== null) {
          xs.push(vx);
          ys.push(vy);
        }
      }
      if (xs.length >= 5) {
        correlations.push(computeCorrelation(xs, ys, corrVars[i], corrVars[j]));
      }
    }
  }

  // Chi-Square tests across binary/multi categorical columns
  const catCols = [...binaryCols, ...multiCols].slice(0, 3);
  const chiSquares: ChiSquareResult[] = [];
  for (let i = 0; i < catCols.length; i++) {
    for (let j = i + 1; j < catCols.length; j++) {
      const a: string[] = [];
      const b: string[] = [];
      for (const r of workingRows) {
        const va = r[catCols[i]];
        const vb = r[catCols[j]];
        if (va === null || va === undefined || vb === null || vb === undefined) continue;
        const sa = String(va).trim();
        const sb = String(vb).trim();
        if (sa && sb) {
          a.push(sa);
          b.push(sb);
        }
      }
      if (a.length >= 10) {
        chiSquares.push(computeChiSquare(a, b, catCols[i], catCols[j]));
      }
    }
  }

  // Simple OLS Regressions for strongest correlated pairs
  const regressions: SimpleRegressionResult[] = [];
  const sortedCorrs = [...correlations].sort((a, b) => Math.abs(b.pearsonR) - Math.abs(a.pearsonR));
  for (const pair of sortedCorrs.slice(0, 3)) {
    const xs: number[] = [];
    const ys: number[] = [];
    for (const r of workingRows) {
      const vx = parseNumericValue(r[pair.varX]);
      const vy = parseNumericValue(r[pair.varY]);
      if (vx !== null && vy !== null) {
        xs.push(vx);
        ys.push(vy);
      }
    }
    if (xs.length >= 10) {
      regressions.push(computeSimpleRegression(xs, ys, pair.varX, pair.varY));
    }
  }

  return {
    datasetName,
    rowCount: rows.length,
    columnCount: profiles.length,
    profiles,
    descriptives,
    reliability,
    twoGroupTests,
    multiGroupTests,
    correlations,
    chiSquares,
    regressions,
  };
}
