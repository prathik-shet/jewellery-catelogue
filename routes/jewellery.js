const express = require("express");
const router = express.Router();
const Jewellery = require("../models/Jewellery");

const normalizeEnum = (value, allowedValues, fallback) => {
  if (value === undefined || value === null || value === "") {
    return fallback;
  }

  const normalized = String(value).trim();
  if (!normalized) return fallback;

  const exactMatch = allowedValues.find(
    (allowed) => allowed.toLowerCase() === normalized.toLowerCase()
  );

  if (exactMatch) return exactMatch;

  const aliasMap = {
    gold: "gold",
    silver: "silver",
    diamond: "diamond",
    platinum: "platinum",
    "rose gold": "rose gold",
    "rose-gold": "rose gold",
    festival: "festival",
    lightweight: "lightweight",
    "daily wear": "daily wear",
    "daily-wear": "daily wear",
    fancy: "fancy",
    normal: "normal",
    men: "Men",
    women: "Women",
    unisex: "Unisex",
  };

  const alias = aliasMap[normalized.toLowerCase()];
  return alias || fallback;
};

const normalizeItemPayload = (body = {}) => {
  const categoryMain = body.category?.main ? String(body.category.main).trim() : "";
  const categorySub = body.category?.sub ? String(body.category.sub).trim() : "";

  return {
    ...body,
    category: {
      main: categoryMain,
      sub: categorySub,
    },
    metal: normalizeEnum(body.metal, ["gold", "silver", "diamond", "platinum", "rose gold"], "gold"),
    type: normalizeEnum(body.type, ["festival", "lightweight", "daily wear", "fancy", "normal"], "normal"),
    gender: normalizeEnum(body.gender, ["Men", "Women", "Unisex"], "Unisex"),
    carat: body.carat === undefined || body.carat === null || body.carat === "" ? null : Number(body.carat),
    weight: body.weight === undefined || body.weight === null || body.weight === "" ? null : Number(body.weight),
    stoneWeight: body.stoneWeight === undefined || body.stoneWeight === null || body.stoneWeight === "" ? null : Number(body.stoneWeight),
    orderNo: body.orderNo === undefined || body.orderNo === null || body.orderNo === "" ? null : Number(body.orderNo),
    isOurDesign: body.isOurDesign !== false,
  };
};

const categoryCodeMap = {
  Earrings: "EAR",
  Earring: "EAR",
  Pendants: "PEN",
  Pendant: "PEN",
  Rings: "RIN",
  Ring: "RIN",
  Mangalsutra: "MAN",
  Chains: "CHA",
  Chain: "CHA",
  Bracelets: "BRA",
  Bracelet: "BRA",
  Necklace: "NEC",
  Necklaces: "NEC",
  Hara: "SET",
  Bangles: "BAN",
  Bangle: "BAN",
  Silver: "SIL",
  Diamond: "DIA",
  Custom: "CUS",
};

const getCategoryCode = (category) => {
  const trimmedCategory = String(category || "").trim();
  return categoryCodeMap[trimmedCategory] ||
    trimmedCategory.replace(/[^a-zA-Z0-9]/g, "").slice(0, 3).toUpperCase() ||
    "ITM";
};

const generateBulkIds = async (category, count) => {
  const code = getCategoryCode(category);
  const existingItems = await Jewellery.find(
    { id: { $regex: `^${code}\\d+$`, $options: "i" } },
    { id: 1, _id: 0 }
  ).lean();

  const usedNumbers = new Set(
    existingItems
      .map(({ id }) => Number(String(id).slice(code.length)))
      .filter((number) => Number.isInteger(number) && number > 0)
  );

  const ids = [];
  let nextNumber = usedNumbers.size ? Math.max(...usedNumbers) + 1 : 1;
  while (ids.length < count) {
    if (!usedNumbers.has(nextNumber)) {
      const id = `${code}${String(nextNumber).padStart(5, "0")}`;
      ids.push(id);
      usedNumbers.add(nextNumber);
    }
    nextNumber += 1;
  }

  return ids;
};

