const mongoose = require("mongoose");
const Anomaly = require("../models/Anomaly");
const Transaction = require("../models/Transaction");
const { findAnomalies } = require("./anomalyDetector");

/**
 * Format explainable detection reason based on statistical algorithm output.
 */
function buildDetectionReason(tx) {
  const z = Number(tx.zScore || 0);
  const ratio = Number(tx.patternRatio || 1);
  const risk = (tx.riskLevel || "Medium").toUpperCase();

  if (risk === "HIGH" || z >= 2.6 || ratio >= 3.0) {
    if (ratio >= 3.0) {
      return `Spending multiplier (${ratio.toFixed(2)}×) exceeds High-Risk threshold (≥ 3.00× category baseline average).`;
    }
    return `Statistical Z-Score (${z.toFixed(2)}) exceeds High-Risk threshold (≥ 2.60 standard deviations from category mean).`;
  }

  if (ratio >= 1.6) {
    return `Spending multiplier (${ratio.toFixed(2)}×) exceeds Medium-Risk threshold (≥ 1.60× category baseline average).`;
  }
  return `Statistical Z-Score (${z.toFixed(2)}) exceeds Medium-Risk threshold (≥ 1.80 standard deviations from category mean).`;
}

/**
 * Core detection & synchronization helper for an authenticated user.
 * Upserts detected anomalies (preserving existing 'reviewed'/'dismissed' statuses)
 * and cleans up stale 'new' anomaly records.
 */
async function syncUserAnomalies(firebaseUid) {
  if (!firebaseUid) return [];

  // 1. Fetch real user transactions
  const transactions = await Transaction.find({ firebaseUid })
    .sort({ date: -1, createdAt: -1 })
    .lean();

  if (!transactions || transactions.length === 0) {
    // If user has no transactions, remove any leftover unreviewed anomaly records
    await Anomaly.deleteMany({ firebaseUid, status: "new" });
    return [];
  }

  // 2. Run existing statistical detection algorithm against actual transaction records
  const detected = findAnomalies(transactions);
  const detectedTxIds = [];

  // 3. Upsert genuine anomalies into MongoDB Atlas anomalies collection
  for (const t of detected) {
    const txId = t._id ? t._id.toString() : t.id;
    detectedTxIds.push(new mongoose.Types.ObjectId(txId));

    const reason = buildDetectionReason(t);
    const severity = (t.riskLevel || "medium").toLowerCase();
    const anomalyType =
      severity === "high" ? "High-Risk Spike" : "Medium-Risk Outlier";

    await Anomaly.findOneAndUpdate(
      { firebaseUid, transactionId: txId },
      {
        $set: {
          firebaseUid,
          transactionId: txId,
          description: t.description || "Untitled expense",
          amount: Number(t.amount) || 0,
          category: t.category || "Other",
          date: t.date,
          anomalyType,
          severity,
          detectionReason: reason,
          score: Number(t.zScore || 0),
          patternRatio: Number(t.patternRatio || 1),
          detectedAt: new Date(),
        },
        $setOnInsert: {
          status: "new",
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
  }

  // 4. Clean up stale 'new' anomaly records for transactions that are no longer anomalous or were deleted
  await Anomaly.deleteMany({
    firebaseUid,
    status: "new",
    transactionId: { $nin: detectedTxIds },
  });

  // 5. Return all persisted anomalies for the user
  const allSaved = await Anomaly.find({ firebaseUid })
    .sort({ date: -1, createdAt: -1 })
    .lean({ virtuals: true });

  return allSaved.map((a) => ({
    id: a._id ? a._id.toString() : a.id,
    transactionId: a.transactionId ? a.transactionId.toString() : "",
    description: a.description,
    amount: a.amount,
    category: a.category,
    date: a.date,
    anomalyType: a.anomalyType || "Statistical Outlier",
    severity: (a.severity || "medium").toLowerCase(),
    risk: (a.severity || "medium").toLowerCase(),
    riskLevel: (a.severity || "medium").toUpperCase(),
    detectionReason: a.detectionReason,
    score: a.score || 0,
    zScore: a.score || 0,
    patternRatio: a.patternRatio || 1,
    ratio: a.patternRatio || 1,
    status: (a.status || "new").toLowerCase(),
    detectedAt: a.detectedAt,
    createdAt: a.createdAt,
    updatedAt: a.updatedAt,
  }));
}

module.exports = {
  buildDetectionReason,
  syncUserAnomalies,
};
