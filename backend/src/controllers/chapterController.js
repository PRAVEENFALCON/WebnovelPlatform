const mongoose = require("mongoose");
const Chapter = require("../models/Chapter");
const Novel = require("../models/Novel");
const { sanitizeText } = require("../utils/security");
const { logAuditEvent } = require("../utils/auditLogger");

// Helper function to validate MongoDB IDs
const isValidObjectId = (id) => {
    return mongoose.Types.ObjectId.isValid(id);
};


// ==================================================
// 1. CREATE A CHAPTER
// ==================================================

const createChapter = async (req, res) => {
    try {
        const { novelId } = req.params;

        const {
            chapterNumber,
            title,
            content,
            publicationStatus
        } = req.body;

        // Validate Novel ID
        if (!isValidObjectId(novelId)) {
            return res.status(400).json({
                message: "Invalid novel ID"
            });
        }

        // Validate chapter number
        if (
            chapterNumber === undefined ||
            !Number.isInteger(Number(chapterNumber)) ||
            Number(chapterNumber) < 1
        ) {
            return res.status(400).json({
                message: "Chapter number must be a positive integer"
            });
        }

        // Validate and sanitize title
        const cleanTitle = typeof title === "string" ? sanitizeText(title) : "";
        if (!cleanTitle) {
            return res.status(400).json({
                message: "Chapter title is required"
            });
        }

        if (cleanTitle.length > 200) {
            return res.status(400).json({
                message: "Chapter title cannot exceed 200 characters"
            });
        }

        // Validate and sanitize chapter content
        const cleanContent =
            typeof content === "string" ? sanitizeText(content) : "";
        if (!cleanContent) {
            return res.status(400).json({
                message: "Chapter content is required"
            });
        }

        // Validate publication status
        if (
            publicationStatus &&
            !["Draft", "Published"].includes(publicationStatus)
        ) {
            return res.status(400).json({
                message: "Invalid publication status"
            });
        }

        // Find the novel
        const novel = await Novel.findById(novelId);

        if (!novel) {
            return res.status(404).json({
                message: "Novel not found"
            });
        }

        // Check novel ownership
        if (
            novel.author.toString() !== req.user._id.toString() &&
            req.user.role !== "admin"
        ) {
            console.warn(
                `IDOR_ATTEMPT_BLOCKED userId=${req.user._id} novelId=${novel._id} method=${req.method} path=${req.originalUrl}`
            );
            logAuditEvent({
                action: "IDOR_ATTEMPT_BLOCKED",
                userId: req.user._id,
                actorEmail: req.user.email,
                ipAddress: req.ip,
                details: `Blocked chapter create on novel ${novel._id}`,
            });
            return res.status(403).json({
                message: "You are not authorized to add chapters to this novel"
            });
        }

        // Create chapter
        const chapter = await Chapter.create({
            novel: novel._id,
            author: novel.author,
            chapterNumber: Number(chapterNumber),
            title: cleanTitle,
            content: cleanContent,
            publicationStatus: publicationStatus || "Draft"
        });

        return res.status(201).json({
            message: "Chapter created successfully",
            chapter
        });

    } catch (error) {
        // Duplicate chapter number
        if (error.code === 11000) {
            return res.status(409).json({
                message: "This chapter number already exists in this novel"
            });
        }

        console.error("Create chapter error:", error.message);

        return res.status(500).json({
            message: "Failed to create chapter"
        });
    }
};


// ==================================================
// 2. GET PUBLISHED CHAPTERS OF A NOVEL
// ==================================================

const getNovelChapters = async (req, res) => {
    try {
        const { novelId } = req.params;

        // Validate Novel ID
        if (!isValidObjectId(novelId)) {
            return res.status(400).json({
                message: "Invalid novel ID"
            });
        }

        // Find novel
        const novel = await Novel.findById(novelId);

        if (!novel) {
            return res.status(404).json({
                message: "Novel not found"
            });
        }

        // Only published novels are publicly accessible
        if (novel.publicationStatus !== "Published") {
            return res.status(404).json({
                message: "Novel not found"
            });
        }

        // Find published chapters only
        const chapters = await Chapter.find({
            novel: novelId,
            publicationStatus: "Published"
        })
            .select("-content")
            .sort({ chapterNumber: 1 });

        return res.status(200).json({
            count: chapters.length,
            chapters
        });

    } catch (error) {
        console.error("Get novel chapters error:", error.message);

        return res.status(500).json({
            message: "Failed to retrieve chapters"
        });
    }
};


// ==================================================
// 3. READ A SINGLE CHAPTER
// ==================================================

const getChapterById = async (req, res) => {
    try {
        const { chapterId } = req.params;

        // Validate Chapter ID
        if (!isValidObjectId(chapterId)) {
            return res.status(400).json({
                message: "Invalid chapter ID"
            });
        }

        // Find chapter and its novel
        const chapter = await Chapter.findById(chapterId)
            .populate("novel", "title publicationStatus");

        if (!chapter) {
            return res.status(404).json({
                message: "Chapter not found"
            });
        }

        // Hide unpublished chapters
        if (chapter.publicationStatus !== "Published") {
            return res.status(404).json({
                message: "Chapter not found"
            });
        }

        // Hide chapters from unpublished novels
        if (
            !chapter.novel ||
            chapter.novel.publicationStatus !== "Published"
        ) {
            return res.status(404).json({
                message: "Chapter not found"
            });
        }

        return res.status(200).json({
            chapter
        });

    } catch (error) {
        console.error("Get chapter error:", error.message);

        return res.status(500).json({
            message: "Failed to retrieve chapter"
        });
    }
};


