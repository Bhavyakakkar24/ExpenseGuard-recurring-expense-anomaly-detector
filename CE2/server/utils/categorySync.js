const Category = require("../models/Category");

// Predefined defaults for icons and theme colors
const DEFAULT_CATEGORY_METADATA = {
  Food: { icon: "🍜", color: "#f6a623" },
  Dining: { icon: "🍜", color: "#f6a623" },
  Groceries: { icon: "🛒", color: "#8fd14f" },
  Transport: { icon: "🚕", color: "#35b7ff" },
  Shopping: { icon: "🛍️", color: "#ef6b9b" },
  Utilities: { icon: "💡", color: "#32d9c1" },
  Rent: { icon: "🏠", color: "#3f7ff4" },
  "Mobile / Internet": { icon: "📱", color: "#32d9c1" },
  Entertainment: { icon: "🎬", color: "#9b7cff" },
  Healthcare: { icon: "💊", color: "#ef4444" },
  Education: { icon: "📚", color: "#8b5cf6" },
  Subscriptions: { icon: "💳", color: "#06b6d4" },
  Other: { icon: "✨", color: "#7c8ca5" },
};

function getDefaultCategoryMetadata(name) {
  if (!name) return {};
  if (DEFAULT_CATEGORY_METADATA[name]) {
    return DEFAULT_CATEGORY_METADATA[name];
  }
  const lower = String(name).trim().toLowerCase();
  const matchedKey = Object.keys(DEFAULT_CATEGORY_METADATA).find(
    (k) => k.toLowerCase() === lower
  );
  return matchedKey ? DEFAULT_CATEGORY_METADATA[matchedKey] : {};
}

/**
 * Idempotently ensure the given category names exist in the categories
 * collection for the specified user without modifying existing metadata.
 *
 * @param {string} firebaseUid
 * @param {string[]} categoryNames
 * @returns {Promise<Array>} Newly created category JSON objects
 */
async function ensureUserCategories(firebaseUid, categoryNames = []) {
  if (!firebaseUid || !Array.isArray(categoryNames) || categoryNames.length === 0) {
    return [];
  }

  // Deduplicate candidate names case-insensitively
  const uniqueByLower = new Map();
  for (const rawName of categoryNames) {
    if (typeof rawName !== "string") continue;
    const trimmed = rawName.trim();
    if (!trimmed) continue;
    const lower = trimmed.toLowerCase();
    if (!uniqueByLower.has(lower)) {
      uniqueByLower.set(lower, trimmed.slice(0, 60));
    }
  }

  if (uniqueByLower.size === 0) {
    return [];
  }

  const existingCategories = await Category.find({ firebaseUid })
    .select("name")
    .lean();
  const existingNamesLower = new Set(
    existingCategories.map((c) => String(c.name || "").toLowerCase().trim())
  );

  const created = [];
  for (const [lower, name] of uniqueByLower.entries()) {
    if (existingNamesLower.has(lower)) {
      continue;
    }

    const meta = getDefaultCategoryMetadata(name);

    try {
      const doc = await Category.findOneAndUpdate(
        { firebaseUid, name },
        {
          $setOnInsert: {
            firebaseUid,
            name,
            icon: meta.icon || "✨",
            color: meta.color || "#3f7ff4",
            description: `Expenses related to ${name}`,
            monthlyLimit: 0,
          },
        },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );
      existingNamesLower.add(lower);
      if (doc) {
        created.push(doc.toJSON());
      }
    } catch (error) {
      // Concurrent insert for the same { firebaseUid, name } is safe to ignore
      if (error && error.code === 11000) {
        existingNamesLower.add(lower);
        continue;
      }
      throw error;
    }
  }

  return created;
}

module.exports = {
  DEFAULT_CATEGORY_METADATA,
  getDefaultCategoryMetadata,
  ensureUserCategories,
};
