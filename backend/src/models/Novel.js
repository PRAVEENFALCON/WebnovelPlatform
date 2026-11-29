const mongoose = require("mongoose");

const novelSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: [true, "Novel title is required"],
            trim: true,
            minlength: 1,
            maxlength: 150,
        },

        description: {
            type: String,
            required: [true, "Novel description is required"],
            trim: true,
            maxlength: 5000,
        },

        coverImage: {
            type: String,
            default: "",
            trim: true,
        },

        genres: {
            type: [String],
            default: [],
        },

        novelStatus: {
            type: String,
            enum: ["Ongoing", "Completed", "Hiatus"],
            default: "Ongoing",
        },

        publicationStatus: {
            type: String,
            enum: ["Draft", "Published"],
            default: "Draft",
        },

        author: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
    },
    {
        timestamps: true,
    }
);

// Indexes for browsing and filtering
novelSchema.index({ publicationStatus: 1, createdAt: -1 });
novelSchema.index({ genres: 1 });
novelSchema.index({ author: 1 });

const Novel = mongoose.model("Novel", novelSchema);

module.exports = Novel;