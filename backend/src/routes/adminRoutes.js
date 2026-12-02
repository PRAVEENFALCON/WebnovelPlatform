const express = require("express");

const {
    getAdminOverview,
    updateUserStatus,
    updateUserRole,
    moderateNovelStatus,
    deleteNovelByAdmin,
} = require("../controllers/adminController");

const protect = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

const router = express.Router();

// All admin routes require authentication + admin role
router.use(protect, authorizeRoles("admin"));

// Platform overview: counts, authors & their books, readers, all novels
router.get("/overview", getAdminOverview);

// User moderation
router.patch("/users/:userId/status", updateUserStatus);
router.patch("/users/:userId/role", updateUserRole);

// Novel moderation
router.patch("/novels/:novelId/publication-status", moderateNovelStatus);
router.delete("/novels/:novelId", deleteNovelByAdmin);

module.exports = router;
