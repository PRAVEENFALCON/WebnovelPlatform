const AuditLog = require("../models/AuditLog");

// Persist a security or moderation event without breaking the main request
const logAuditEvent = async ({
    action,
    userId = null,
    actorEmail = "",
    ipAddress = "",
    details = "",
}) => {
    try {
        await AuditLog.create({
            action,
            userId: userId || null,
            actorEmail: typeof actorEmail === "string" ? actorEmail.slice(0, 120) : "",
            ipAddress: typeof ipAddress === "string" ? ipAddress.slice(0, 64) : "",
            details: typeof details === "string" ? details.slice(0, 300) : "",
        });
    } catch (error) {
        console.error("Audit log write failed:", error.message);
    }
};

module.exports = {
    logAuditEvent,
};
