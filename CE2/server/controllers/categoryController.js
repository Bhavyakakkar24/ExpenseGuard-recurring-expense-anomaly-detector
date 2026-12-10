const mongoose = require("mongoose");
const Category = require("../models/Category");
const Transaction = require("../models/Transaction");
const { broadcastToUser } = require("../utils/realtime");
const {
  getDefaultCategoryMetadata,
  ensureUserCategories,
} = require("../utils/categorySync");

function escapeRegex(text) {
  return text.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, "\\$&");
}

function formatCategoryDto(c) {
  return {
    id: c._id ? c._id.toString() : c.id,
    name: c.name,
    icon: c.icon || "✨",
    color: c.color || "#3f7ff4",
    description: c.description || "",
    monthlyLimit: typeof c.monthlyLimit === "number" ? c.monthlyLimit : 0,
    createdAt: c.createdAt,
    updatedAt: c.updatedAt,
  };
}

function validateCategoryPayload(body) {
  const errors = [];

  if (!body.name || typeof body.name !== "string" || !body.name.trim()) {
    errors.push("Category name is required");
  } else if (body.name.trim().length > 60) {
    errors.push("Category name cannot exceed 60 characters");
  }

  if (body.monthlyLimit !== undefined && body.monthlyLimit !== null && body.monthlyLimit !== "") {
    const limit = Number(body.monthlyLimit);
    if (isNaN(limit) || limit < 0 || !Number.isFinite(limit)) {
      errors.push("Monthly limit must be a non-negative number");
    }
  }

  if (body.description && typeof body.description === "string" && body.description.trim().length > 200) {
    errors.push("Description cannot exceed 200 characters");
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
}

/**
 * Fetch all saved categories for authenticated user.
 */
async function getCategories(req, res, next) {
  try {
    const categories = await Category.find({ firebaseUid: req.user.uid })
      .sort({ name: 1 })
      .lean({ virtuals: true });

    return res.status(200).json({
      success: true,
      count: categories.length,
      data: categories.map(formatCategoryDto),
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Create a new category for authenticated user.
 */
async function createCategory(req, res, next) {
  try {
    const validation = validateCategoryPayload(req.body);
    if (!validation.isValid) {
      return res.status(400).json({
        success: false,
        error: "Validation failed",
        details: validation.errors,
      });
    }

    const trimmedName = req.body.name.trim();

    const existing = await Category.findOne({
      firebaseUid: req.user.uid,
      name: { $regex: new RegExp(`^${escapeRegex(trimmedName)}$`, "i") },
    });

    if (existing) {
      return res.status(400).json({
        success: false,
        error: `Category '${trimmedName}' already exists`,
      });
    }

    const meta = getDefaultCategoryMetadata(trimmedName);
    const icon = req.body.icon ? String(req.body.icon).trim().slice(0, 10) : (meta.icon || "✨");
    const color = req.body.color ? String(req.body.color).trim() : (meta.color || "#3f7ff4");
    const description = req.body.description ? String(req.body.description).trim().slice(0, 200) : "";
    const monthlyLimit =
      req.body.monthlyLimit !== undefined && req.body.monthlyLimit !== ""
        ? Number(Number(req.body.monthlyLimit).toFixed(2))
        : 0;

    const newCategory = await Category.create({
      firebaseUid: req.user.uid,
      name: trimmedName,
      icon,
      color,
      description,
      monthlyLimit,
    });
    const jsonResult = newCategory.toJSON();

    broadcastToUser(req.user.uid, {
      type: "CATEGORY_CREATED",
      category: jsonResult,
    });

    return res.status(201).json({
      success: true,
      message: "Category created successfully",
      data: jsonResult,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        error: "Category with this name already exists",
      });
    }
    next(error);
  }
}

/**
 * Idempotently initialize/sync categories from user's transactions.
 */
async function initOrSyncCategories(req, res, next) {
  try {
    const distinctCategories = await Transaction.distinct("category", {
      firebaseUid: req.user.uid,
    });

    const existingCount = await Category.countDocuments({
      firebaseUid: req.user.uid,
    });

    const candidates = new Set(distinctCategories.map((c) => String(c).trim()).filter(Boolean));
    if (candidates.size === 0 && existingCount === 0) {
      [
        "Food",
        "Transport",
        "Shopping",
        "Utilities",
        "Rent",
        "Entertainment",
        "Healthcare",
        "Groceries",
        "Subscriptions",
        "Other",
      ].forEach((c) => candidates.add(c));
    }

    const created = await ensureUserCategories(req.user.uid, Array.from(candidates));

    const allCategories = await Category.find({ firebaseUid: req.user.uid })
      .sort({ name: 1 })
      .lean({ virtuals: true });

    return res.status(200).json({
      success: true,
      message: `Synchronized categories (${created.length} new categories created)`,
      initializedCount: created.length,
      syncedCount: created.length,
      totalCount: allCategories.length,
      data: allCategories.map(formatCategoryDto),
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Update an owned category.
 */
async function updateCategory(req, res, next) {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        error: "Invalid category ID format",
      });
    }

    const updates = {};
    if (req.body.name !== undefined) {
      const trimmedName = String(req.body.name).trim();
      if (!trimmedName) {
        return res.status(400).json({
          success: false,
          error: "Category name cannot be empty",
        });
      }
      if (trimmedName.length > 60) {
        return res.status(400).json({
          success: false,
          error: "Category name cannot exceed 60 characters",
        });
      }

      const duplicate = await Category.findOne({
        _id: { $ne: id },
        firebaseUid: req.user.uid,
        name: { $regex: new RegExp(`^${escapeRegex(trimmedName)}$`, "i") },
      });

      if (duplicate) {
        return res.status(400).json({
          success: false,
          error: `Category '${trimmedName}' already exists`,
        });
      }

      updates.name = trimmedName;
    }

    if (req.body.icon !== undefined) {
      updates.icon = String(req.body.icon).trim().slice(0, 10) || "✨";
    }

    if (req.body.color !== undefined) {
      updates.color = String(req.body.color).trim() || "#3f7ff4";
    }

    if (req.body.description !== undefined) {
      updates.description = String(req.body.description).trim().slice(0, 200);
    }

    if (req.body.monthlyLimit !== undefined && req.body.monthlyLimit !== null && req.body.monthlyLimit !== "") {
      const limit = Number(req.body.monthlyLimit);
      if (isNaN(limit) || limit < 0 || !Number.isFinite(limit)) {
        return res.status(400).json({
          success: false,
          error: "Monthly limit must be a non-negative number",
        });
      }
      updates.monthlyLimit = Number(limit.toFixed(2));
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        error: "No valid update fields provided",
      });
    }

    const category = await Category.findOneAndUpdate(
      { _id: id, firebaseUid: req.user.uid },
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (!category) {
      return res.status(404).json({
        success: false,
        error: "Category not found or you are not authorized to update it",
      });
    }

    const jsonResult = category.toJSON();

    broadcastToUser(req.user.uid, {
      type: "CATEGORY_UPDATED",
      category: jsonResult,
    });

    return res.status(200).json({
      success: true,
      message: "Category updated successfully",
      data: jsonResult,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        error: "Category with this name already exists",
      });
    }
    next(error);
  }
}

/**
 * Safely delete an owned category (leaves transactions intact).
 */
async function deleteCategory(req, res, next) {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        error: "Invalid category ID format",
      });
    }

    const deleted = await Category.findOneAndDelete({
      _id: id,
      firebaseUid: req.user.uid,
    });

    if (!deleted) {
      return res.status(404).json({
        success: false,
        error: "Category not found or you are not authorized to delete it",
      });
    }

    broadcastToUser(req.user.uid, {
      type: "CATEGORY_DELETED",
      id,
    });

    return res.status(200).json({
      success: true,
      message: "Category deleted successfully",
      id,
      deletedCategory: deleted.toJSON(),
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getCategories,
  createCategory,
  initOrSyncCategories,
  updateCategory,
  deleteCategory,
};
