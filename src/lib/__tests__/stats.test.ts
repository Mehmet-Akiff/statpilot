import { describe, it, expect } from 'vitest';
import {
  computeDescriptive,
  computeCronbachAlpha,
  computeTwoGroupComparison,
  computeAnovaAndKruskal,
  computeCorrelation,
  computeChiSquare,
  computeSimpleRegression,
  runFullAutoAnalysis,
} from '../stats.ts';
import { generateApaReport } from '../apaReport.ts';
import { getSampleDataset } from '../sampleDatasets.ts';

describe('core statistical engine', () => {
  it('computes descriptive statistics accurately', () => {
    const res = computeDescriptive([2, 4, 4, 4, 5, 5, 7, 9], 'score');
    expect(res.n).toBe(8);
    expect(res.mean).toBeCloseTo(5.0, 5);
    expect(res.sd).toBeCloseTo(Math.sqrt(32 / 7), 5);
    expect(res.median).toBeCloseTo(4.5, 5);
    expect(res.min).toBe(2);
    expect(res.max).toBe(9);
    expect(res.isNormal).toBe(true);
  });

  it('computes Cronbach alpha accurately for a consistent Likert scale', () => {
    const matrix = [
      [1, 1, 2, 1],
      [2, 2, 2, 3],
      [3, 3, 4, 3],
      [4, 4, 4, 5],
      [5, 5, 5, 4],
      [4, 5, 4, 5],
    ];
    const res = computeCronbachAlpha(matrix, ['Q1', 'Q2', 'Q3', 'Q4']);
    expect(res.k).toBe(4);
    expect(res.n).toBe(6);
    expect(res.alpha).toBeGreaterThan(0.92);
    expect(res.itemStats).toHaveLength(4);
  });

  it('detects significant two-group differences via Welch t-test and Mann-Whitney U', () => {
    const groupA = [10, 12, 11, 13, 12, 14, 11, 13];
    const groupB = [20, 22, 21, 24, 19, 23, 21, 22];
    const res = computeTwoGroupComparison(groupA, groupB, 'Control', 'Treatment', 'score', 'group');
    expect(res.welchT.significant).toBe(true);
    expect(res.welchT.p).toBeLessThan(0.001);
    expect(Math.abs(res.welchT.cohensD)).toBeGreaterThan(2.0);
    expect(res.mannWhitney.significant).toBe(true);
    expect(res.mannWhitney.p).toBeLessThan(0.01);
  });

  it('computes One-Way ANOVA and Kruskal-Wallis accurately', () => {
    const groups = [
      { name: 'G1', values: [1, 2, 2, 3, 2] },
      { name: 'G2', values: [5, 6, 5, 7, 6] },
      { name: 'G3', values: [9, 10, 11, 10, 9] },
    ];
    const res = computeAnovaAndKruskal(groups, 'score', 'cohort');
    expect(res.anova.f).toBeGreaterThan(50);
    expect(res.anova.dfBetween).toBe(2);
    expect(res.anova.dfWithin).toBe(12);
    expect(res.anova.p).toBeLessThan(0.001);
    expect(res.anova.etaSquared).toBeGreaterThan(0.85);
    expect(res.kruskalWallis.h).toBeGreaterThan(10);
    expect(res.kruskalWallis.p).toBeLessThan(0.01);
  });

  it('computes Pearson r, Spearman rho, Chi-Square, and OLS regression', () => {
    const x = [1, 2, 3, 4, 5, 6, 7, 8];
    const y = [3, 5, 7, 9, 11, 13, 15, 17];
    const corr = computeCorrelation(x, y, 'X', 'Y');
    expect(corr.pearsonR).toBeCloseTo(1.0, 5);
    expect(corr.spearmanRho).toBeCloseTo(1.0, 5);

    const reg = computeSimpleRegression(x, y, 'X', 'Y');
    expect(reg.intercept).toBeCloseTo(1.0, 5);
    expect(reg.slope).toBeCloseTo(2.0, 5);
    expect(reg.rSquared).toBeCloseTo(1.0, 5);

    const colA = ['A', 'A', 'A', 'A', 'A', 'B', 'B', 'B', 'B', 'B'];
    const colB = ['Y', 'Y', 'Y', 'Y', 'N', 'N', 'N', 'N', 'N', 'Y'];
    const chi = computeChiSquare(colA, colB, 'ColA', 'ColB');
    expect(chi.df).toBe(1);
    expect(chi.chi2).toBeCloseTo(3.6, 5);
    expect(chi.cramersV).toBeCloseTo(0.6, 5);
  });

  it('runs end-to-end auto analysis and produces Turkish & English APA 7 reports on sample datasets', () => {
    const trSample = getSampleDataset('tr');
    const trAnalysis = runFullAutoAnalysis(trSample.rows, trSample.title);
    expect(trAnalysis.rowCount).toBe(120);
    expect(trAnalysis.reliability).not.toBeNull();
    expect(trAnalysis.reliability!.alpha).toBeGreaterThan(0.7);
    expect(trAnalysis.twoGroupTests.length).toBeGreaterThan(0);
    expect(trAnalysis.multiGroupTests.length).toBeGreaterThan(0);
    expect(trAnalysis.correlations.length).toBeGreaterThan(0);
    expect(trAnalysis.regressions.length).toBeGreaterThan(0);

    const trApa = generateApaReport(trAnalysis, 'tr');
    const enApa = generateApaReport(trAnalysis, 'en');
    expect(trApa.length).toBeGreaterThanOrEqual(4);
    expect(enApa.length).toBeGreaterThanOrEqual(4);
    expect(trApa[0].isFreePreview).toBe(true);
    expect(trApa.some((s) => s.paragraphs.join(' ').includes('Cronbach'))).toBe(true);
  });
});
