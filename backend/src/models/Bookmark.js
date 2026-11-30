const mongoose = require("mongoose");

const bookmarkSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        novel: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Novel",
            required: true
        }
    },
    {
        timestamps: true
    }
);

// One user can bookmark a particular novel only once
bookmarkSchema.index(
    { user: 1, novel: 1 },
    { unique: true }
);

module.exports = mongoose.model("Bookmark", bookmarkSchema);