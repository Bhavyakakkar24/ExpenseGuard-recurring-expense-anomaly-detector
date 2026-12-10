/**
 * Compute category baseline stats & calculation breakdown for a transaction,
 * matching CE2/server/utils/anomalyDetector.js criteria.
 */
export function computeAnomalyBreakdown(tx, allTransactions = []) {
  const cat = (tx?.category || "Other").trim();
  const amount = Number(tx?.amount) || 0;
  const catLower = cat.toLowerCase();

  const catTxs = allTransactions.filter(
    (item) => (item.category || "Other").trim().toLowerCase() === catLower
  );
  const catAmounts = catTxs.map((item) => Number(item.amount) || 0);

  let mean = 0;
  let sd = 0;
  if (catAmounts.length > 0) {
    mean = catAmounts.reduce((sum, v) => sum + v, 0) / catAmounts.length;
    const variance =
      catAmounts.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / catAmounts.length;
    sd = Math.sqrt(variance);
  }

  let zScore = Number(tx?.zScore ?? tx?.score ?? tx?.anomalyMetadata?.zScore ?? 0);
  let patternRatio = Number(
    tx?.patternRatio ?? tx?.ratio ?? tx?.anomalyMetadata?.patternRatio ?? 1
  );

  if (!Number.isFinite(zScore)) zScore = 0;
  if (!Number.isFinite(patternRatio)) patternRatio = 1;

  if (catAmounts.length >= 2 && zScore === 0 && sd > 0) {
    zScore = (amount - mean) / sd;
  }
  if (catAmounts.length > 0 && patternRatio === 1 && mean > 0) {
    patternRatio = amount / mean;
  }

  const riskLevel = (
    tx?.riskLevel ||
    tx?.severity ||
    tx?.anomalyMetadata?.riskLevel ||
    "Normal"
  ).toUpperCase();

  const reason =
    tx?.detectionReason ||
    (patternRatio >= 3.0
      ? `Spending multiplier (${patternRatio.toFixed(2)}×) exceeds High-Risk threshold (≥ 3.00× category baseline average).`
      : Math.abs(zScore) >= 2.6
        ? `Statistical Z-Score (${zScore.toFixed(2)}) exceeds High-Risk threshold (≥ 2.60σ).`
        : patternRatio >= 1.6
          ? `Spending multiplier (${patternRatio.toFixed(2)}×) exceeds Medium-Risk threshold (≥ 1.60× category baseline average).`
          : `Statistical Z-Score (${zScore.toFixed(2)}) exceeds Medium-Risk threshold (≥ 1.80σ).`);

  return {
    category: cat,
    historyCount: catTxs.length,
    categoryMean: mean,
    stdDev: sd,
    deviation: amount - mean,
    zScore,
    patternRatio,
    riskLevel,
    reason,
  };
}
