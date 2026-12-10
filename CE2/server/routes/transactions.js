const express = require("express");
const { verifyFirebaseToken } = require("../middleware/verifyFirebaseToken");
const transactionController = require("../controllers/transactionController");

const router = express.Router();

// Real-time SSE stream (authenticates via query token or Bearer header)
router.get("/stream", transactionController.streamTransactions);

// Protect all remaining transaction routes
router.use(verifyFirebaseToken);

router.get("/", transactionController.getTransactions);
router.post("/", transactionController.createTransaction);
router.post("/batch", transactionController.batchImportTransactions);
router.get("/anomalies", transactionController.getTransactionAnomalies);
router.put("/:id", transactionController.updateTransaction);
router.delete("/:id", transactionController.deleteTransaction);

module.exports = router;
