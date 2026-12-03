const express = require("express");

const {
    registerUser,
    loginUser,
    logoutUser,
    getCurrentUser,
} = require("../controllers/authController");

const protect = require("../middleware/authMiddleware");
const { getCsrfToken } = require("../middleware/csrfMiddleware");
const {
    loginLimiter,
    registerLimiter,
} = require("../middleware/rateLimitMiddleware");

const router = express.Router();

// CSRF token
router.get("/csrf-token", getCsrfToken);

// Registration
router.post("/register", registerLimiter, registerUser);

// Login
router.post("/login", loginLimiter, loginUser);

// Logout
router.post("/logout", protect, logoutUser);

// Get logged-in user
router.get("/me", protect, getCurrentUser);

module.exports = router;