// ===============================
// CREATE JEWELLERY ITEM (URL ONLY)
// ===============================
router.post("/", async (req, res) => {
  try {
    const payload = normalizeItemPayload(req.body);

    const {
      id,
      name,
      category,
      weight,
      gender,
      stoneWeight,
      type,
      metal,
      carat,
      orderNo,
      isOurDesign,
      images = [],
      videos = [],
    } = payload;

    const validType = normalizeEnum(type, ["festival", "lightweight", "daily wear", "fancy", "normal"], "normal");
    const validMetal = normalizeEnum(metal, ["gold", "silver", "diamond", "platinum", "rose gold"], "gold");
    const validGender = normalizeEnum(gender, ["Men", "Women", "Unisex"], "Unisex");

    if (
      !id?.trim() ||
      !name?.trim() ||
      !category?.main ||
      weight === undefined || weight === null || weight === "" ||
      !metal ||
      carat === undefined || carat === null || carat === ""
    ) {
      return res.status(400).json({
        error: "ID, name, category, weight, metal and carat are required",
      });
    }

    const finalImages = Array.isArray(images)
      ? images.filter(Boolean)
      : [];

    const finalVideos = Array.isArray(videos)
      ? videos.filter(Boolean)
      : [];

    const item = new Jewellery({
      id: id.trim(),
      name: name.trim(),
      category: {
        main: category.main,
        sub: category.sub || "",
      },
      weight: Number(weight),
      images: finalImages,
      image: finalImages[0] || null, // ✅ MAIN IMAGE
      videos: finalVideos,
      gender: validGender,
      stoneWeight: stoneWeight ? Number(stoneWeight) : null,
      type: validType,
      metal: validMetal,
      carat: Number(carat),
      orderNo: orderNo || null,
      isOurDesign: isOurDesign !== false,
    });

    const saved = await item.save();
    res.status(201).json(saved);
  } catch (err) {
    console.error("CREATE ERROR:", err);
    res.status(500).json({ error: err.message });
  }
});

