/**
 * Statistical Analysis Utility
 * For A/B testing significance calculations
 */

export interface TTestResult {
  tStatistic: number;
  pValue: number;
  degreesOfFreedom: number;
  isSignificant: boolean;
  confidenceLevel: number;
}

export interface ChiSquareResult {
  chiSquare: number;
  pValue: number;
  degreesOfFreedom: number;
  isSignificant: boolean;
}

export interface ZTestResult {
  zScore: number;
  pValue: number;
  isSignificant: boolean;
  confidenceLevel: number;
}

export class StatisticalAnalysis {
  /**
   * Calculate mean (average)
   */
  static mean(values: number[]): number {
    if (values.length === 0) return 0;
    const sum = values.reduce((a, b) => a + b, 0);
    return sum / values.length;
  }

  /**
   * Calculate standard deviation
   */
  static standardDeviation(values: number[]): number {
    if (values.length === 0) return 0;
    const avg = this.mean(values);
    const squareDiffs = values.map((value) => Math.pow(value - avg, 2));
    const avgSquareDiff = this.mean(squareDiffs);
    return Math.sqrt(avgSquareDiff);
  }

  /**
   * Calculate standard error
   */
  static standardError(values: number[]): number {
    if (values.length === 0) return 0;
    return this.standardDeviation(values) / Math.sqrt(values.length);
  }

  /**
   * Two-sample t-test for comparing means
   */
  static tTest(
    sample1: number[],
    sample2: number[],
    confidenceLevel: number = 0.95,
  ): TTestResult {
    const mean1 = this.mean(sample1);
    const mean2 = this.mean(sample2);
    const n1 = sample1.length;
    const n2 = sample2.length;

    // Calculate pooled standard deviation
    const sd1 = this.standardDeviation(sample1);
    const sd2 = this.standardDeviation(sample2);

    const pooledSD = Math.sqrt(
      ((n1 - 1) * sd1 * sd1 + (n2 - 1) * sd2 * sd2) / (n1 + n2 - 2),
    );

    // Calculate t-statistic
    const tStatistic =
      (mean1 - mean2) / (pooledSD * Math.sqrt(1 / n1 + 1 / n2));

    const degreesOfFreedom = n1 + n2 - 2;

    // Approximate p-value (two-tailed)
    const pValue = this.approximatePValue(Math.abs(tStatistic), degreesOfFreedom);

    const alpha = 1 - confidenceLevel;
    const isSignificant = pValue < alpha;

    return {
      tStatistic,
      pValue,
      degreesOfFreedom,
      isSignificant,
      confidenceLevel,
    };
  }

  /**
   * Z-test for proportions (e.g., conversion rates)
   */
  static zTestProportions(
    successes1: number,
    total1: number,
    successes2: number,
    total2: number,
    confidenceLevel: number = 0.95,
  ): ZTestResult {
    if (total1 === 0 || total2 === 0) {
      return {
        zScore: 0,
        pValue: 1,
        isSignificant: false,
        confidenceLevel,
      };
    }

    const p1 = successes1 / total1;
    const p2 = successes2 / total2;

    // Pooled proportion
    const pPooled = (successes1 + successes2) / (total1 + total2);

    // Standard error
    const se = Math.sqrt(pPooled * (1 - pPooled) * (1 / total1 + 1 / total2));

    // Z-score
    const zScore = se === 0 ? 0 : (p1 - p2) / se;

    // Two-tailed p-value
    const pValue = 2 * (1 - this.normalCDF(Math.abs(zScore)));

    const alpha = 1 - confidenceLevel;
    const isSignificant = pValue < alpha;

    return {
      zScore,
      pValue,
      isSignificant,
      confidenceLevel,
    };
  }

  /**
   * Calculate effect size (Cohen's d)
   */
  static cohensD(sample1: number[], sample2: number[]): number {
    const mean1 = this.mean(sample1);
    const mean2 = this.mean(sample2);
    const n1 = sample1.length;
    const n2 = sample2.length;

    const sd1 = this.standardDeviation(sample1);
    const sd2 = this.standardDeviation(sample2);

    // Pooled standard deviation
    const pooledSD = Math.sqrt(
      ((n1 - 1) * sd1 * sd1 + (n2 - 1) * sd2 * sd2) / (n1 + n2 - 2),
    );

    return pooledSD === 0 ? 0 : (mean1 - mean2) / pooledSD;
  }

  /**
   * Calculate confidence interval for proportion
   */
  static confidenceIntervalProportion(
    successes: number,
    total: number,
    confidenceLevel: number = 0.95,
  ): { lower: number; upper: number } {
    if (total === 0) return { lower: 0, upper: 0 };

    const p = successes / total;
    const zScore = this.getZScore(confidenceLevel);
    const margin = zScore * Math.sqrt((p * (1 - p)) / total);

    return {
      lower: Math.max(0, p - margin),
      upper: Math.min(1, p + margin),
    };
  }

  /**
   * Calculate required sample size for desired power
   */
  static requiredSampleSize(
    baselineRate: number,
    minimumDetectableEffect: number,
    alpha: number = 0.05,
    power: number = 0.8,
  ): number {
    // Simplified formula for proportion comparison
    const p1 = baselineRate;
    const p2 = baselineRate * (1 + minimumDetectableEffect);

    const zAlpha = this.getZScore(1 - alpha / 2);
    const zBeta = this.getZScore(power);

    const numerator =
      Math.pow(zAlpha + zBeta, 2) *
      (p1 * (1 - p1) + p2 * (1 - p2));
    const denominator = Math.pow(p2 - p1, 2);

    return Math.ceil(numerator / denominator);
  }

