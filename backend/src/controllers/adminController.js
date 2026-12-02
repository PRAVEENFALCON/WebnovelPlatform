const mongoose = require("mongoose");
const User = require("../models/User");
const Novel = require("../models/Novel");
const Chapter = require("../models/Chapter");
const Bookmark = require("../models/Bookmark");

const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

// GET /api/admin/overview
// Returns platform metrics, authors with their books, readers/users, and all novels
const getAdminOverview = async (req, res) => {
    try {
        const [users, novels, chapterCounts, bookmarkCount] = await Promise.all([
            User.find()
                .select("username email role isActive createdAt")
                .sort({ createdAt: -1 })
                .lean(),
            Novel.find()
                .populate("author", "username email isActive")
                .sort({ createdAt: -1 })
                .lean(),
            Chapter.aggregate([
                {
                    $group: {
                        _id: "$novel",
                        totalChapters: { $sum: 1 },
                        publishedChapters: {
                            $sum: {
                                $cond: [{ $eq: ["$publicationStatus", "Published"] }, 1, 0],
                            },
                        },
                    },
                },
            ]),
            Bookmark.countDocuments(),
        ]);

        const chapterMap = new Map(
            chapterCounts.map((entry) => [
                entry._id.toString(),
                {
                    totalChapters: entry.totalChapters,
                    publishedChapters: entry.publishedChapters,
                },
            ])
        );

        const enrichedNovels = novels.map((novel) => {
            const counts = chapterMap.get(novel._id.toString()) || {
                totalChapters: 0,
                publishedChapters: 0,
            };

            return {
                ...novel,
                totalChapters: counts.totalChapters,
                publishedChapters: counts.publishedChapters,
            };
        });

        const novelsByAuthor = new Map();
        for (const novel of enrichedNovels) {
            const authorId = novel.author?._id?.toString();
            if (!authorId) continue;

            if (!novelsByAuthor.has(authorId)) {
                novelsByAuthor.set(authorId, []);
            }
            novelsByAuthor.get(authorId).push(novel);
        }

        const authors = users
            .filter((u) => u.role === "author")
            .map((author) => {
                const books = novelsByAuthor.get(author._id.toString()) || [];
                return {
                    ...author,
                    bookCount: books.length,
                    publishedBookCount: books.filter(
                        (b) => b.publicationStatus === "Published"
                    ).length,
                    books,
                };
            });

        const readers = users.filter((u) => u.role === "reader");
        const admins = users.filter((u) => u.role === "admin");

        const totalChapters = chapterCounts.reduce(
            (sum, item) => sum + item.totalChapters,
            0
        );
        const publishedChapters = chapterCounts.reduce(
            (sum, item) => sum + item.publishedChapters,
            0
        );
        const publishedNovels = enrichedNovels.filter(
            (n) => n.publicationStatus === "Published"
        ).length;

        res.status(200).json({
            stats: {
                totalAuthors: authors.length,
                activeAuthors: authors.filter((a) => a.isActive).length,
                totalReaders: readers.length,
                activeReaders: readers.filter((r) => r.isActive).length,
                totalAdmins: admins.length,
                totalNovels: enrichedNovels.length,
                publishedNovels,
                draftNovels: enrichedNovels.length - publishedNovels,
                totalChapters,
                publishedChapters,
                totalBookmarks: bookmarkCount,
            },
            authors,
            readers,
            novels: enrichedNovels,
        });
    } catch (error) {
        console.error("Admin overview error:", error.message);
        res.status(500).json({
            message: "Failed to load admin overview",
        });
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
                message: "Cannot modify another admin account status",
            });
        }

        user.isActive = isActive;
        await user.save();

        res.status(200).json({
            message: `Account ${isActive ? "activated" : "suspended"} successfully`,
            user: {
                _id: user._id,
                username: user.username,
                email: user.email,
                role: user.role,
                isActive: user.isActive,
            },
        });
    } catch (error) {
        console.error("Update user status error:", error.message);
        res.status(500).json({ message: "Failed to update user status" });
    }
};

// PATCH /api/admin/users/:userId/role
// Promote a reader to author or demote an author to reader
const updateUserRole = async (req, res) => {
    try {
        const { userId } = req.params;
        const { role } = req.body;

        if (!isValidObjectId(userId)) {
            return res.status(400).json({ message: "Invalid user ID" });
        }

        if (!["reader", "author"].includes(role)) {
            return res.status(400).json({
                message: "Role can only be changed between reader and author",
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

        res.status(200).json({
            message: `User role updated to ${role}`,
            user: {
                _id: user._id,
                username: user.username,
                email: user.email,
                role: user.role,
                isActive: user.isActive,
            },
        });
    } catch (error) {
        console.error("Update user role error:", error.message);
        res.status(500).json({ message: "Failed to update user role" });
    }
};

// PATCH /api/admin/novels/:novelId/publication-status
// Publish or unpublish (move to Draft) any novel for moderation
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

        res.status(200).json({
            message: `Novel marked as ${publicationStatus}`,
            novel,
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

        await Promise.all([
            Chapter.deleteMany({ novel: novelId }),
            Bookmark.deleteMany({ novel: novelId }),
            Novel.findByIdAndDelete(novelId),
        ]);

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
    moderateNovelStatus,
    deleteNovelByAdmin,
};
