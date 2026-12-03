const rateLimit = require("express-rate-limit");

// Limit login attempts (15 per minute)
const loginLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 15,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: {
        message: "Too many login attempts. Please wait a minute and try again.",
    },
});

// Limit account registrations (10 per hour)
const registerLimiter = rateLimit({
    windowMs: 60 * 60 * 1000,
    limit: 10,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: {
        message: "Too many accounts created from this IP. Please try again later.",
    },
});

module.exports = {
    loginLimiter,
    registerLimiter,
};
