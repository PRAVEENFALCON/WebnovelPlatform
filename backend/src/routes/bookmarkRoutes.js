const express = require("express");

const router = express.Router();

const {
    addBookmark,
    getMyBookmarks,
    removeBookmark
} = require("../controllers/bookmarkController");

const protect = require("../middleware/authMiddleware");


// BOOKMARK ROUTES

// Add a novel to bookmarks
router.post("/:novelId", protect, addBookmark);

// Get all bookmarks of logged-in user
router.get("/", protect, getMyBookmarks);

// Remove a novel from bookmarks
router.delete("/:novelId", protect, removeBookmark);


// Export router
module.exports = router;