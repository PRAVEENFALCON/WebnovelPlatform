const crypto = require("crypto");

// Generate and store a CSRF token in the user's session
const ensureSessionCsrfToken = (req) => {
    if (!req.session.csrfToken) {
        req.session.csrfToken = crypto.randomBytes(32).toString("hex");
    }
    return req.session.csrfToken;
};

// Endpoint handler: GET /api/auth/csrf-token
const getCsrfToken = (req, res) => {
    const token = ensureSessionCsrfToken(req);

    req.session.save((error) => {
        if (error) {
            return res.status(500).json({
                message: "Unable to issue CSRF token",
            });
        }

        res.status(200).json({ csrfToken: token });
    });
};

// Middleware: verify X-CSRF-Token on all state-changing requests
const verifyCsrfToken = (req, res, next) => {
    const safeMethods = ["GET", "HEAD", "OPTIONS"];
    if (safeMethods.includes(req.method)) {
        return next();
    }

    const sessionToken = req.session?.csrfToken;
    const headerToken = req.get("X-CSRF-Token");

    if (
        typeof sessionToken !== "string" ||
        typeof headerToken !== "string" ||
        sessionToken.length !== headerToken.length
    ) {
        return res.status(400).json({
            message: "Invalid or missing CSRF token",
        });
    }

    const valid = crypto.timingSafeEqual(
        Buffer.from(sessionToken, "utf8"),
        Buffer.from(headerToken, "utf8")
    );

    if (!valid) {
        return res.status(400).json({
            message: "Invalid or missing CSRF token",
        });
    }

    next();
};

module.exports = {
    ensureSessionCsrfToken,
    getCsrfToken,
    verifyCsrfToken,
};
