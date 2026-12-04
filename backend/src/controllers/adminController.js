const mongoose = require("mongoose");
const User = require("../models/User");
const Novel = require("../models/Novel");
const Chapter = require("../models/Chapter");
const Bookmark = require("../models/Bookmark");
const AuditLog = require("../models/AuditLog");
const { logAuditEvent } = require("../utils/auditLogger");

const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

// GET /api/admin/overview
// Returns platform counts, authors with their books, readers, all novels, and audit logs
const getAdminOverview = async (req, res) => {
    try {
        const users = await User.find()
            .select("username email role isActive lockUntil createdAt")
            .sort({ createdAt: -1 })
            .lean();

        const novels = await Novel.find()
            .populate("author", "username email isActive")
            .sort({ createdAt: -1 })
            .lean();

        const chapters = await Chapter.find()
            .select("novel publicationStatus")
            .lean();

        const totalBookmarks = await Bookmark.countDocuments();

        const auditLogs = await AuditLog.find()
            .sort({ createdAt: -1 })
            .limit(100)
            .lean();

        // Count total and published chapters for each novel
        const chapterCounts = new Map();
        let publishedChapters = 0;

        for (const chapter of chapters) {
            const novelId = chapter.novel.toString();
            const entry = chapterCounts.get(novelId) || {
                total: 0,
                published: 0,
            };

            entry.total += 1;
            if (chapter.publicationStatus === "Published") {
                entry.published += 1;
                publishedChapters += 1;
            }

            chapterCounts.set(novelId, entry);
        }

        // Attach chapter counts to each novel
        const enrichedNovels = novels.map((novel) => {
            const counts = chapterCounts.get(novel._id.toString()) || {
                total: 0,
                published: 0,
            };

            return {
                ...novel,
                totalChapters: counts.total,
                publishedChapters: counts.published,
            };
        });

        const now = Date.now();
        const usersWithLockStatus = users.map((user) => ({
            ...user,
            isLocked: Boolean(
                user.lockUntil && new Date(user.lockUntil).getTime() > now
            ),
        }));

        // Separate users by role and attach books to each author
        const authors = usersWithLockStatus
            .filter((user) => user.role === "author")
            .map((author) => {
                const books = enrichedNovels.filter(
                    (novel) =>
                        novel.author &&
                        novel.author._id.toString() === author._id.toString()
                );

                return {
                    ...author,
                    bookCount: books.length,
                    publishedBookCount: books.filter(
                        (book) => book.publicationStatus === "Published"
                    ).length,
                    books,
                };
            });

        const readers = usersWithLockStatus.filter((user) => user.role === "reader");
        const publishedNovels = enrichedNovels.filter(
            (novel) => novel.publicationStatus === "Published"
        ).length;

        res.status(200).json({
            stats: {
                totalAuthors: authors.length,
                activeAuthors: authors.filter((a) => a.isActive).length,
                totalReaders: readers.length,
                activeReaders: readers.filter((r) => r.isActive).length,
                totalNovels: enrichedNovels.length,
                publishedNovels,
                draftNovels: enrichedNovels.length - publishedNovels,
                totalChapters: chapters.length,
                publishedChapters,
                totalBookmarks,
            },
            authors,
            readers,
            novels: enrichedNovels,
            auditLogs,
        });
    } catch (error) {
        console.error("Admin overview error:", error.message);
        res.status(500).json({ message: "Failed to load admin overview" });
    }
};

// PATCH /api/admin/users/:userId/status
// Suspend or activate a reader/author account
const updateUserStatus = async (req, res) => {
    try {
        const { userId } = req.params;
        const { isActive } = req.body;

        if (!isValidObjectId(userId)) {
            return res.status(400).json({ message: "Invalid user ID" });
        }

        if (typeof isActive !== "boolean") {
            return res.status(400).json({ message: "isActive must be a boolean" });
        }

        if (userId === req.user._id.toString()) {
            return res.status(400).json({
                message: "You cannot deactivate your own admin account",
            });
        }

        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        if (user.role === "admin") {
            return res.status(403).json({
                message: "Cannot modify another admin account",
            });
        }

        user.isActive = isActive;
        await user.save();

        logAuditEvent({
            action: "USER_STATUS_CHANGED",
            userId: req.user._id,
            actorEmail: req.user.email,
            ipAddress: req.ip,
            details: `${isActive ? "Activated" : "Suspended"} ${user.email}`,
        });

        res.status(200).json({
            message: `Account ${isActive ? "activated" : "suspended"} successfully`,
        });
    } catch (error) {
        console.error("Update user status error:", error.message);
        res.status(500).json({ message: "Failed to update user status" });
    }
};