// ==================================================
// 4. GET ALL CHAPTERS OF THE LOGGED-IN AUTHOR
// ==================================================

const getMyChapters = async (req, res) => {
    try {
        const chapters = await Chapter.find({
            author: req.user._id
        })
            .populate("novel", "title")
            .sort({ novel: 1, chapterNumber: 1 });

        return res.status(200).json({
            count: chapters.length,
            chapters
        });

    } catch (error) {
        console.error("Get my chapters error:", error.message);

        return res.status(500).json({
            message: "Failed to retrieve your chapters"
        });
    }
};


// ==================================================
// 5. UPDATE A CHAPTER
// ==================================================

const updateChapter = async (req, res) => {
    try {
        const { chapterId } = req.params;

        // Validate Chapter ID
        if (!isValidObjectId(chapterId)) {
            return res.status(400).json({
                message: "Invalid chapter ID"
            });
        }

        // Find chapter
        const chapter = await Chapter.findById(chapterId);

        if (!chapter) {
            return res.status(404).json({
                message: "Chapter not found"
            });
        }

        // Verify ownership
        if (
            chapter.author.toString() !== req.user._id.toString() &&
            req.user.role !== "admin"
        ) {
            console.warn(
                `IDOR_ATTEMPT_BLOCKED userId=${req.user._id} chapterId=${chapter._id} method=${req.method} path=${req.originalUrl}`
            );
            logAuditEvent({
                action: "IDOR_ATTEMPT_BLOCKED",
                userId: req.user._id,
                actorEmail: req.user.email,
                ipAddress: req.ip,
                details: `Blocked update on chapter ${chapter._id}`,
            });
            return res.status(403).json({
                message: "You are not authorized to modify this chapter"
            });
        }

        const {
            chapterNumber,
            title,
            content,
            publicationStatus
        } = req.body;

        // Update chapter number
        if (chapterNumber !== undefined) {
            const number = Number(chapterNumber);

            if (!Number.isInteger(number) || number < 1) {
                return res.status(400).json({
                    message: "Chapter number must be a positive integer"
                });
            }

            chapter.chapterNumber = number;
        }

        // Update title
        if (title !== undefined) {
            const cleanTitle =
                typeof title === "string" ? sanitizeText(title) : "";
            if (!cleanTitle || cleanTitle.length > 200) {
                return res.status(400).json({
                    message: "Invalid chapter title"
                });
            }

            chapter.title = cleanTitle;
        }

        // Update content
        if (content !== undefined) {
            const cleanContent =
                typeof content === "string" ? sanitizeText(content) : "";
            if (!cleanContent) {
                return res.status(400).json({
                    message: "Chapter content cannot be empty"
                });
            }

            chapter.content = cleanContent;
        }

        // Update publication status
        if (publicationStatus !== undefined) {
            if (
                !["Draft", "Published"].includes(publicationStatus)
            ) {
                return res.status(400).json({
                    message: "Invalid publication status"
                });
            }

            chapter.publicationStatus = publicationStatus;
        }

        // Save changes
        await chapter.save();

        return res.status(200).json({
            message: "Chapter updated successfully",
            chapter
        });

    } catch (error) {
        // Duplicate chapter number
        if (error.code === 11000) {
            return res.status(409).json({
                message: "This chapter number already exists in this novel"
            });
        }

        console.error("Update chapter error:", error.message);

        return res.status(500).json({
            message: "Failed to update chapter"
        });
    }
};


// ==================================================
// 6. DELETE A CHAPTER
// ==================================================

const deleteChapter = async (req, res) => {
    try {
        const { chapterId } = req.params;

        // Validate Chapter ID
        if (!isValidObjectId(chapterId)) {
            return res.status(400).json({
                message: "Invalid chapter ID"
            });
        }

        // Find chapter
        const chapter = await Chapter.findById(chapterId);

        if (!chapter) {
            return res.status(404).json({
                message: "Chapter not found"
            });
        }

        // Verify ownership
        if (
            chapter.author.toString() !== req.user._id.toString() &&
            req.user.role !== "admin"
        ) {
            console.warn(
                `IDOR_ATTEMPT_BLOCKED userId=${req.user._id} chapterId=${chapter._id} method=${req.method} path=${req.originalUrl}`
            );
            logAuditEvent({
                action: "IDOR_ATTEMPT_BLOCKED",
                userId: req.user._id,
                actorEmail: req.user.email,
                ipAddress: req.ip,
                details: `Blocked delete on chapter ${chapter._id}`,
            });
            return res.status(403).json({
                message: "You are not authorized to delete this chapter"
            });
        }

        // Delete chapter
        await Chapter.findByIdAndDelete(chapterId);

        return res.status(200).json({
            message: "Chapter deleted successfully"
        });

    } catch (error) {
        console.error("Delete chapter error:", error.message);

        return res.status(500).json({
            message: "Failed to delete chapter"
        });
    }
};


// ==================================================
// EXPORT FUNCTIONS
// ==================================================

module.exports = {
    createChapter,
    getNovelChapters,
    getChapterById,
    getMyChapters,
    updateChapter,
    deleteChapter
};