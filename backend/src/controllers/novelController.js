const Novel = require("../models/Novel");
const Chapter = require("../models/Chapter");
const Bookmark = require("../models/Bookmark");
const { logAuditEvent } = require("../utils/auditLogger");
const {
    escapeRegex,
    sanitizeText,
    isValidHttpUrl,
} = require("../utils/security");

// CREATE NOVEL
const createNovel = async (req, res) => {
    try {
        const {
            title,
            description,
            coverImage,
            genres,
            novelStatus,
            publicationStatus,
        } = req.body;

        // Required field validation
        if (typeof title !== "string" || typeof description !== "string") {
            return res.status(400).json({
                message: "Title and description are required",
            });
        }

        const cleanTitle = sanitizeText(title);
        const cleanDescription = sanitizeText(description);

        if (!cleanTitle || !cleanDescription) {
            return res.status(400).json({
                message: "Title and description are required",
            });
        }

        // Validate title
        if (cleanTitle.length > 150) {
            return res.status(400).json({
                message: "Title cannot exceed 150 characters",
            });
        }

        // Validate description
        if (cleanDescription.length > 5000) {
            return res.status(400).json({
                message: "Description cannot exceed 5000 characters",
            });
        }

        // Validate coverImage URL
        if (coverImage !== undefined && !isValidHttpUrl(coverImage)) {
            return res.status(400).json({
                message: "Cover image must be a valid http or https URL",
            });
        }

        // Validate genres
        if (genres && !Array.isArray(genres)) {
            return res.status(400).json({
                message: "Genres must be an array",
            });
        }

        const cleanGenres = Array.isArray(genres)
            ? genres
                  .filter((item) => typeof item === "string")
                  .map((item) => sanitizeText(item).slice(0, 40))
                  .filter(Boolean)
            : [];

        const allowedNovelStatuses = [
            "Ongoing",
            "Completed",
            "Hiatus",
        ];

        const allowedPublicationStatuses = [
            "Draft",
            "Published",
        ];

        if (
            novelStatus &&
            !allowedNovelStatuses.includes(novelStatus)
        ) {
            return res.status(400).json({
                message: "Invalid novel status",
            });
        }

        if (
            publicationStatus &&
            !allowedPublicationStatuses.includes(publicationStatus)
        ) {
            return res.status(400).json({
                message: "Invalid publication status",
            });
        }

        // Create novel
        const novel = await Novel.create({
            title: cleanTitle,
            description: cleanDescription,
            coverImage: typeof coverImage === "string" ? coverImage.trim() : "",
            genres: cleanGenres,
            novelStatus: novelStatus || "Ongoing",
            publicationStatus: publicationStatus || "Draft",
            author: req.user._id,
        });

        res.status(201).json({
            message: "Novel created successfully",
            novel,
        });
    } catch (error) {
        console.error("Create novel error:", error.message);

        res.status(500).json({
            message: "Failed to create novel",
        });
    }
};

// ===================================
// GET PUBLIC NOVELS
// ===================================
const getPublishedNovels = async (req, res) => {
    try {
        const { search, genre, status } = req.query;

        const filter = {
            publicationStatus: "Published",
        };

        // Search by title (escaped regex prevents ReDoS/invalid regex)
        if (search !== undefined) {
            if (typeof search !== "string") {
                return res.status(400).json({
                    message: "Invalid search query",
                });
            }

            const cleanSearch = search.trim().slice(0, 100);
            if (cleanSearch) {
                filter.title = {
                    $regex: escapeRegex(cleanSearch),
                    $options: "i",
                };
            }
        }

        // Filter by genre
        if (genre !== undefined) {
            if (typeof genre !== "string") {
                return res.status(400).json({
                    message: "Invalid genre filter",
                });
            }

            if (genre.trim()) {
                filter.genres = genre.trim();
            }
        }

        // Filter by novel status
        if (status) {
            if (!["Ongoing", "Completed", "Hiatus"].includes(status)) {
                return res.status(400).json({
                    message: "Invalid novel status filter",
                });
            }

            filter.novelStatus = status;
        }

        const novels = await Novel.find(filter)
            .populate("author", "username")
            .sort({ createdAt: -1 });

        res.status(200).json({
            count: novels.length,
            novels,
        });
    } catch (error) {
        console.error("Get novels error:", error.message);

        res.status(500).json({
            message: "Failed to retrieve novels",
        });
    }
};

// ===================================
// GET SINGLE NOVEL
// ===================================
const getNovelById = async (req, res) => {
    try {
        const novel = await Novel.findById(req.params.id)
            .populate("author", "username");

        if (!novel) {
            return res.status(404).json({
                message: "Novel not found",
            });
        }

        // Draft novels are not publicly accessible
        if (novel.publicationStatus !== "Published") {
            return res.status(404).json({
                message: "Novel not found",
            });
        }

        res.status(200).json({
            novel,
        });
    } catch (error) {
        // Invalid MongoDB ObjectId
        if (error.name === "CastError") {
            return res.status(400).json({
                message: "Invalid novel ID",
            });
        }

        console.error("Get novel error:", error.message);

        res.status(500).json({
            message: "Failed to retrieve novel",
        });
    }
};

