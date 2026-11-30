const express = require("express");

const router = express.Router();

const {
    createChapter,
    getNovelChapters,
    getChapterById,
    getMyChapters,
    updateChapter,
    deleteChapter
} = require("../controllers/chapterController");

const { protect } = require("../middleware/authMiddleware");
const { authorizeRoles } = require("../middleware/roleMiddleware");

// Public routes
router.get("/novel/:novelId", getNovelChapters);
router.get("/:chapterId", getChapterById);

// Author routes
router.get(
    "/author/my-chapters",
    protect,
    authorizeRoles("author", "admin"),
    getMyChapters
);

router.post(
    "/novel/:novelId",
    protect,
    authorizeRoles("author", "admin"),
    createChapter
);

router.put(
    "/:chapterId",
    protect,
    authorizeRoles("author", "admin"),
    updateChapter
);

router.delete(
    "/:chapterId",
    protect,
    authorizeRoles("author", "admin"),
    deleteChapter
);

module.exports = router;