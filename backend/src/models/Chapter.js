const mongoose = require("mongoose");

const chapterSchema = new mongoose.Schema(
    {
        novel: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Novel",
            required: true
        },

        author: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        chapterNumber: {
            type: Number,
            required: true,
            min: 1
        },

        title: {
            type: String,
            required: true,
            trim: true,
            minlength: 1,
            maxlength: 200
        },

        content: {
            type: String,
            required: true,
            minlength: 1
        },

        publicationStatus: {
            type: String,
            enum: ["Draft", "Published"],
            default: "Draft"
        }
    },
    {
        timestamps: true
    }
);

// Prevent duplicate chapter numbers within the same novel
chapterSchema.index(
    { novel: 1, chapterNumber: 1 },
    { unique: true }
);

// Useful for retrieving published chapters
chapterSchema.index(
    { novel: 1, publicationStatus: 1, chapterNumber: 1 }
);

module.exports = mongoose.model("Chapter", chapterSchema);