// ===================================
// GET AUTHOR'S NOVELS
// ===================================
const getMyNovels = async (req, res) => {
    try {
        const novels = await Novel.find({
            author: req.user._id,
        }).sort({ createdAt: -1 });

        res.status(200).json({
            count: novels.length,
            novels,
        });
    } catch (error) {
        console.error("Get my novels error:", error.message);

        res.status(500).json({
            message: "Failed to retrieve your novels",
        });
    }
};

// ===================================
// UPDATE NOVEL
// ===================================
const updateNovel = async (req, res) => {
    try {
        const {
            title,
            description,
            coverImage,
            genres,
            novelStatus,
            publicationStatus,
        } = req.body;

        const novel = await Novel.findById(req.params.id);

        if (!novel) {
            return res.status(404).json({
                message: "Novel not found",
            });
        }

        // Ownership check
        const isOwner =
            novel.author.toString() === req.user._id.toString();

        const isAdmin = req.user.role === "admin";

        if (!isOwner && !isAdmin) {
            console.warn(
                `IDOR_ATTEMPT_BLOCKED userId=${req.user._id} novelId=${novel._id} method=${req.method} path=${req.originalUrl}`
            );
            logAuditEvent({
                action: "IDOR_ATTEMPT_BLOCKED",
                userId: req.user._id,
                actorEmail: req.user.email,
                ipAddress: req.ip,
                details: `Blocked update on novel ${novel._id}`,
            });
            return res.status(403).json({
                message: "You are not authorized to modify this novel",
            });
        }

        // Validate and sanitize provided values
        if (title !== undefined) {
            const cleanTitle = typeof title === "string" ? sanitizeText(title) : "";
            if (!cleanTitle || cleanTitle.length > 150) {
                return res.status(400).json({
                    message: "Invalid title",
                });
            }

            novel.title = cleanTitle;
        }

        if (description !== undefined) {
            const cleanDescription =
                typeof description === "string" ? sanitizeText(description) : "";
            if (!cleanDescription || cleanDescription.length > 5000) {
                return res.status(400).json({
                    message: "Invalid description",
                });
            }

            novel.description = cleanDescription;
        }

        if (coverImage !== undefined) {
            if (!isValidHttpUrl(coverImage)) {
                return res.status(400).json({
                    message: "Cover image must be a valid http or https URL",
                });
            }

            novel.coverImage = coverImage.trim();
        }

        if (genres !== undefined) {
            if (!Array.isArray(genres)) {
                return res.status(400).json({
                    message: "Genres must be an array",
                });
            }

            novel.genres = genres
                .filter((item) => typeof item === "string")
                .map((item) => sanitizeText(item).slice(0, 40))
                .filter(Boolean);
        }

        if (novelStatus !== undefined) {
            if (
                !["Ongoing", "Completed", "Hiatus"].includes(novelStatus)
            ) {
                return res.status(400).json({
                    message: "Invalid novel status",
                });
            }

            novel.novelStatus = novelStatus;
        }

        if (publicationStatus !== undefined) {
            if (!["Draft", "Published"].includes(publicationStatus)) {
                return res.status(400).json({
                    message: "Invalid publication status",
                });
            }

            novel.publicationStatus = publicationStatus;
        }

        await novel.save();

        res.status(200).json({
            message: "Novel updated successfully",
            novel,
        });
    } catch (error) {
        if (error.name === "CastError") {
            return res.status(400).json({
                message: "Invalid novel ID",
            });
        }

        console.error("Update novel error:", error.message);

        res.status(500).json({
            message: "Failed to update novel",
        });
    }
};

// ===================================
// DELETE NOVEL
// ===================================
const deleteNovel = async (req, res) => {
    try {
        const novel = await Novel.findById(req.params.id);

        if (!novel) {
            return res.status(404).json({
                message: "Novel not found",
            });
        }

        // Ownership check
        const isOwner =
            novel.author.toString() === req.user._id.toString();

        const isAdmin = req.user.role === "admin";

        if (!isOwner && !isAdmin) {
            console.warn(
                `IDOR_ATTEMPT_BLOCKED userId=${req.user._id} novelId=${novel._id} method=${req.method} path=${req.originalUrl}`
            );
            logAuditEvent({
                action: "IDOR_ATTEMPT_BLOCKED",
                userId: req.user._id,
                actorEmail: req.user.email,
                ipAddress: req.ip,
                details: `Blocked delete on novel ${novel._id}`,
            });
            return res.status(403).json({
                message: "You are not authorized to delete this novel",
            });
        }

        await Chapter.deleteMany({ novel: req.params.id });
        await Bookmark.deleteMany({ novel: req.params.id });
        await Novel.findByIdAndDelete(req.params.id);

        res.status(200).json({
            message: "Novel deleted successfully",
        });
    } catch (error) {
        if (error.name === "CastError") {
            return res.status(400).json({
                message: "Invalid novel ID",
            });
        }

        console.error("Delete novel error:", error.message);

        res.status(500).json({
            message: "Failed to delete novel",
        });
    }
};

module.exports = {
    createNovel,
    getPublishedNovels,
    getNovelById,
    getMyNovels,
    updateNovel,
    deleteNovel,
};