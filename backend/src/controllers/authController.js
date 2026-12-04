const User = require("../models/User");
const { sanitizeText } = require("../utils/security");
const { ensureSessionCsrfToken } = require("../middleware/csrfMiddleware");
const { logAuditEvent } = require("../utils/auditLogger");

// Validate strict email format
const isValidEmail = (email) => {
    if (typeof email !== "string") return false;

    const trimmed = email.trim();
    if (!trimmed || trimmed.length > 254) return false;

    const parts = trimmed.split("@");
    if (parts.length !== 2) return false;

    const [local, domain] = parts;
    if (!local || local.length > 64 || !domain || domain.length > 253) {
        return false;
    }

    if (local.startsWith(".") || local.endsWith(".") || local.includes("..")) {
        return false;
    }

    if (!/^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+$/.test(local)) {
        return false;
    }

    if (domain.startsWith(".") || domain.endsWith(".") || domain.includes("..")) {
        return false;
    }

    const domainLabels = domain.split(".");
    if (domainLabels.length < 2) return false;

    const tld = domainLabels[domainLabels.length - 1];
    if (!/^[A-Za-z]{2,}$/.test(tld)) return false;

    return domainLabels.every(
        (label) =>
            label.length > 0 &&
            label.length <= 63 &&
            /^[A-Za-z0-9-]+$/.test(label) &&
            !label.startsWith("-") &&
            !label.endsWith("-")
    );
};

// Enforce password policy and return an error message or null if valid
const validatePassword = (password, username, email) => {
    if (typeof password !== "string") {
        return "Password must be text";
    }

    if (/^\s|\s$/.test(password)) {
        return "Password cannot have leading or trailing spaces";
    }

    if (password.length < 8) {
        return "Password must be at least 8 characters long";
    }

    if (password.length > 64) {
        return "Password cannot exceed 64 characters";
    }

    if (!/[A-Z]/.test(password)) {
        return "Password must include at least 1 uppercase letter (A-Z)";
    }

    if (!/[a-z]/.test(password)) {
        return "Password must include at least 1 lowercase letter (a-z)";
    }

    if (!/[0-9]/.test(password)) {
        return "Password must include at least 1 number (0-9)";
    }

    if (!/[^A-Za-z0-9\s]/.test(password)) {
        return "Password must include at least 1 special character (e.g., !@#$%^&*)";
    }

    const lowerPassword = password.toLowerCase();
    const cleanUsername = username.trim().toLowerCase();
    const cleanEmail = email.trim().toLowerCase();
    const emailLocal = cleanEmail.split("@")[0] || "";

    if (
        lowerPassword === cleanUsername ||
        lowerPassword === cleanEmail ||
        (cleanUsername.length >= 3 && lowerPassword.includes(cleanUsername)) ||
        (emailLocal.length >= 3 && lowerPassword.includes(emailLocal))
    ) {
        return "Password cannot match or contain your username or email";
    }

    return null;
};

// REGISTER USER

const registerUser = async (req, res) => {
    try {
        const { username, email, password, role } = req.body;

        // Validate required fields
        if (
            typeof username !== "string" ||
            typeof email !== "string" ||
            typeof password !== "string" ||
            !username.trim() ||
            !email.trim() ||
            !password
        ) {
            return res.status(400).json({
                message: "Username, email, and password are required",
            });
        }

        // Validate role selection (readers and authors only; never admin)
        const allowedRoles = ["reader", "author"];
        const selectedRole =
            role === undefined || role === ""
                ? "reader"
                : typeof role === "string"
                    ? role.trim().toLowerCase()
                    : "";

        if (!allowedRoles.includes(selectedRole)) {
            return res.status(400).json({
                message: "Role must be either reader or author",
            });
        }

        // Sanitize and validate username
        const cleanUsername = sanitizeText(username);
        if (cleanUsername.length < 3 || cleanUsername.length > 30) {
            return res.status(400).json({
                message: "Username must be between 3 and 30 characters",
            });
        }

        if (!/^[A-Za-z0-9 _.-]+$/.test(cleanUsername)) {
            return res.status(400).json({
                message: "Username can only contain letters, numbers, spaces, dots, underscores, and hyphens",
            });
        }

        // Validate email format
        if (!isValidEmail(email)) {
            return res.status(400).json({
                message: "Please provide a valid email address",
            });
        }

        // Validate password policy
        const passwordError = validatePassword(password, username, email);
        if (passwordError) {
            return res.status(400).json({
                message: passwordError,
            });
        }

        // Check whether the user already exists
        const existingUser = await User.findOne({
            email: email.toLowerCase().trim(),
        });

        if (existingUser) {
            return res.status(409).json({
                message: "An account with this email already exists",
            });
        }

        // Create user
        const user = await User.create({
            username: cleanUsername,
            email: email.toLowerCase().trim(),
            password,

            // IMPORTANT:
            // Users can only self-register as reader or author, never admin.
            role: selectedRole,
        });

        logAuditEvent({
            action: "REGISTER",
            userId: user._id,
            actorEmail: user.email,
            ipAddress: req.ip,
            details: `Registered new ${user.role} account`,
        });

        res.status(201).json({
            message: "Registration successful",
            user: {
                id: user._id,
                username: user.username,
                email: user.email,
                role: user.role,
            },
        });
    } catch (error) {
        // Handle duplicate email race condition
        if (error.code === 11000) {
            return res.status(409).json({
                message: "An account with this email already exists",
            });
        }

        console.error("Registration error:", error.message);

        res.status(500).json({
            message: "Registration failed",
        });
    }
};

