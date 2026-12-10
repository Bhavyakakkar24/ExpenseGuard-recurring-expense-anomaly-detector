const express = require("express");
const { verifyFirebaseToken } = require("../middleware/verifyFirebaseToken");
const anomalyController = require("../controllers/anomalyController");
const { syncUserAnomalies } = require("../utils/anomalySync");

const router = express.Router();

// Protect all anomaly routes with Firebase Authentication
router.use(verifyFirebaseToken);

router.get("/", anomalyController.getAnomalies);
router.post("/detect", anomalyController.detectAnomalies);
router.post("/sync", anomalyController.detectAnomalies);
router.get("/:id", anomalyController.getAnomalyById);
router.patch("/:id", anomalyController.updateAnomalyStatus);
router.delete("/:id", anomalyController.deleteAnomaly);

module.exports = router;
module.exports.syncUserAnomalies = syncUserAnomalies;