router.post("/bulk-import", async (req, res) => {
  try {
    console.log('📥 BULK IMPORT REQUEST RECEIVED');
    console.log('📥 Request body:', JSON.stringify(req.body, null, 2));
    
    const rawItems = Array.isArray(req.body?.items)
      ? req.body.items
      : Array.isArray(req.body?.images)
        ? req.body.images
        : [];

    console.log('📥 Raw items extracted:', rawItems.length, 'items');
    console.log('📥 Raw items content:', JSON.stringify(rawItems, null, 2));

    const urlCandidates = rawItems.flatMap((item) => {
      if (typeof item === 'string') return [item];
      if (item && typeof item === 'object') {
        const values = [
          item.image,
          item.imageUrl,
          item.imageURL,
          item.img,
          item.url,
          item.link,
          item.Image,
          item['Image URL'],
          item['image url'],
        ];
        return values.filter((value) => typeof value === 'string' || typeof value === 'number');
      }
      return [];
    });

    console.log('📥 URL candidates found:', urlCandidates.length);

    const validImages = [...new Set(
      urlCandidates
        .map((value) => String(value).trim())
        .filter((value) => value && /^https?:\/\//i.test(value))
    )];

    console.log('✅ Valid images after validation:', validImages.length);
    console.log('✅ Valid images:', JSON.stringify(validImages, null, 2));

    if (!validImages.length) {
      console.log('❌ NO VALID IMAGES - RETURNING 400');
      return res.status(400).json({
        error: "No valid image URLs were found. Please upload an Excel/CSV file with image links.",
      });
    }

    const category = String(req.body?.category || "").trim();
    if (!category || category.toLowerCase() === "custom") {
      return res.status(400).json({
        error: "A valid category from the Excel filename is required for bulk import.",
      });
    }

    const generatedIds = await generateBulkIds(category, validImages.length);

    const bulkItems = validImages.map((url, index) => ({
      id: generatedIds[index],
      name: `Bulk Image ${index + 1}`,
      category: {
        main: category,
        sub: '',
      },
      weight: 0,
      gender: 'Unisex',
      stoneWeight: 0,
      type: 'normal',
      metal: 'gold',
      carat: 22,
      orderNo: null,
      isOurDesign: true,
      images: [url],
      image: url,
      videos: [],
      clickCount: 0,
    }));

    const invalidItems = bulkItems.filter((item) => {
      const validationError = new Jewellery(item).validateSync();
      return !!validationError;
    });

    if (invalidItems.length) {
      console.log('❌ Invalid bulk items detected:', invalidItems.length);
      return res.status(400).json({
        error: 'One or more bulk items failed model validation.',
      });
    }

    console.log('📦 About to insert', bulkItems.length, 'items into database');
    const created = await Jewellery.insertMany(bulkItems, { ordered: false });

    console.log('✅ Successfully inserted', created.length, 'items');
    res.status(201).json({
      inserted: created.length,
      message: 'Bulk image items uploaded successfully.',
      items: created,
    });
  } catch (err) {
    console.error('BULK IMPORT ERROR:', err);
    res.status(500).json({ error: err.message || 'Bulk import failed' });
  }
});

// ===============================
// UPDATE JEWELLERY ITEM (URL ONLY)
// ===============================
router.put("/:id", async (req, res) => {
  try {
    const payload = normalizeItemPayload(req.body);

    const {
      id,
      name,
      category,
      weight,
      gender,
      stoneWeight,
      type,
      metal,
      carat,
      orderNo,
      isOurDesign,
      images = [],
      videos = [],
    } = payload;

    const validType = normalizeEnum(type, ["festival", "lightweight", "daily wear", "fancy", "normal"], "normal");
    const validMetal = normalizeEnum(metal, ["gold", "silver", "diamond", "platinum", "rose gold"], "gold");
    const validGender = normalizeEnum(gender, ["Men", "Women", "Unisex"], "Unisex");

    if (
      !id?.trim() ||
      !name?.trim() ||
      !category?.main ||
      weight === undefined || weight === null || weight === "" ||
      !metal ||
      carat === undefined || carat === null || carat === ""
    ) {
      return res.status(400).json({
        error: "ID, name, category, weight, metal and carat are required",
      });
    }

    const finalImages = Array.isArray(images)
      ? images.filter(Boolean)
      : [];

    const finalVideos = Array.isArray(videos)
      ? videos.filter(Boolean)
      : [];

    const updateData = {
      id: id.trim(),
      name: name.trim(),
      category: {
        main: category.main,
        sub: category.sub || "",
      },
      weight: Number(weight),
      gender: validGender,
      stoneWeight: stoneWeight === undefined || stoneWeight === null || stoneWeight === "" ? null : Number(stoneWeight),
      type: validType,
      metal: validMetal,
      carat: Number(carat),
      orderNo: orderNo === undefined || orderNo === null || orderNo === "" ? null : Number(orderNo),
      isOurDesign: isOurDesign !== false,
      images: finalImages,
      image: finalImages[0] || null, // ✅ KEEP MAIN IMAGE IN SYNC
      videos: finalVideos,
      updatedAt: new Date(),
    };

    const updated = await Jewellery.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true, runValidators: true }
    );

    if (!updated) {
      return res.status(404).json({ error: "Item not found" });
    }

    res.json(updated);
  } catch (err) {
    console.error("UPDATE ERROR:", err);
    res.status(500).json({ error: err.message });
  }
});

