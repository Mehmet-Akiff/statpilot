import { describe, it, expect } from 'vitest';
import {
  normalCdf,
  normalTwoTailedP,
  studentTTwoTailedP,
  fDistRightTailP,
  chiSquareRightTailP,
} from '../distributions.ts';

describe('statistical distribution p-values', () => {
  it('computes accurate standard normal CDF and two-tailed p-values', () => {
    expect(normalCdf(0)).toBeCloseTo(0.5, 6);
    expect(normalCdf(1.959964)).toBeCloseTo(0.975, 4);
    expect(normalTwoTailedP(1.959964)).toBeCloseTo(0.05, 4);
    expect(normalTwoTailedP(2.575829)).toBeCloseTo(0.01, 4);
  });

  it('computes accurate Student t two-tailed p-values', () => {
    expect(studentTTwoTailedP(0, 20)).toBeCloseTo(1.0, 6);
    expect(studentTTwoTailedP(1.984, 100)).toBeCloseTo(0.05, 3);
    expect(studentTTwoTailedP(2.576, 1000)).toBeCloseTo(0.0101, 3);
    expect(studentTTwoTailedP(-2.086, 20)).toBeCloseTo(0.05, 3);
  });

  it('computes accurate F-distribution right-tail p-values', () => {
    expect(fDistRightTailP(3.098, 2, 90)).toBeCloseTo(0.05, 3);
    expect(fDistRightTailP(0, 3, 40)).toBeCloseTo(1.0, 6);
    expect(fDistRightTailP(4.849, 2, 90)).toBeCloseTo(0.01, 3);
  });

  it('computes accurate Chi-Square right-tail p-values', () => {
    expect(chiSquareRightTailP(0, 1)).toBeCloseTo(1.0, 6);
    expect(chiSquareRightTailP(3.841459, 1)).toBeCloseTo(0.05, 4);
    expect(chiSquareRightTailP(5.991465, 2)).toBeCloseTo(0.05, 4);
    expect(chiSquareRightTailP(9.21034, 2)).toBeCloseTo(0.01, 4);
  });
});