// PATCH /api/admin/users/:userId/role
// Change a user's role between reader and author
const updateUserRole = async (req, res) => {
    try {
        const { userId } = req.params;
        const { role } = req.body;

        if (!isValidObjectId(userId)) {
            return res.status(400).json({ message: "Invalid user ID" });
        }

        if (!["reader", "author"].includes(role)) {
            return res.status(400).json({
                message: "Role must be reader or author",
            });
        }

        if (userId === req.user._id.toString()) {
            return res.status(400).json({
                message: "You cannot change your own admin role",
            });
        }

        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        if (user.role === "admin") {
            return res.status(403).json({
                message: "Cannot change another admin's role",
            });
        }

        user.role = role;
        await user.save();

        logAuditEvent({
            action: "USER_ROLE_CHANGED",
            userId: req.user._id,
            actorEmail: req.user.email,
            ipAddress: req.ip,
            details: `Changed ${user.email} role to ${role}`,
        });

        res.status(200).json({
            message: `User role updated to ${role}`,
        });
    } catch (error) {
        console.error("Update user role error:", error.message);
        res.status(500).json({ message: "Failed to update user role" });
    }
};

// PATCH /api/admin/users/:userId/unlock
// Clear temporary brute-force lockout on a user account
const unlockUserAccount = async (req, res) => {
    try {
        const { userId } = req.params;

        if (!isValidObjectId(userId)) {
            return res.status(400).json({ message: "Invalid user ID" });
        }

        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        user.failedLoginAttempts = 0;
        user.lockUntil = null;
        await user.save();

        logAuditEvent({
            action: "USER_UNLOCKED",
            userId: req.user._id,
            actorEmail: req.user.email,
            ipAddress: req.ip,
            details: `Unlocked account ${user.email}`,
        });

        res.status(200).json({
            message: `Account "${user.username}" unlocked successfully`,
        });
    } catch (error) {
        console.error("Unlock user error:", error.message);
        res.status(500).json({ message: "Failed to unlock account" });
    }
};

// PATCH /api/admin/novels/:novelId/publication-status
// Publish or unpublish (Draft) any novel
const moderateNovelStatus = async (req, res) => {
    try {
        const { novelId } = req.params;
        const { publicationStatus } = req.body;

        if (!isValidObjectId(novelId)) {
            return res.status(400).json({ message: "Invalid novel ID" });
        }

        if (!["Draft", "Published"].includes(publicationStatus)) {
            return res.status(400).json({
                message: "publicationStatus must be Draft or Published",
            });
        }

        const novel = await Novel.findById(novelId);
        if (!novel) {
            return res.status(404).json({ message: "Novel not found" });
        }

        novel.publicationStatus = publicationStatus;
        await novel.save();

        logAuditEvent({
            action: "NOVEL_MODERATED",
            userId: req.user._id,
            actorEmail: req.user.email,
            ipAddress: req.ip,
            details: `Marked "${novel.title}" as ${publicationStatus}`,
        });

        res.status(200).json({
            message: `Novel marked as ${publicationStatus}`,
        });
    } catch (error) {
        console.error("Moderate novel error:", error.message);
        res.status(500).json({ message: "Failed to update novel status" });
    }
};

// DELETE /api/admin/novels/:novelId
// Delete a novel along with its chapters and bookmarks
const deleteNovelByAdmin = async (req, res) => {
    try {
        const { novelId } = req.params;

        if (!isValidObjectId(novelId)) {
            return res.status(400).json({ message: "Invalid novel ID" });
        }

        const novel = await Novel.findById(novelId);
        if (!novel) {
            return res.status(404).json({ message: "Novel not found" });
        }

        await Chapter.deleteMany({ novel: novelId });
        await Bookmark.deleteMany({ novel: novelId });
        await Novel.findByIdAndDelete(novelId);

        logAuditEvent({
            action: "NOVEL_DELETED_BY_ADMIN",
            userId: req.user._id,
            actorEmail: req.user.email,
            ipAddress: req.ip,
            details: `Deleted novel "${novel.title}" (${novelId})`,
        });

        res.status(200).json({
            message: "Novel and its chapters deleted successfully",
        });
    } catch (error) {
        console.error("Admin delete novel error:", error.message);
        res.status(500).json({ message: "Failed to delete novel" });
    }
};

module.exports = {
    getAdminOverview,
    updateUserStatus,
    updateUserRole,
    unlockUserAccount,
    moderateNovelStatus,
    deleteNovelByAdmin,
};
