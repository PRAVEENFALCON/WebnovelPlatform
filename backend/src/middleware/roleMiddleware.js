const { logAuditEvent } = require("../utils/auditLogger");

const authorizeRoles = (...allowedRoles) => {
    return (req, res, next) => {
        // Authentication middleware must run first
        if (!req.user) {
            return res.status(401).json({
                message: "Authentication required",
            });
        }

        // Check user role
        if (!allowedRoles.includes(req.user.role)) {
            console.warn(
                `RBAC_BLOCKED userId=${req.user._id} role=${req.user.role} method=${req.method} path=${req.originalUrl}`
            );
            logAuditEvent({
                action: "RBAC_BLOCKED",
                userId: req.user._id,
                actorEmail: req.user.email,
                ipAddress: req.ip,
                details: `Role ${req.user.role} blocked on ${req.method} ${req.originalUrl}`,
            });
            return res.status(403).json({
                message: "You do not have permission to access this resource",
            });
        }

        next();
    };
};

module.exports = authorizeRoles;