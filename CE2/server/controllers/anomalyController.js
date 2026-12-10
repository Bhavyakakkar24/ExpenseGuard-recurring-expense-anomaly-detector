const mongoose = require("mongoose");
const Anomaly = require("../models/Anomaly");
const Transaction = require("../models/Transaction");
const { syncUserAnomalies } = require("../utils/anomalySync");
const { broadcastToUser } = require("../utils/realtime");

function formatAnomalyDto(a) {
  const severity = (a.severity || "medium").toLowerCase();
  return {
    id: a._id ? a._id.toString() : a.id,
    transactionId: a.transactionId ? a.transactionId.toString() : "",
    description: a.description,
    amount: a.amount,
    category: a.category,
    date: a.date,
    anomalyType: a.anomalyType || "Statistical Outlier",
    severity,
    risk: severity,
    riskLevel: severity.toUpperCase(),
    detectionReason: a.detectionReason,
    score: a.score || 0,
    zScore: a.score || 0,
    patternRatio: a.patternRatio || 1,
    ratio: a.patternRatio || 1,
    status: (a.status || "new").toLowerCase(),
    detectedAt: a.detectedAt,
    createdAt: a.createdAt,
    updatedAt: a.updatedAt,
  };
}

/**
 * Retrieve authenticated user's persisted anomalies.
 */
async function getAnomalies(req, res, next) {
  try {
    const filter = { firebaseUid: req.user.uid };

    if (req.query.status) {
      filter.status = String(req.query.status).trim().toLowerCase();
    }
    if (req.query.severity) {
      filter.severity = String(req.query.severity).trim().toLowerCase();
    }

    let records = await Anomaly.find(filter)
      .sort({ date: -1, createdAt: -1 })
      .lean({ virtuals: true });

    // Auto-sync on initial access if database collection is empty but user has transactions
    if (records.length === 0 && !req.query.status && !req.query.severity) {
      const txCount = await Transaction.countDocuments({ firebaseUid: req.user.uid });
      if (txCount > 0) {
        records = await syncUserAnomalies(req.user.uid);
      }
    }

    const normalized = records.map(formatAnomalyDto);

    return res.status(200).json({
      success: true,
      count: normalized.length,
      data: normalized,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Run detection against transactions and persist anomalies to MongoDB.
 */
async function detectAnomalies(req, res, next) {
  try {
    const anomalies = await syncUserAnomalies(req.user.uid);

    broadcastToUser(req.user.uid, {
      type: "ANOMALIES_SYNCED",
      count: anomalies.length,
    });

    return res.status(200).json({
      success: true,
      message: `Anomaly detection completed (${anomalies.length} anomal${anomalies.length === 1 ? "y" : "ies"} persisted)`,
      count: anomalies.length,
      data: anomalies,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Retrieve a single anomaly owned by authenticated user.
 */
async function getAnomalyById(req, res, next) {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        error: "Invalid anomaly ID format",
      });
    }

    const anomaly = await Anomaly.findOne({
      _id: id,
      firebaseUid: req.user.uid,
    }).lean({ virtuals: true });

    if (!anomaly) {
      return res.status(404).json({
        success: false,
        error: "Anomaly record not found or you are not authorized to view it",
      });
    }

    return res.status(200).json({
      success: true,
      data: formatAnomalyDto(anomaly),
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Update anomaly review status (new, reviewed, dismissed).
 */
async function updateAnomalyStatus(req, res, next) {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        error: "Invalid anomaly ID format",
      });
    }

    const status = req.body.status ? String(req.body.status).trim().toLowerCase() : "";
    const allowedStatuses = ["new", "reviewed", "dismissed"];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        error: `Invalid status. Allowed values are: ${allowedStatuses.join(", ")}`,
      });
    }

    const updated = await Anomaly.findOneAndUpdate(
      { _id: id, firebaseUid: req.user.uid },
      { $set: { status } },
      { new: true, runValidators: true }
    );

    if (!updated) {
      return res.status(404).json({
        success: false,
        error: "Anomaly record not found or you are not authorized to update it",
      });
    }

    const jsonResult = updated.toJSON();

    broadcastToUser(req.user.uid, {
      type: "ANOMALY_UPDATED",
      anomaly: jsonResult,
    });

    return res.status(200).json({
      success: true,
      message: `Anomaly status updated to '${status}'`,
      data: jsonResult,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Delete/dismiss an anomaly record from MongoDB (preserves transaction).
 */
async function deleteAnomaly(req, res, next) {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        error: "Invalid anomaly ID format",
      });
    }

    const deleted = await Anomaly.findOneAndDelete({
      _id: id,
      firebaseUid: req.user.uid,
    });

    if (!deleted) {
      return res.status(404).json({
        success: false,
        error: "Anomaly record not found or you are not authorized to delete it",
      });
    }

    broadcastToUser(req.user.uid, {
      type: "ANOMALY_DELETED",
      id,
    });

    return res.status(200).json({
      success: true,
      message: "Anomaly record dismissed from MongoDB Atlas (transaction preserved)",
      id,
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getAnomalies,
  detectAnomalies,
  getAnomalyById,
  updateAnomalyStatus,
  deleteAnomaly,
};
