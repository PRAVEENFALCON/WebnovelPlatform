const express = require("express");

const {
    createNovel,
    getPublishedNovels,
    getNovelById,
    getMyNovels,
    updateNovel,
    deleteNovel,
} = require("../controllers/novelController");

const protect = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

const router = express.Router();

// PUBLIC ROUTES

// Browse published novels
router.get("/", getPublishedNovels);

// View individual published novel
router.get("/:id", getNovelById);

// AUTHOR ROUTES

// View own novels
router.get(
    "/author/my-novels",
    protect,
    authorizeRoles("author", "admin"),
    getMyNovels
);

// Create novel
router.post(
    "/",
    protect,
    authorizeRoles("author", "admin"),
    createNovel
);

// Update novel
router.put(
    "/:id",
    protect,
    authorizeRoles("author", "admin"),
    updateNovel
);

// Delete novel
router.delete(
    "/:id",
    protect,
    authorizeRoles("author", "admin"),
    deleteNovel
);

module.exports = router;