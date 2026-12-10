const express = require("express");
const { verifyFirebaseToken } = require("../middleware/verifyFirebaseToken");
const categoryController = require("../controllers/categoryController");

const router = express.Router();

// Protect all category routes with Firebase Authentication
router.use(verifyFirebaseToken);

router.get("/", categoryController.getCategories);
router.post("/", categoryController.createCategory);
router.post("/init", categoryController.initOrSyncCategories);
router.post("/sync", categoryController.initOrSyncCategories);
router.put("/:id", categoryController.updateCategory);
router.delete("/:id", categoryController.deleteCategory);

module.exports = router;