// LOGIN USER
const loginUser = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (
            typeof email !== "string" ||
            typeof password !== "string" ||
            !email.trim() ||
            !password
        ) {
            return res.status(400).json({
                message: "Email and password are required",
            });
        }

        if (!isValidEmail(email)) {
            return res.status(400).json({
                message: "Please provide a valid email address",
            });
        }

        // Find user and explicitly include password
        const user = await User.findOne({
            email: email.toLowerCase().trim(),
        }).select("+password");

        // Generic message prevents revealing whether email exists
        if (!user) {
            logAuditEvent({
                action: "LOGIN_FAILED",
                actorEmail: email.toLowerCase().trim(),
                ipAddress: req.ip,
                details: "Unknown email",
            });
            return res.status(401).json({
                message: "Invalid email or password",
            });
        }

        // Check account status
        if (!user.isActive) {
            logAuditEvent({
                action: "LOGIN_FAILED",
                userId: user._id,
                actorEmail: user.email,
                ipAddress: req.ip,
                details: "Suspended account login attempt",
            });
            return res.status(403).json({
                message: "This account is unavailable",
            });
        }

        // Check temporary brute-force lockout (15 minutes after 5 failed attempts)
        if (user.lockUntil && user.lockUntil > Date.now()) {
            logAuditEvent({
                action: "LOGIN_LOCKED",
                userId: user._id,
                actorEmail: user.email,
                ipAddress: req.ip,
                details: "Login blocked while account is locked",
            });
            return res.status(429).json({
                message: "Account temporarily locked due to failed login attempts. Try again in 15 minutes.",
            });
        }

        // Verify password
        const isPasswordValid = await user.comparePassword(password);

        if (!isPasswordValid) {
            user.failedLoginAttempts = (user.failedLoginAttempts || 0) + 1;

            if (user.failedLoginAttempts >= 5) {
                user.lockUntil = new Date(Date.now() + 15 * 60 * 1000);
                user.failedLoginAttempts = 0;
                await user.save();
                console.warn(`LOGIN_LOCKED userId=${user._id} ip=${req.ip}`);
                logAuditEvent({
                    action: "LOGIN_LOCKED",
                    userId: user._id,
                    actorEmail: user.email,
                    ipAddress: req.ip,
                    details: "Account locked for 15 minutes after 5 failed logins",
                });

                return res.status(429).json({
                    message: "Too many failed login attempts. Account locked for 15 minutes.",
                });
            }

            await user.save();
            logAuditEvent({
                action: "LOGIN_FAILED",
                userId: user._id,
                actorEmail: user.email,
                ipAddress: req.ip,
                details: `Wrong password (attempt ${user.failedLoginAttempts}/5)`,
            });

            return res.status(401).json({
                message: "Invalid email or password",
            });
        }

        // Reset failed login counter on successful authentication
        if (user.failedLoginAttempts > 0 || user.lockUntil) {
            user.failedLoginAttempts = 0;
            user.lockUntil = null;
            await user.save();
        }

        // Regenerate session to help prevent session fixation
        req.session.regenerate((err) => {
            if (err) {
                console.error("Session regeneration error:", err.message);

                return res.status(500).json({
                    message: "Login failed",
                });
            }

            req.session.userId = user._id.toString();
            const csrfToken = ensureSessionCsrfToken(req);

            req.session.save((saveError) => {
                if (saveError) {
                    console.error("Session save error:", saveError.message);

                    return res.status(500).json({
                        message: "Login failed",
                    });
                }

                logAuditEvent({
                    action: "LOGIN_SUCCESS",
                    userId: user._id,
                    actorEmail: user.email,
                    ipAddress: req.ip,
                    details: `Logged in as ${user.role}`,
                });

                res.status(200).json({
                    message: "Login successful",
                    csrfToken,
                    user: {
                        id: user._id,
                        username: user.username,
                        email: user.email,
                        role: user.role,
                    },
                });
            });
        });
    } catch (error) {
        console.error("Login error:", error.message);

        res.status(500).json({
            message: "Login failed",
        });
    }
};

// LOGOUT USER

const logoutUser = (req, res) => {
    const userId = req.session?.userId || null;
    const actorEmail = req.user?.email || "";

    req.session.destroy((error) => {
        if (error) {
            return res.status(500).json({
                message: "Logout failed",
            });
        }

        logAuditEvent({
            action: "LOGOUT",
            userId,
            actorEmail,
            ipAddress: req.ip,
            details: "User logged out",
        });

        res.clearCookie("webnovel.sid", {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "strict",
        });

        res.status(200).json({
            message: "Logout successful",
        });
    });
};

// GET CURRENT USER

const getCurrentUser = async (req, res) => {
    try {
        const user = await User.findById(req.session.userId);

        if (!user || !user.isActive) {
            return res.status(401).json({
                message: "Authentication required",
            });
        }

        res.status(200).json({
            user: {
                id: user._id,
                username: user.username,
                email: user.email,
                role: user.role,
            },
        });
    } catch (error) {
        console.error("Current user error:", error.message);

        res.status(500).json({
            message: "Unable to retrieve user",
        });
    }
};

module.exports = {
    registerUser,
    loginUser,
    logoutUser,
    getCurrentUser,
};