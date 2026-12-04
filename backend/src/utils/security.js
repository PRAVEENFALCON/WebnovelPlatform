// Escape special regex characters to prevent ReDoS or invalid regex errors
const escapeRegex = (text) => {
    return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
};

// Strip HTML tags from plain-text user input to help prevent stored XSS
const sanitizeText = (text) => {
    if (typeof text !== "string") return "";
    return text.replace(/<[^>]*>/g, "").trim();
};

// Check whether a URL uses http:// or https://
const isValidHttpUrl = (value) => {
    if (typeof value !== "string") return false;
    const trimmed = value.trim();
    if (!trimmed) return true;

    try {
        const parsed = new URL(trimmed);
        return parsed.protocol === "http:" || parsed.protocol === "https:";
    } catch {
        return false;
    }
};

// Check recursively for MongoDB operator keys like $ne, $gt, or dotted paths
const hasUnsafeMongoKeys = (value) => {
    if (Array.isArray(value)) {
        return value.some(hasUnsafeMongoKeys);
    }

    if (value && typeof value === "object") {
        for (const [key, nestedValue] of Object.entries(value)) {
            if (key.startsWith("$") || key.includes(".")) {
                return true;
            }
            if (hasUnsafeMongoKeys(nestedValue)) {
                return true;
            }
        }
    }

    return false;
};

module.exports = {
    escapeRegex,
    sanitizeText,
    isValidHttpUrl,
    hasUnsafeMongoKeys,
};