  /**
   * Calculate percentage improvement
   */
  static percentageImprovement(
    controlValue: number,
    variantValue: number,
  ): number {
    if (controlValue === 0) return variantValue > 0 ? 100 : 0;
    return ((variantValue - controlValue) / controlValue) * 100;
  }

  /**
   * Chi-square test for independence
   */
  static chiSquareTest(
    observed: number[][],
    confidenceLevel: number = 0.95,
  ): ChiSquareResult {
    const rows = observed.length;
    const cols = observed[0].length;

    // Calculate totals
    const rowTotals = observed.map((row) =>
      row.reduce((sum, val) => sum + val, 0),
    );
    const colTotals = observed[0].map((_, colIndex) =>
      observed.reduce((sum, row) => sum + row[colIndex], 0),
    );
    const grandTotal = rowTotals.reduce((sum, val) => sum + val, 0);

    // Calculate expected frequencies
    const expected: number[][] = [];
    for (let i = 0; i < rows; i++) {
      expected[i] = [];
      for (let j = 0; j < cols; j++) {
        expected[i][j] = (rowTotals[i] * colTotals[j]) / grandTotal;
      }
    }

    // Calculate chi-square statistic
    let chiSquare = 0;
    for (let i = 0; i < rows; i++) {
      for (let j = 0; j < cols; j++) {
        const diff = observed[i][j] - expected[i][j];
        chiSquare += (diff * diff) / expected[i][j];
      }
    }

    const degreesOfFreedom = (rows - 1) * (cols - 1);
    const pValue = this.chiSquarePValue(chiSquare, degreesOfFreedom);

    const alpha = 1 - confidenceLevel;
    const isSignificant = pValue < alpha;

    return {
      chiSquare,
      pValue,
      degreesOfFreedom,
      isSignificant,
    };
  }

  /**
   * Normal CDF (cumulative distribution function)
   * Approximation using error function
   */
  private static normalCDF(x: number): number {
    return 0.5 * (1 + this.erf(x / Math.sqrt(2)));
  }

  /**
   * Error function approximation
   */
  private static erf(x: number): number {
    // Abramowitz and Stegun approximation
    const sign = x >= 0 ? 1 : -1;
    x = Math.abs(x);

    const a1 = 0.254829592;
    const a2 = -0.284496736;
    const a3 = 1.421413741;
    const a4 = -1.453152027;
    const a5 = 1.061405429;
    const p = 0.3275911;

    const t = 1 / (1 + p * x);
    const y =
      1 - ((((a5 * t + a4) * t + a3) * t + a2) * t + a1) * t * Math.exp(-x * x);

    return sign * y;
  }

  /**
   * Get z-score for confidence level
   */
  private static getZScore(confidenceLevel: number): number {
    // Common z-scores
    const zScores: Record<number, number> = {
      0.90: 1.645,
      0.95: 1.96,
      0.99: 2.576,
      0.999: 3.291,
    };

    return zScores[confidenceLevel] || 1.96; // Default to 95%
  }

  /**
   * Approximate p-value from t-statistic
   * Using normal approximation for large df
   */
  private static approximatePValue(t: number, df: number): number {
    if (df > 30) {
      // Use normal approximation for large df
      return 2 * (1 - this.normalCDF(Math.abs(t)));
    }

    // Simplified approximation for small df
    // In production, use a proper t-distribution library
    const p = Math.exp(-0.5 * t * t * (1 + 0.5 / df)) / Math.sqrt(2 * Math.PI);
    return 2 * p;
  }

  /**
   * Approximate p-value for chi-square test
   */
  private static chiSquarePValue(chiSquare: number, df: number): number {
    // Simplified approximation
    // In production, use a proper chi-square distribution library
    if (df === 1) {
      return 2 * (1 - this.normalCDF(Math.sqrt(chiSquare)));
    }

    // Wilson-Hilferty transformation
    const z = Math.pow(chiSquare / df, 1 / 3) - (1 - 2 / (9 * df));
    const denominator = Math.sqrt(2 / (9 * df));
    const normalZ = z / denominator;

    return 1 - this.normalCDF(normalZ);
  }

  /**
   * Interpret effect size
   */
  static interpretEffectSize(d: number): string {
    const absD = Math.abs(d);
    if (absD < 0.2) return 'negligible';
    if (absD < 0.5) return 'small';
    if (absD < 0.8) return 'medium';
    return 'large';
  }

  /**
   * Calculate Bayesian probability of being best
   * Simplified Beta distribution approach
   */
  static bayesianProbability(
    successes: number,
    trials: number,
    competitorSuccesses: number,
    competitorTrials: number,
    simulations: number = 10000,
  ): number {
    // Monte Carlo simulation
    let wins = 0;

    for (let i = 0; i < simulations; i++) {
      const sample1 = this.betaSample(successes + 1, trials - successes + 1);
      const sample2 = this.betaSample(
        competitorSuccesses + 1,
        competitorTrials - competitorSuccesses + 1,
      );

      if (sample1 > sample2) wins++;
    }

    return wins / simulations;
  }

  /**
   * Sample from Beta distribution
   * Using simplified method
   */
  private static betaSample(alpha: number, beta: number): number {
    // Simplified: use normal approximation for large alpha, beta
    const mean = alpha / (alpha + beta);
    const variance = (alpha * beta) / (Math.pow(alpha + beta, 2) * (alpha + beta + 1));
    const stdDev = Math.sqrt(variance);

    // Box-Muller transform for normal random variable
    const u1 = Math.random();
    const u2 = Math.random();
    const randNormal = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);

    return Math.max(0, Math.min(1, mean + randNormal * stdDev));
  }
}