// ===============================
// CLICK COUNT
// ===============================
router.patch("/:id/click", async (req, res) => {
  try {
    const updated = await Jewellery.findByIdAndUpdate(
      req.params.id,
      { $inc: { clickCount: 1 } },
      { new: true }
    );

    if (!updated) {
      return res.status(404).json({ error: "Item not found" });
    }

    res.json({ clickCount: updated.clickCount });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ===============================
// READ JEWELLERY (FILTER + SORT)
// ===============================
router.get("/", async (req, res) => {
  try {
    const {
      type,
      catagories,
      subCategory,
      gender,
      weightRanges,
      stone,
      metal,
      sortField,
      sortOrder,
      search,
      searchId,
      design,
      page = 1,
      pageSize = 20,
    } = req.query;

    const pageNum = Math.max(1, parseInt(page));
    const pageSizeNum = Math.min(100, Math.max(1, parseInt(pageSize)));
    const skip = (pageNum - 1) * pageSizeNum;

    const filters = [];
    const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

    if (catagories) {
      const selectedCategories = catagories
        .split(",")
        .map(category => category.trim())
        .filter(Boolean);
      filters.push({
        "category.main": {
          $in: selectedCategories.map(category => new RegExp(`^${escapeRegex(category)}$`, "i")),
        },
      });
    }

    if (subCategory === "__none__") {
      filters.push({
        $or: [
          { "category.sub": "" },
          { "category.sub": null },
          { "category.sub": { $exists: false } },
        ],
      });
    } else if (subCategory) {
      filters.push({
        "category.sub": { $regex: `^${escapeRegex(subCategory)}$`, $options: "i" },
      });
    }

    if (type && type !== "All")
      filters.push({ type: { $regex: type, $options: "i" } });

    if (gender && gender !== "All") filters.push({ gender });

    if (metal && metal !== "All")
      filters.push({ metal: { $regex: metal, $options: "i" } });

    if (design === "our") filters.push({ isOurDesign: true });
    if (design === "Others") filters.push({ isOurDesign: false });

    if (search)
      filters.push({ name: { $regex: search, $options: "i" } });

    if (searchId)
      filters.push({ id: { $regex: searchId, $options: "i" } });

    if (stone === "with") filters.push({ stoneWeight: { $gt: 0 } });
    if (stone === "without")
      filters.push({
        $or: [
          { stoneWeight: null },
          { stoneWeight: { $exists: false } },
          { stoneWeight: 0 },
        ],
      });

   // weight range checkboxes (optional support)
if (req.query.weightRanges) {
  const ranges = req.query.weightRanges.split(",").map(r => {
    if (r.includes("+")) {
      const min = Number(r.replace("+", ""));
      return { weight: { $gte: min } };
    }

    const [min, max] = r.split("-").map(Number);
    return { weight: { $gte: min, $lte: max } };
  });

  filters.push({ $or: ranges });
}

// ✅ NEW: Min–Max weight filter (PRIMARY)
const weightMin = Number(req.query.weightMin);
const weightMax = Number(req.query.weightMax);

if (!isNaN(weightMin) || !isNaN(weightMax)) {
  filters.push({
    weight: {
      ...( !isNaN(weightMin) && { $gte: weightMin } ),
      ...( !isNaN(weightMax) && { $lte: weightMax } )
    }
  });
}


    const query = filters.length ? { $and: filters } : {};
    const sort = sortField
      ? { [sortField]: sortOrder === "asc" ? 1 : -1 }
      : { clickCount: -1 };

    const subCategoryFilter = catagories
      ? {
          "category.main": {
            $in: catagories.split(",").map(category => category.trim()),
          },
        }
      : {};

    const [items, total, subCategories] = await Promise.all([
      Jewellery.find(query).sort(sort).skip(skip).limit(pageSizeNum),
      Jewellery.countDocuments(query),
      Jewellery.distinct("category.sub", subCategoryFilter),
    ]);

    res.json({
      items,
      totalItems: total,
      totalPages: Math.ceil(total / pageSizeNum),
      page: pageNum,
      subCategories: subCategories
        .filter(subCategory => typeof subCategory === "string" && subCategory.trim())
        .sort((a, b) => a.localeCompare(b)),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ===============================
// DELETE ITEM
// ===============================
router.delete("/:id", async (req, res) => {
  try {
    const deleted = await Jewellery.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ error: "Item not found" });
    }
    res.json({ message: "Deleted successfully", deleted });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ===============================
// DOWNLOAD IMAGE (CORS BYPASS)
// ===============================
router.get("/download-image/proxy", async (req, res) => {
  try {
    const { url, filename } = req.query;

    if (!url) {
      return res.status(400).json({ error: "URL parameter is required" });
    }

    // Fetch image from S3 (server-side, no CORS issues)
    const response = await fetch(url);

    if (!response.ok) {
      return res.status(response.status).json({ error: "Failed to fetch image" });
    }

    const buffer = await response.arrayBuffer();

    // Set headers for download
    res.setHeader("Content-Type", response.headers.get("content-type") || "image/jpeg");
    res.setHeader("Content-Disposition", `attachment; filename="${filename || 'image.jpg'}"`);
    res.setHeader("Content-Length", buffer.byteLength);

    res.send(Buffer.from(buffer));
  } catch (error) {
    console.error("Download error:", error);
    res.status(500).json({ error: "Failed to download image" });
  }
});

module.exports = router;