const mongoose = require("mongoose");
const Bookmark = require("../models/Bookmark");
const Novel = require("../models/Novel");


// Helper function to validate MongoDB IDs
const isValidObjectId = (id) => {
    return mongoose.Types.ObjectId.isValid(id);
};

// 1. ADD A NOVEL TO BOOKMARKS

const addBookmark = async (req, res) => {
    try {
        const { novelId } = req.params;

        // Validate Novel ID
        if (!isValidObjectId(novelId)) {
            return res.status(400).json({
                message: "Invalid novel ID"
            });
        }

        // Check if novel exists
        const novel = await Novel.findById(novelId);

        if (!novel) {
            return res.status(404).json({
                message: "Novel not found"
            });
        }

        // Only published novels can be bookmarked
        if (novel.publicationStatus !== "Published") {
            return res.status(404).json({
                message: "Novel not found"
            });
        }

        // Check whether bookmark already exists
        const existingBookmark = await Bookmark.findOne({
            user: req.user._id,
            novel: novelId
        });

        if (existingBookmark) {
            return res.status(409).json({
                message: "Novel is already bookmarked"
            });
        }

        // Create bookmark
        const bookmark = await Bookmark.create({
            user: req.user._id,
            novel: novelId
        });

        return res.status(201).json({
            message: "Novel bookmarked successfully",
            bookmark
        });

    } catch (error) {
        // Handle duplicate bookmark
        if (error.code === 11000) {
            return res.status(409).json({
                message: "Novel is already bookmarked"
            });
        }

        console.error("Add bookmark error:", error.message);

        return res.status(500).json({
            message: "Failed to bookmark novel"
        });
    }
};

// 2. GET MY BOOKMARKS

const getMyBookmarks = async (req, res) => {
    try {
        const bookmarks = await Bookmark.find({
            user: req.user._id
        })
            .populate({
                path: "novel",
                select: "title description coverImage genres novelStatus publicationStatus author",
                populate: {
                    path: "author",
                    select: "username"
                }
            })
            .sort({ createdAt: -1 });

        // Do not expose novels that are no longer published
        const publishedBookmarks = bookmarks.filter((bookmark) => {
            return (
                bookmark.novel &&
                bookmark.novel.publicationStatus === "Published"
            );
        });

        return res.status(200).json({
            count: publishedBookmarks.length,
            bookmarks: publishedBookmarks
        });

    } catch (error) {
        console.error("Get bookmarks error:", error.message);

        return res.status(500).json({
            message: "Failed to retrieve bookmarks"
        });
    }
};

// 3. REMOVE A BOOKMARK

const removeBookmark = async (req, res) => {
    try {
        const { novelId } = req.params;

        // Validate Novel ID
        if (!isValidObjectId(novelId)) {
            return res.status(400).json({
                message: "Invalid novel ID"
            });
        }

        // Find bookmark belonging to current user
        const bookmark = await Bookmark.findOne({
            user: req.user._id,
            novel: novelId
        });

        if (!bookmark) {
            return res.status(404).json({
                message: "Bookmark not found"
            });
        }

        // Delete bookmark
        await Bookmark.findByIdAndDelete(bookmark._id);

        return res.status(200).json({
            message: "Bookmark removed successfully"
        });

    } catch (error) {
        console.error("Remove bookmark error:", error.message);

        return res.status(500).json({
            message: "Failed to remove bookmark"
        });
    }
};

// EXPORT CONTROLLER FUNCTIONS

module.exports = {
    addBookmark,
    getMyBookmarks,
    removeBookmark
};